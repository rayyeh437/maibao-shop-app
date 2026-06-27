/**
 * 帳戶管理 API 路由
 * 僅限管理員使用
 */

import { router, publicProcedure } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { users } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { anomalyDetection } from "../../lib/anomaly-detection";
import { logAuditEvent, AuditEventType } from "../../lib/security-audit";

// 檢查是否為管理員
async function isAdmin(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  const userList = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (userList.length === 0) return false;
  return userList[0].role === "admin";
}

export const accountManagementRouter = router({
  /**
   * 取得所有被鎖定的帳戶
   */
  getLockedAccounts: publicProcedure
    .input(z.object({ adminId: z.number() }))
    .query(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 取得所有用戶並檢查是否被鎖定
      const allUsers = await db.select().from(users);

      const lockedAccounts = allUsers
        .filter((user) => anomalyDetection.isAccountLocked(user.id.toString()))
        .map((user) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          memberCode: user.memberCode,
          mobile: user.mobile,
          lockStatus: "locked",
          stats: anomalyDetection.getAccountStats(user.id.toString()),
        }));

      return lockedAccounts;
    }),

  /**
   * 取得帳戶詳細資訊
   */
  getAccountDetails: publicProcedure
    .input(z.object({ adminId: z.number(), userId: z.number() }))
    .query(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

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
      const stats = anomalyDetection.getAccountStats(user.id.toString());
      const loginAttempts = anomalyDetection.getLoginAttempts(user.id.toString(), 20);
      const alerts = anomalyDetection.getAlerts(user.id.toString(), 10);

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        nickname: user.nickname,
        memberCode: user.memberCode,
        mobile: user.mobile,
        role: user.role,
        createdAt: user.createdAt,
        lastSignedIn: user.lastSignedIn,
        stats,
        loginAttempts,
        alerts,
      };
    }),

  /**
   * 手動解鎖帳戶
   */
  unlockAccount: publicProcedure
    .input(
      z.object({
        adminId: z.number(),
        userId: z.number(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 檢查用戶是否存在
      const userList = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      const user = userList[0];

      // 解鎖帳戶
      anomalyDetection.unlockAccount(user.id.toString());

      // 記錄稽核事件
      await logAuditEvent(
        AuditEventType.ACCOUNT_UNLOCKED,
        `管理員 ${input.adminId} 手動解鎖帳戶 ${user.email}`,
        {
          userId: input.userId.toString(),
          details: {
            adminId: input.adminId.toString(),
            reason: input.reason,
          },
        }
      );

      return {
        success: true,
        message: `帳戶 ${user.email} 已成功解鎖`,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      };
    }),

  /**
   * 重置帳戶登入嘗試計數
   */
  resetLoginAttempts: publicProcedure
    .input(z.object({ adminId: z.number(), userId: z.number() }))
    .mutation(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 檢查用戶是否存在
      const userList = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      const user = userList[0];

      // 解鎖帳戶（重置登入嘗試）
      anomalyDetection.unlockAccount(user.id.toString());

      // 記錄稽核事件
      await logAuditEvent(
        AuditEventType.LOGIN_ATTEMPTS_RESET,
        `管理員 ${input.adminId} 重置帳戶 ${user.email} 的登入嘗試計數`,
        {
          userId: input.userId.toString(),
          details: {
            adminId: input.adminId.toString(),
          },
        }
      );

      return {
        success: true,
        message: `帳戶 ${user.email} 的登入嘗試計數已重置`,
      };
    }),

  /**
   * 清除帳戶的異常警報
   */
  clearAccountAlerts: publicProcedure
    .input(z.object({ adminId: z.number(), userId: z.number() }))
    .mutation(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 檢查用戶是否存在
      const userList = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      const user = userList[0];

      // 清除警報
      anomalyDetection.clearAlerts(user.id.toString());

      // 記錄稽核事件
      await logAuditEvent(
        AuditEventType.ALERTS_CLEARED,
        `管理員 ${input.adminId} 清除帳戶 ${user.email} 的異常警報`,
        {
          userId: input.userId.toString(),
          details: {
            adminId: input.adminId.toString(),
          },
        }
      );

      return {
        success: true,
        message: `帳戶 ${user.email} 的異常警報已清除`,
      };
    }),

  /**
   * 取得所有用戶（分頁）
   */
  getAllUsers: publicProcedure
    .input(
      z.object({
        adminId: z.number(),
        page: z.number().default(1),
        limit: z.number().default(20),
        search: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      if (!(await isAdmin(input.adminId))) {
        throw new Error("Unauthorized: Admin access required");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const allUsers = await db.select().from(users);

      // 分頁
      const offset = (input.page - 1) * input.limit;
      const paginatedUsers = allUsers.slice(offset, offset + input.limit);

      return {
        total: allUsers.length,
        page: input.page,
        limit: input.limit,
        users: paginatedUsers.map((user) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          memberCode: user.memberCode,
          mobile: user.mobile,
          role: user.role,
          createdAt: user.createdAt,
          lastSignedIn: user.lastSignedIn,
          isLocked: anomalyDetection.isAccountLocked(user.id.toString()),
          stats: anomalyDetection.getAccountStats(user.id.toString()),
        })),
      };
    }),
});
