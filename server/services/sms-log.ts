/**
 * 簡訊發送日誌服務
 * 用於記錄所有簡訊發送的詳細資訊
 */

import { getDb } from "@/server/db";
import { smsLogs, type InsertSmsLog, type SmsLog } from "@/drizzle/schema";
import { eq, desc, and, gte, lte, like } from "drizzle-orm";

/**
 * 記錄簡訊發送
 */
export async function logSmsSent(data: InsertSmsLog): Promise<SmsLog | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    await db.insert(smsLogs).values({
      ...data,
      status: "sent",
      sentAt: new Date(),
    });

    return null;
  } catch (error) {
    console.error("[SMS Log] Failed to log SMS sent:", error);
    return null;
  }
}

/**
 * 記錄簡訊發送失敗
 */
export async function logSmsFailed(
  data: InsertSmsLog,
  failureReason: string,
  apiResponse?: string
): Promise<SmsLog | null> {
  try {
    const db = await getDb();
    if (!db) return null;

    await db.insert(smsLogs).values({
      ...data,
      status: "failed",
      failureReason,
      apiResponse,
      sentAt: new Date(),
    });

    return null;
  } catch (error) {
    console.error("[SMS Log] Failed to log SMS failed:", error);
    return null;
  }
}

/**
 * 更新簡訊投遞狀態
 */
export async function updateSmsDeliveryStatus(
  smsId: string,
  status: "delivered" | "failed"
): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;

    const updateData: any = {
      status,
    };

    if (status === "delivered") {
      updateData.deliveredAt = new Date();
    }

    await db
      .update(smsLogs)
      .set(updateData)
      .where(eq(smsLogs.smsId, smsId));

    return true;
  } catch (error) {
    console.error("[SMS Log] Failed to update SMS delivery status:", error);
    return false;
  }
}

/**
 * 取得簡訊日誌列表
 */
export async function getSmsLogs(filters?: {
  phoneNumber?: string;
  type?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}): Promise<{ logs: SmsLog[]; total: number }> {
  try {
    const db = await getDb();
    if (!db) return { logs: [], total: 0 };

    const conditions: any[] = [];

    if (filters?.phoneNumber) {
      conditions.push(like(smsLogs.phoneNumber, `%${filters.phoneNumber}%`));
    }

    if (filters?.type) {
      conditions.push(eq(smsLogs.type, filters.type as any));
    }

    if (filters?.status) {
      conditions.push(eq(smsLogs.status, filters.status as any));
    }

    if (filters?.startDate) {
      conditions.push(gte(smsLogs.createdAt, filters.startDate));
    }

    if (filters?.endDate) {
      conditions.push(lte(smsLogs.createdAt, filters.endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const logs = await db
      .select()
      .from(smsLogs)
      .where(whereClause || undefined)
      .orderBy(desc(smsLogs.createdAt))
      .limit(filters?.limit || 50)
      .offset(filters?.offset || 0);

    // 取得總數
    const countResult = await db
      .select({ count: smsLogs.id })
      .from(smsLogs)
      .where(whereClause || undefined);

    const total = countResult.length > 0 ? (countResult[0] as any)?.count : 0;

    return { logs: logs as SmsLog[], total: total as number };
  } catch (error) {
    console.error("[SMS Log] Failed to get SMS logs:", error);
    return { logs: [], total: 0 };
  }
}

/**
 * 取得簡訊統計資訊
 */
export async function getSmsStats(filters?: {
  startDate?: Date;
  endDate?: Date;
}): Promise<{
  total: number;
  sent: number;
  failed: number;
  delivered: number;
  pending: number;
  byType: Record<string, number>;
  successRate: number;
}> {
  try {
    const db = await getDb();
    if (!db) {
      return {
        total: 0,
        sent: 0,
        failed: 0,
        delivered: 0,
        pending: 0,
        byType: {},
        successRate: 0,
      };
    }

    const conditions: any[] = [];

    if (filters?.startDate) {
      conditions.push(gte(smsLogs.createdAt, filters.startDate));
    }

    if (filters?.endDate) {
      conditions.push(lte(smsLogs.createdAt, filters.endDate));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const allLogs = await db
      .select()
      .from(smsLogs)
      .where(whereClause || undefined);

    const total = allLogs.length;
    const sent = allLogs.filter((l: SmsLog) => l.status === "sent").length;
    const failed = allLogs.filter((l: SmsLog) => l.status === "failed").length;
    const delivered = allLogs.filter((l: SmsLog) => l.status === "delivered").length;
    const pending = allLogs.filter((l: SmsLog) => l.status === "pending").length;

    // 按類型統計
    const byType: Record<string, number> = {};
    allLogs.forEach((log: SmsLog) => {
      byType[log.type] = (byType[log.type] || 0) + 1;
    });

    const successRate = total > 0 ? ((sent + delivered) / total) * 100 : 0;

    return {
      total,
      sent,
      failed,
      delivered,
      pending,
      byType,
      successRate: Math.round(successRate * 100) / 100,
    };
  } catch (error) {
    console.error("[SMS Log] Failed to get SMS stats:", error);
    return {
      total: 0,
      sent: 0,
      failed: 0,
      delivered: 0,
      pending: 0,
      byType: {},
      successRate: 0,
    };
  }
}

/**
 * 取得特定用戶的簡訊日誌
 */
export async function getUserSmsLogs(userId: number): Promise<SmsLog[]> {
  try {
    const db = await getDb();
    if (!db) return [];

    const logs = await db
      .select()
      .from(smsLogs)
      .where(eq(smsLogs.userId, userId))
      .orderBy(desc(smsLogs.createdAt))
      .limit(100);

    return logs as SmsLog[];
  } catch (error) {
    console.error("[SMS Log] Failed to get user SMS logs:", error);
    return [];
  }
}

/**
 * 取得特定訂單的簡訊日誌
 */
export async function getOrderSmsLogs(orderId: number): Promise<SmsLog[]> {
  try {
    const db = await getDb();
    if (!db) return [];

    const logs = await db
      .select()
      .from(smsLogs)
      .where(eq(smsLogs.orderId, orderId))
      .orderBy(desc(smsLogs.createdAt));

    return logs as SmsLog[];
  } catch (error) {
    console.error("[SMS Log] Failed to get order SMS logs:", error);
    return [];
  }
}
