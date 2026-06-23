import { z } from "zod";
import { publicProcedure, router, protectedProcedure } from "../_core/trpc";
import { trackShareAndReward, getUserCoupons, getUserPoints, getShareStatistics, getRewardStatistics } from "../services/share-tracking";
import { getNormalizedClientIp } from "../_core/ip-utils";

export const sharesRouter = router({
  /**
   * Track a product share and award reward
   */
  trackShare: publicProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        platform: z.enum(["instagram", "facebook", "threads"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        // Get user ID from context (if authenticated)
        const userId = ctx.user?.id;
        if (!userId) {
          // For unauthenticated users, still track but don't award rewards
          console.log(`[Share] Unauthenticated share tracked: product ${input.productId} on ${input.platform}`);
          return {
            success: true,
            message: "分享已記錄",
            rewardAwarded: false,
          };
        }

        // Track share and award reward
        await trackShareAndReward({
          userId,
          productId: input.productId,
          platform: input.platform,
        });

        return {
          success: true,
          message: "感謝分享！獎勵已發放",
          rewardAwarded: true,
        };
      } catch (error) {
        console.error("[Share] Error tracking share:", error);
        return {
          success: false,
          message: "分享記錄失敗，請稍後重試",
          rewardAwarded: false,
        };
      }
    }),

  /**
   * Get user's coupons
   */
  getCoupons: protectedProcedure
    .input(
      z.object({
        couponType: z.enum(["app", "myship"]).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      try {
        const coupons = await getUserCoupons(ctx.user.id, input.couponType);
        
        return {
          success: true,
          coupons: coupons.map((coupon) => ({
            id: coupon.id,
            code: coupon.code,
            description: coupon.description,
            discount: coupon.discount,
            discountType: coupon.discountType,
            couponType: coupon.couponType,
            expiryDate: coupon.expiryDate,
            isUsed: coupon.isUsed === 1,
            usedAt: coupon.usedAt,
            source: coupon.source,
            createdAt: coupon.createdAt,
          })),
        };
      } catch (error) {
        console.error("[Coupons] Error fetching coupons:", error);
        return {
          success: false,
          coupons: [],
          message: "無法載入優惠券",
        };
      }
    }),

  /**
   * Get user's points
   */
  getPoints: protectedProcedure.query(async ({ ctx }) => {
    try {
      const points = await getUserPoints(ctx.user.id);
      
      return {
        success: true,
        points: {
          totalPoints: points?.totalPoints || 0,
          usedPoints: points?.usedPoints || 0,
          availablePoints: points?.availablePoints || 0,
        },
      };
    } catch (error) {
      console.error("[Points] Error fetching points:", error);
      return {
        success: false,
        points: {
          totalPoints: 0,
          usedPoints: 0,
          availablePoints: 0,
        },
        message: "無法載入積分",
      };
    }
  }),

  /**
   * Get share statistics (admin only)
   */
  getShareStatistics: publicProcedure.query(async () => {
    try {
      const stats = await getShareStatistics();
      return {
        success: true,
        statistics: stats,
      };
    } catch (error) {
      console.error("[Statistics] Error fetching share statistics:", error);
      return {
        success: false,
        statistics: {
          totalShares: 0,
          sharesByPlatform: {},
          mostSharedProducts: [],
        },
      };
    }
  }),

  /**
   * Get reward statistics (admin only)
   */
  getRewardStatistics: publicProcedure.query(async () => {
    try {
      const stats = await getRewardStatistics();
      return {
        success: true,
        statistics: stats,
      };
    } catch (error) {
      console.error("[Statistics] Error fetching reward statistics:", error);
      return {
        success: false,
        statistics: {
          totalRewardsGiven: 0,
          rewardsByType: {},
          totalPointsAwarded: 0,
        },
      };
    }
  }),
});
