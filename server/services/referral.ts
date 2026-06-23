import { getDb } from "../db";
import {
  referrals,
  referralRewardConfigs,
  userReferralStats,
  coupons,
  userPoints,
  pointsTransactions,
  users,
} from "../../drizzle/schema";
import { eq, and, desc } from "drizzle-orm";

/**
 * Referral service for managing referral codes, links, and rewards
 */

/**
 * Generate referral link for a user
 */
export async function generateReferralLink(userId: number, memberCode: string): Promise<string> {
  // Format: https://app.example.com/register?ref=SM482037
  const baseUrl = process.env.APP_BASE_URL || "https://maibaoshop.app";
  return `${baseUrl}/register?ref=${memberCode}`;
}

/**
 * Record a referral when user registers with referral code
 */
export async function recordReferral(
  refereeId: number,
  referralCode: string
): Promise<{ success: boolean; message: string }> {
  const db = await getDb();
  if (!db) return { success: false, message: "資料庫連接失敗" };

  // Find referrer by member code
  const referrer = await db
    .select()
    .from(users)
    .where(eq(users.memberCode, referralCode))
    .limit(1);

  if (!referrer || referrer.length === 0) {
    return { success: false, message: "推薦代碼無效" };
  }

  const referrerId = referrer[0].id;

  // Check if referral already exists
  const existingReferral = await db
    .select()
    .from(referrals)
    .where(and(eq(referrals.referrerId, referrerId), eq(referrals.refereeId, refereeId)))
    .limit(1);

  if (existingReferral && existingReferral.length > 0) {
    return { success: false, message: "推薦記錄已存在" };
  }

  // Create referral record
  const referralLink = await generateReferralLink(referrerId, referralCode);
  await db.insert(referrals).values({
    referrerId,
    refereeId,
    referralCode,
    referralLink,
    status: "completed",
    completedAt: new Date(),
  });

  // Distribute rewards
  await distributeReferralRewards(referrerId, refereeId);

  return { success: true, message: "推薦記錄已建立" };
}

/**
 * Distribute rewards to referrer and referee
 */
export async function distributeReferralRewards(
  referrerId: number,
  refereeId: number
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Get active reward configs
  const rewardConfigs = await db
    .select()
    .from(referralRewardConfigs)
    .where(eq(referralRewardConfigs.isActive, 1));

  for (const config of rewardConfigs) {
    if (config.rewardFor === "referrer") {
      await distributeReward(referrerId, config, db);
    } else if (config.rewardFor === "referee") {
      await distributeReward(refereeId, config, db);
    }
  }

  // Update referral stats for referrer
  await updateReferralStats(referrerId);
}

/**
 * Distribute a single reward to user
 */
async function distributeReward(
  userId: number,
  config: any,
  db: any
): Promise<void> {
  if (config.rewardType === "points") {
    // Add points to user
    const existingPoints = await db
      .select()
      .from(userPoints)
      .where(eq(userPoints.userId, userId))
      .limit(1);

    if (existingPoints && existingPoints.length > 0) {
      await db
        .update(userPoints)
        .set({
          totalPoints: existingPoints[0].totalPoints + config.rewardValue,
          availablePoints: existingPoints[0].availablePoints + config.rewardValue,
        })
        .where(eq(userPoints.userId, userId));
    } else {
      await db.insert(userPoints).values({
        userId,
        totalPoints: config.rewardValue,
        availablePoints: config.rewardValue,
      });
    }

    // Record transaction
    await db.insert(pointsTransactions).values({
      userId,
      points: config.rewardValue,
      transactionType: "earn",
      description: `推薦獎勵: ${config.name}`,
    });
  } else if (config.rewardType === "coupon") {
    // Create coupon for user
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + (config.validityDays || 30));

    await db.insert(coupons).values({
      userId,
      code: config.couponCode,
      description: config.name,
      discount: config.rewardValue,
      discountType: "fixed",
      couponType: config.couponType || "app",
      expiryDate,
      source: "referral_reward",
    });
  }
}

/**
 * Update referral statistics for a user
 */
export async function updateReferralStats(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Count successful referrals
  const successfulReferrals = await db
    .select()
    .from(referrals)
    .where(and(eq(referrals.referrerId, userId), eq(referrals.status, "completed")));

  // Check if stats record exists
  const existingStats = await db
    .select()
    .from(userReferralStats)
    .where(eq(userReferralStats.userId, userId))
    .limit(1);

  if (existingStats && existingStats.length > 0) {
    await db
      .update(userReferralStats)
      .set({
        successfulReferrals: successfulReferrals.length,
        totalReferrals: successfulReferrals.length,
      })
      .where(eq(userReferralStats.userId, userId));
  } else {
    await db.insert(userReferralStats).values({
      userId,
      successfulReferrals: successfulReferrals.length,
      totalReferrals: successfulReferrals.length,
    });
  }
}

/**
 * Get referral statistics for a user
 */
export async function getReferralStats(userId: number): Promise<any> {
  const db = await getDb();
  if (!db) return null;

  const stats = await db
    .select()
    .from(userReferralStats)
    .where(eq(userReferralStats.userId, userId))
    .limit(1);

  if (!stats || stats.length === 0) {
    return {
      userId,
      totalReferrals: 0,
      successfulReferrals: 0,
      totalReferralRewards: 0,
    };
  }

  return stats[0];
}

/**
 * Get user's referral link
 */
export async function getUserReferralLink(userId: number): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;

  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  if (!user || user.length === 0 || !user[0].memberCode) {
    return null;
  }

  return await generateReferralLink(userId, user[0].memberCode);
}

/**
 * Get referral history for a user
 */
export async function getReferralHistory(userId: number, limit: number = 10): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(referrals)
    .where(eq(referrals.referrerId, userId))
    .orderBy(desc(referrals.createdAt))
    .limit(limit);
}
