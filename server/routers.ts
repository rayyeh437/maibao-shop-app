import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { adminRouter } from "./routers/admin";
import { authRouter } from "./routers/auth";
import { emailRouter } from "./routers/email";
import { addressesRouter } from "./routers/addresses";
import { ordersRouter } from "./routers/orders";
import { productsRouter } from "./routers/products";
import { z } from "zod";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    registerLocal: authRouter._def.procedures.registerLocal,
    loginLocal: authRouter._def.procedures.loginLocal,
    getProfile: publicProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const userList = await db
          .select()
          .from(users)
          .where(eq(users.id, input.userId))
          .limit(1);

        if (userList.length === 0) {
          throw new Error("User not found");
        }

        const user = userList[0];
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          address: user.address,
          city: user.city,
          district: user.district,
          zipCode: user.zipCode,
        };
      }),
    updateProfile: protectedProcedure
      .input(
        z.object({
          name: z.string().optional(),
          phone: z.string().optional(),
          address: z.string().optional(),
          city: z.string().optional(),
          district: z.string().optional(),
          zipCode: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        if (!ctx.user) {
          throw new Error("User not authenticated");
        }

        await db
          .update(users)
          .set(input)
          .where(eq(users.id, ctx.user.id));

        return { success: true };
      }),
  }),
  addresses: addressesRouter,
  orders: ordersRouter,
  products: productsRouter,
  email: emailRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
