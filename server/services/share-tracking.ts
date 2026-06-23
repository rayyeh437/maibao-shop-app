/**
 * Share Tracking and Reward Service
 * Handles recording shares, awarding rewards, and managing coupons
 */

import { getDb } from "@/server/db";
import { shares, userRewards, rewardConfigs, coupons, userPoints, pointsTransactions } from "@/drizzle/schema";
import { eq, and } from "drizzle-orm";

export interface TrackShareInput {
  userId: number;
  productId: number;
  platform: "instagram" | "facebook" | "threads" | "whatsapp";
}

export interface ShareReward {
  points?: number;
  coupon?: {
    code: string;
    discount: number;
    discountType: "fixed" | "percentage";
    couponType: "app" | "myship";
    expiryDate?: Date;
  };
}

/**
 * Track a share event and award rewards
 */
export async function trackShareAndReward(input: TrackShareInput): Promise<void> {
  try {
    const db = await getDb();
    if (!db) {
      throw new Error("Database not available");
    }

    // 1. Record the share
    await db.insert(shares).values({
      userId: input.userId,
      productId: input.productId,
      platform: input.platform,
    });

    // 2. Get active reward config
    const rewardConfig = await db
      .select()
      .from(rewardConfigs)
      .where(eq(rewardConfigs.isActive, 1))
      .limit(1);

    if (!rewardConfig || rewardConfig.length === 0) {
      console.log("[Share Tracking] No active reward config found");
      return;
    }

    const config = rewardConfig[0]!;

    // 3. Award reward based on config type
    if (config.rewardType === "points") {
      await awardPoints(input.userId, config.rewardValue);
    } else if (config.rewardType === "coupon") {
      await awardCoupon(input.userId, config);
    }

    console.log(`[Share Tracking] Reward awarded for share`);
  } catch (error) {
    console.error("[Share Tracking] Error tracking share:", error);
    throw error;
  }
}

/**
 * Award points to user
 */
async function awardPoints(userId: number, points: number): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  // Get or create user points record
  const userPointsRecord = await db
    .select()
    .from(userPoints)
    .where(eq(userPoints.userId, userId));

  if (userPointsRecord.length === 0) {
    // Create new user points record
    await db.insert(userPoints).values({
      userId,
      totalPoints: points,
      availablePoints: points,
    });
  } else {
    // Update existing record
    const current = userPointsRecord[0]!;
    await db
      .update(userPoints)
      .set({
        totalPoints: (current.totalPoints || 0) + points,
        availablePoints: (current.availablePoints || 0) + points,
      })
      .where(eq(userPoints.userId, userId));
  }

  // Record transaction
  await db.insert(pointsTransactions).values({
    userId,
    points,
    transactionType: "earn",
    description: `分享商品獲得積分`,
  });
}

/**
 * Award coupon to user
 */
async function awardCoupon(
  userId: number,
  config: typeof rewardConfigs.$inferSelect
): Promise<void> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  const couponCode = config.couponCode || generateCouponCode();
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + 30); // 30 days validity

  // Create coupon
  await db.insert(coupons).values({
    userId,
    code: couponCode,
    description: config.description || `分享商品獲得優惠券`,
    discount: config.rewardValue,
    discountType: "fixed",
    couponType: config.couponType || "app",
    expiryDate,
    source: "share_reward",
  });
}

/**
 * Generate unique coupon code
 */
function generateCouponCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `SHARE${timestamp}${random}`;
}

/**
 * Get user's coupons
 */
export async function getUserCoupons(userId: number, couponType?: "app" | "myship") {
  const db = await getDb();
  if (!db) {
    return [];
  }

  if (couponType) {
    return await db
      .select()
      .from(coupons)
      .where(
        and(
          eq(coupons.userId, userId),
          eq(coupons.isUsed, 0),
          eq(coupons.couponType, couponType)
        )
      );
  }

  return await db
    .select()
    .from(coupons)
    .where(and(eq(coupons.userId, userId), eq(coupons.isUsed, 0)));
}

/**
 * Get user's points
 */
export async function getUserPoints(userId: number) {
  const db = await getDb();
  if (!db) {
    return null;
  }

  const result = await db
    .select()
    .from(userPoints)
    .where(eq(userPoints.userId, userId));

  return result.length > 0 ? result[0] : null;
}

/**
 * Get share statistics for dashboard
 */
export async function getShareStatistics() {
  const db = await getDb();
  if (!db) {
    return {
      totalShares: 0,
      sharesByPlatform: {},
      mostSharedProducts: [],
    };
  }

  // Total shares
  const totalShares = await db.select().from(shares);

  // Shares by platform
  const sharesByPlatform = totalShares.reduce(
    (acc: Record<string, number>, share: typeof shares.$inferSelect) => {
      acc[share.platform] = (acc[share.platform] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Most shared products
  const productShareCounts = totalShares.reduce(
    (acc: Record<number, number>, share: typeof shares.$inferSelect) => {
      acc[share.productId] = (acc[share.productId] || 0) + 1;
      return acc;
    },
    {} as Record<number, number>
  );

  const mostSharedProducts = Object.entries(productShareCounts)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 10)
    .map(([productId, count]) => ({
      productId: parseInt(productId),
      shareCount: count,
    }));

  return {
    totalShares: totalShares.length,
    sharesByPlatform,
    mostSharedProducts,
  };
}

/**
 * Get reward statistics
 */
export async function getRewardStatistics() {
  const db = await getDb();
  if (!db) {
    return {
      totalRewardsGiven: 0,
      rewardsByType: {},
      totalPointsAwarded: 0,
    };
  }

  const rewards = await db.select().from(userRewards);

  const totalRewardsGiven = rewards.length;
  const rewardsByType = rewards.reduce(
    (acc: Record<string, number>, reward: typeof userRewards.$inferSelect) => {
      const key = reward.points ? "points" : "coupon";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const totalPointsAwarded = rewards.reduce((sum: number, reward: typeof userRewards.$inferSelect) => sum + (reward.points || 0), 0);

  return {
    totalRewardsGiven,
    rewardsByType,
    totalPointsAwarded,
  };
}
