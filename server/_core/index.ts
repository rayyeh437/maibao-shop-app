import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { eq } from "drizzle-orm";
import { users } from "../../drizzle/schema";
import { getDb } from "../db";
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

  // Enable CORS for all routes
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    res.setHeader("Access-Control-Allow-Origin", origin || "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization, Cookie",
    );
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Max-Age", "86400");

    if (req.method === "OPTIONS") {
      res.status(200).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.use(cookieParser());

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
      const ctx = await createContext({ req, res, info: {} as any });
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
      const ctx = await createContext({ req, res, info: {} as any });
      const result = await appRouter.createCaller(ctx).auth.loginLocal({ email, password });
      
      if (result.success && result.user) {
        // Use the user's actual openId from the database for session token
        const sessionToken = await sdk.createSessionToken(
          result.user.openId || "",
          { name: result.user.name || "User" }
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
      const ctx = await createContext({ req, res, info: {} as any });
      if (!ctx.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }
      
      res.json({
        user: {
          id: ctx.user.id,
          email: ctx.user.email,
          name: ctx.user.name,
          openId: ctx.user.openId,
          memberCode: ctx.user.memberCode,
          nickname: ctx.user.nickname,
          realName: ctx.user.realName,
          realNameLocked: ctx.user.realNameLocked,
          mobile: ctx.user.mobile,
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
      const context = await createContext({ req, res, info: {} as any });
      if (!context.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // 從數據庫查詢用戶資料
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });
      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, context.user.id))
        .limit(1)
        .execute()
        .then((rows: any[]) => rows[0]);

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
      const context = await createContext({ req, res, info: {} as any });
      if (!context.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      const { name, phone, address, city, district, zipCode } = req.body;

      // 驗證必填字段
      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      // 更新數據庫中的用戶資料
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });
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

  // Scheduled notification callback - processes scheduled notifications
  app.post("/api/scheduled/send-notifications", async (_req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) {
        return res.status(500).json({ error: "Database not available" });
      }

      const { notifications: notifTable, pushTokens } = await import("../../drizzle/schema");
      const { lte, eq: eqOp, and, isNull, or } = await import("drizzle-orm");

      // Find all scheduled notifications that are due and not yet sent
      const now = new Date();
      const dueNotifications = await db
        .select()
        .from(notifTable)
        .where(
          and(
            eqOp(notifTable.isSent, 0),
            lte(notifTable.scheduledAt, now)
          )
        );

      if (dueNotifications.length === 0) {
        return res.json({ processed: 0 });
      }

      // Mark them as sent
      for (const notif of dueNotifications) {
        await db
          .update(notifTable)
          .set({ isSent: 1 })
          .where(eqOp(notifTable.id, notif.id));
      }

      // Try to send push notifications for each
      const allTokens = await db.select().from(pushTokens);
      if (allTokens.length > 0) {
        for (const notif of dueNotifications) {
          const targetTokens = notif.targetUserId
            ? allTokens.filter((t: any) => t.userId === notif.targetUserId)
            : allTokens;

          if (targetTokens.length > 0) {
            const messages = targetTokens.map((t: any) => ({
              to: t.token,
              title: notif.title,
              body: notif.body,
              data: notif.data ? JSON.parse(notif.data) : undefined,
            }));

            // Send via Expo Push API
            try {
              await fetch("https://exp.host/--/api/v2/push/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(messages),
              });
            } catch (pushErr) {
              console.error("[Scheduled] Push send error:", pushErr);
            }
          }
        }
      }

      console.log(`[Scheduled] Processed ${dueNotifications.length} scheduled notifications`);
      return res.json({ processed: dueNotifications.length });
    } catch (error) {
      console.error("[Scheduled] Error processing notifications:", error);
      return res.status(500).json({ error: "Failed to process scheduled notifications" });
    }
  });

  // Start a simple interval to check for scheduled notifications every 60 seconds
  setInterval(async () => {
    try {
      const db = await getDb();
      if (!db) return;

      const { notifications: notifTable, pushTokens } = await import("../../drizzle/schema");
      const { lte, eq: eqOp, and } = await import("drizzle-orm");

      const now = new Date();
      const dueNotifications = await db
        .select()
        .from(notifTable)
        .where(
          and(
            eqOp(notifTable.isSent, 0),
            lte(notifTable.scheduledAt, now)
          )
        );

      if (dueNotifications.length === 0) return;

      for (const notif of dueNotifications) {
        await db
          .update(notifTable)
          .set({ isSent: 1 })
          .where(eqOp(notifTable.id, notif.id));
      }

      // Send push notifications
      const allTokens = await db.select().from(pushTokens);
      if (allTokens.length > 0) {
        for (const notif of dueNotifications) {
          const targetTokens = notif.targetUserId
            ? allTokens.filter((t: any) => t.userId === notif.targetUserId)
            : allTokens;

          if (targetTokens.length > 0) {
            const messages = targetTokens.map((t: any) => ({
              to: t.token,
              title: notif.title,
              body: notif.body,
              data: notif.data ? JSON.parse(notif.data) : undefined,
            }));

            try {
              await fetch("https://exp.host/--/api/v2/push/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(messages),
              });
            } catch (pushErr) {
              console.error("[Scheduler] Push send error:", pushErr);
            }
          }
        }
      }

      console.log(`[Scheduler] Auto-processed ${dueNotifications.length} scheduled notifications`);
    } catch (error) {
      console.error("[Scheduler] Error:", error);
    }
  }, 60_000); // Check every 60 seconds

  // ===== Pre-order REST endpoints =====
  app.post("/api/orders/create-preorder", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });

      const { userId, items, totalAmount, transferAmount } = req.body;
      if (!userId || !items || !totalAmount) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const { orders: ordersTable, orderItems: orderItemsTable } = await import("../../drizzle/schema");

      // Generate order number
      const orderNumber = `PO${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      // Create order
      const [result] = await db.insert(ordersTable).values({
        userId,
        orderNumber,
        totalAmount,
        transferAmount: transferAmount || (totalAmount - 10000), // 扣除100元(以分為單位)
        status: "pending",
        paymentStatus: "awaiting_payment",
        paymentMethod: "bank_transfer",
      });

      const orderId = (result as any).insertId;

      // Create order items
      for (const item of items) {
        await db.insert(orderItemsTable).values({
          orderId,
          productId: item.productId || 0,
          quantity: item.quantity,
          price: item.price,
        });
      }

      res.json({ success: true, orderId, orderNumber });
    } catch (error) {
      console.error("Create preorder error:", error);
      res.status(500).json({ error: "Failed to create preorder" });
    }
  });

  app.post("/api/orders/submit-payment", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });

      const { orderId, bankLastFiveDigits, paymentTime } = req.body;
      if (!orderId) {
        return res.status(400).json({ error: "Missing orderId" });
      }
      if (!bankLastFiveDigits && !paymentTime) {
        return res.status(400).json({ error: "請提供匯款帳號末五碼或匯款時間" });
      }

      const { orders: ordersTable } = await import("../../drizzle/schema");
      const { eq: eqOp } = await import("drizzle-orm");

      await db
        .update(ordersTable)
        .set({
          bankLastFiveDigits: bankLastFiveDigits || null,
          paymentTime: paymentTime || null,
          paymentStatus: "payment_submitted",
          paymentSubmittedAt: new Date(),
        })
        .where(eqOp(ordersTable.id, orderId));

      res.json({ success: true });
    } catch (error) {
      console.error("Submit payment error:", error);
      res.status(500).json({ error: "Failed to submit payment info" });
    }
  });

  // Admin: approve/reject payment
  app.post("/api/admin/orders/verify-payment", async (req: Request, res: Response) => {
    try {
      const db = await getDb();
      if (!db) return res.status(500).json({ error: "Database not available" });

      const { orderId, action } = req.body; // action: "approve" | "reject"
      if (!orderId || !action) {
        return res.status(400).json({ error: "Missing orderId or action" });
      }

      const { orders: ordersTable } = await import("../../drizzle/schema");
      const { eq: eqOp } = await import("drizzle-orm");

      if (action === "approve") {
        await db
          .update(ordersTable)
          .set({
            paymentStatus: "payment_verified",
            paymentVerifiedAt: new Date(),
            status: "confirmed",
          })
          .where(eqOp(ordersTable.id, orderId));
      } else if (action === "reject") {
        await db
          .update(ordersTable)
          .set({
            paymentStatus: "payment_rejected",
          })
          .where(eqOp(ordersTable.id, orderId));
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Verify payment error:", error);
      res.status(500).json({ error: "Failed to verify payment" });
    }
  });

  // Use express-fileupload middleware before route handlers
  const fileUploadMiddleware = (await import("express-fileupload")).default;
  app.use(fileUploadMiddleware());

  // Admin: upload product/carousel images
  app.post("/api/admin/upload-image", async (req: any, res: Response) => {
    try {
      const file = req.files?.file;
      if (!file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const { storagePut } = await import("../storage");
      const key = `admin/images/${Date.now()}-${Math.random().toString(36).substring(7)}`;
      const url = await storagePut(key, file.data);
      res.json({ url });
    } catch (error) {
      console.error("Upload image error:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // Mount tRPC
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
