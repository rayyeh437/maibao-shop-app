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
import { notificationsRouter } from "./routers/notifications";
import { sharesRouter } from "./routers/shares";
import { referralsRouter } from "./routers/referrals";
import { smsTemplatesRouter } from "./routers/sms-templates";
import { smsLogsRouter } from "./routers/sms-logs";
import { accountManagementRouter } from "./routers/account-management";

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
    getProfile: authRouter._def.procedures.getProfile,
    updateProfile: authRouter._def.procedures.updateProfile,
    checkPreorderEligibility: authRouter._def.procedures.checkPreorderEligibility,
    sendOtp: authRouter._def.procedures.sendOtp,
    verifyOtp: authRouter._def.procedures.verifyOtp,
    checkMobileVerified: authRouter._def.procedures.checkMobileVerified,
  }),
  addresses: addressesRouter,
  orders: ordersRouter,
  products: productsRouter,
  notifications: notificationsRouter,
  email: emailRouter,
  admin: adminRouter,
  shares: sharesRouter,
  referrals: referralsRouter,
  smsTemplates: smsTemplatesRouter,
  smsLogs: smsLogsRouter,
  accountManagement: accountManagementRouter,
});

export type AppRouter = typeof appRouter;
