import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import { getDb } from "@/server/db";
import { users } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * 模擬電子郵件驗證和密碼重置
 * 在生產環境中，應使用真實的電子郵件服務（如 SendGrid、Mailgun 等）
 */

export const emailRouter = router({
  /**
   * 發送驗證碼
   */
  sendVerificationCode: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const userList = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      // 在生產環境中，這裡應該發送真實的電子郵件
      // 模擬驗證碼：123456
      console.log(`[模擬] 驗證碼已發送至 ${input.email}: 123456`);

      return {
        success: true,
        message: "驗證碼已發送",
      };
    }),

  /**
   * 驗證電子郵件
   */
  verifyEmail: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        code: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 模擬驗證碼驗證
      if (input.code !== "123456") {
        throw new Error("Invalid verification code");
      }

      const userList = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      // 更新用戶驗證狀態
      await db
        .update(users)
        .set({ isVerified: 1 })
        .where(eq(users.id, userList[0].id));

      return {
        success: true,
        message: "電子郵件驗證成功",
      };
    }),

  /**
   * 發送密碼重置連結
   */
  sendPasswordResetLink: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const userList = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (userList.length === 0) {
        // 不洩露用戶不存在的信息
        return {
          success: true,
          message: "如果該電子郵件已註冊，密碼重置連結已發送",
        };
      }

      // 在生產環境中，這裡應該發送真實的電子郵件
      // 生成重置令牌並存儲到數據庫
      const resetToken = `reset_${Date.now()}_${Math.random()}`;
      console.log(
        `[模擬] 密碼重置連結已發送至 ${input.email}: /reset-password?token=${resetToken}`
      );

      return {
        success: true,
        message: "如果該電子郵件已註冊，密碼重置連結已發送",
      };
    }),

  /**
   * 重置密碼
   */
  resetPassword: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        newPassword: z.string().min(6),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const userList = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      // 在生產環境中，應該驗證重置令牌
      // 這裡簡化為直接重置密碼
      const crypto = await import("crypto");
      const passwordHash = crypto
        .createHash("sha256")
        .update(input.newPassword)
        .digest("hex");

      await db
        .update(users)
        .set({ passwordHash })
        .where(eq(users.id, userList[0].id));

      return {
        success: true,
        message: "密碼已重置",
      };
    }),
});
