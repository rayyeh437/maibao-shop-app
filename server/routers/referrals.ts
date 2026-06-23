import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  recordReferral,
  getReferralStats,
  getUserReferralLink,
  getReferralHistory,
} from "../services/referral";

export const referralsRouter = router({
  // Get referral link for current user
  getMyReferralLink: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("未登入");
    }

    const referralLink = await getUserReferralLink(ctx.user.id);
    return {
      referralLink,
      memberCode: ctx.user.memberCode,
    };
  }),

  // Get referral statistics for current user
  getMyStats: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("未登入");
    }

    return await getReferralStats(ctx.user.id);
  }),

  // Get referral history for current user
  getMyHistory: publicProcedure
    .input(z.object({ limit: z.number().int().positive().default(10) }))
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("未登入");
      }

      return await getReferralHistory(ctx.user.id, input.limit);
    }),

  // Record a referral (called during registration)
  recordReferral: publicProcedure
    .input(
      z.object({
        referralCode: z.string().min(1),
        userId: z.number().int().positive(),
      })
    )
    .mutation(async ({ input }) => {
      return await recordReferral(input.userId, input.referralCode);
    }),
});
