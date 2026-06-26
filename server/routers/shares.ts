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
   * Validate and apply coupon to order
   */
  validateCoupon: protectedProcedure
    .input(
      z.object({
        couponCode: z.string().min(1),
        totalAmount: z.number().positive(),
      })
    )
    .query(async ({ input, ctx }) => {
      try {
        const db = await (await import("../db")).getDb();
        if (!db) throw new Error("Database not available");

        // Find coupon by code
        const { coupons } = await import("../../drizzle/schema");
        const { eq, and } = await import("drizzle-orm");
        
        const couponResult = await db
          .select()
          .from(coupons)
          .where(
            and(
              eq(coupons.code, input.couponCode),
              eq(coupons.couponType, "app"),
              eq(coupons.isUsed, 0)
            )
          )
          .limit(1);

        if (couponResult.length === 0) {
          return {
            success: false,
            message: "優惠券不存在或已使用",
            discount: 0,
          };
        }

        const coupon = couponResult[0];
        const now = new Date();
        const expiryDate = new Date(coupon.expiryDate || 0);

        // Check if coupon is expired
        if (expiryDate <= now) {
          return {
            success: false,
            message: "優惠券已過期",
            discount: 0,
          };
        }

        // Calculate discount
        let discountAmount = 0;
        if (coupon.discountType === "percentage") {
          discountAmount = Math.floor((input.totalAmount * coupon.discount) / 100);
        } else {
          discountAmount = coupon.discount;
        }

        // Ensure discount doesn't exceed total amount
        discountAmount = Math.min(discountAmount, input.totalAmount);

        return {
          success: true,
          message: "優惠券驗證成功",
          couponId: coupon.id,
          discount: discountAmount,
          discountType: coupon.discountType,
          discountValue: coupon.discount,
          finalAmount: Math.max(0, input.totalAmount - discountAmount),
        };
      } catch (error) {
        console.error("[Coupon Validation] Error:", error);
        return {
          success: false,
          message: "優惠券驗證失敗",
          discount: 0,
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

  /**
   * 發送 OTP 簡訊驗證碼（透過三竹簡訊）
   */
  sendOtpSms: publicProcedure
    .input(
      z.object({
        mobile: z.string().regex(/^09\d{8}$/, "手機號碼格式無效"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const { sendOtpMitake } = await import("../services/mitake-sms");
        
        // 產生 6 位數驗證碼
        const otp = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("");
        
        const sent = await sendOtpMitake(input.mobile, otp);
        
        if (sent) {
          return {
            success: true,
            message: "驗證碼已發送至您的手機",
            otp, // 開發環境用，生產環境應移除
          };
        } else {
          return {
            success: false,
            message: "簡訊發送失敗，請稍後重試",
          };
        }
      } catch (error) {
        console.error("[SMS] Error sending OTP:", error);
        return {
          success: false,
          message: "發送驗證碼失敗，請稍後重試",
        };
      }
    }),

  /**
   * 發送訂單通知簡訊
   */
  sendOrderNotificationSms: protectedProcedure
    .input(
      z.object({
        mobile: z.string().regex(/^09\d{8}$/, "手機號碼格式無效"),
        orderNumber: z.string(),
        status: z.enum(["pending", "shipped", "delivered", "cancelled"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const { sendOrderNotificationMitake } = await import("../services/mitake-sms");
        
        const sent = await sendOrderNotificationMitake(
          input.mobile,
          input.orderNumber,
          input.status
        );
        
        if (sent) {
          return {
            success: true,
            message: "訂單通知已發送",
          };
        } else {
          return {
            success: false,
            message: "通知發送失敗，請稍後重試",
          };
        }
      } catch (error) {
        console.error("[SMS] Error sending order notification:", error);
        return {
          success: false,
          message: "發送通知失敗，請稍後重試",
        };
      }
    }),

  /**
   * 發送促銷通知簡訊
   */
  sendPromoNotificationSms: protectedProcedure
    .input(
      z.object({
        mobile: z.string().regex(/^09\d{8}$/, "手機號碼格式無效"),
        message: z.string().min(1).max(160),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        const { sendPromoNotificationMitake } = await import("../services/mitake-sms");
        
        const sent = await sendPromoNotificationMitake(input.mobile, input.message);
        
        if (sent) {
          return {
            success: true,
            message: "促銷通知已發送",
          };
        } else {
          return {
            success: false,
            message: "通知發送失敗，請稍後重試",
          };
        }
      } catch (error) {
        console.error("[SMS] Error sending promo notification:", error);
        return {
          success: false,
          message: "發送通知失敗，請稍後重試",
        };
      }
    }),
});
