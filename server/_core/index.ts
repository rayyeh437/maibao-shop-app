import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./_core/context";
import { eq } from "drizzle-orm";
import { users } from "../drizzle/schema";
import { getDb } from "./db";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import { sdk } from "./sdk";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  // Enable CORS for all routes - reflect the request origin to support credentials
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    // Always set CORS headers
    res.header("Access-Control-Allow-Origin", origin || "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization, Cookie",
    );
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Max-Age", "3600");

    // Handle preflight requests
    if (req.method === "OPTIONS") {
      res.status(200).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(cookieParser());

  // Additional CORS middleware for OPTIONS requests
  app.options("*", (req, res) => {
    const origin = req.headers.origin;
    res.header("Access-Control-Allow-Origin", origin || "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization, Cookie",
    );
    res.header("Access-Control-Allow-Credentials", "true");
    res.status(200).end();
  });

  // Register routes
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  // Simple REST API for authentication
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, name } = req.body;
      
      if (!email || !password || !name) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Call the tRPC procedure using the context
      const ctx = await createContext({ req, res });
      const result = await appRouter.createCaller(ctx).auth.registerLocal({ email, password, name });
      
      res.json(result);
    } catch (error) {
      console.error("Register error:", error);
      res.status(400).json({ error: error instanceof Error ? error.message : "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Call the tRPC procedure using the context
      const ctx = await createContext({ req, res });
      const result = await appRouter.createCaller(ctx).auth.loginLocal({ email, password });
      
      if (result.success && result.user) {
        // Create session token for the user
        const sessionToken = await sdk.createSessionToken(
          `local_${result.user.id}`,
          { name: result.user.name }
        );
        
        // Set session cookie
        res.cookie("manus_session", sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
          path: "/",
        });
        
        // Return session token in response
        return res.json({
          ...result,
          sessionToken: sessionToken
        });
      }
      
      res.json(result);
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ error: error instanceof Error ? error.message : "Login failed" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    res.clearCookie("manus_session");
    res.json({ success: true });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      const ctx = await createContext({ req, res });
      if (!ctx.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      res.json({
        user: {
          id: ctx.user.id,
          email: ctx.user.email,
          name: ctx.user.name,
          openId: ctx.user.openId,
        },
      });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(401).json({ error: "Not authenticated" });
    }
  });

  // 獲取用戶個人資料
  app.get("/api/auth/profile", async (req, res) => {
    console.log("[Auth] GET /api/auth/profile");
    try {
      const sessionToken = req.cookies.manus_session;
      if (!sessionToken) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // 驗證使用者
      const context = await createContext({ req });
      if (!context.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // 從數據庫查詢用戶資料
      const db = getDb();
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, context.user.id))
        .limit(1)
        .execute()
        .then((rows) => rows[0]);

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        city: user.city || "",
        district: user.district || "",
        zipCode: user.zipCode || "",
      });
    } catch (error) {
      console.error("[Auth] Error getting profile:", error);
      res.status(500).json({ error: "Failed to get profile" });
    }
  });

  // 更新用戶個人資料
  app.put("/api/auth/profile", async (req, res) => {
    console.log("[Auth] PUT /api/auth/profile", req.body);
    try {
      const sessionToken = req.cookies.manus_session;
      if (!sessionToken) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // 驗證使用者
      const context = await createContext({ req });
      if (!context.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { name, phone, address, city, district, zipCode } = req.body;

      // 驗證必填字段
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      // 更新數據庫中的用戶資料
      const db = getDb();
      await db
        .update(users)
        .set({
          name,
          phone: phone || null,
          address: address || null,
          city: city || null,
          district: district || null,
          zipCode: zipCode || null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, context.user.id))
        .execute();

      res.json({
        success: true,
        message: "Profile updated successfully",
        data: {
          name,
          phone,
          address,
          city,
          district,
          zipCode,
        },
      });
    } catch (error) {
      console.error("[Auth] Error updating profile:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`[api] server listening on port ${port}`);
  });
}

startServer().catch(console.error);
