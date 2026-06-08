import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { adminRouter } from "./routers/admin";
import { authRouter } from "./routers/auth";
import { emailRouter } from "./routers/email";
import { addressesRouter } from "./routers/addresses";
import { ordersRouter } from "./routers/orders";
import { productsRouter } from "./routers/products";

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
  }),
  addresses: addressesRouter,
  orders: ordersRouter,
  products: productsRouter,
  email: emailRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;
