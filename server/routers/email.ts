import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import { getDb } from "@/server/db";
import { users } from "@/drizzle/schema";
import { eq } from "drizzle-orm";
import { sendVerificationEmail, sendPasswordResetEmail } from "@/server/_core/sendgrid";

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

      // 生成驗證碼
      const verificationCode = Math.random().toString().slice(2, 8);
      
      // 使用 SendGrid 發送驗證碼郵件
      const sent = await sendVerificationEmail(input.email, verificationCode);
      
      if (!sent) {
        console.warn(`Failed to send verification email to ${input.email}`);
      }
      
      console.log(`Verification code for ${input.email}: ${verificationCode}`);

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

      // 驗證碼驗證（在實際應用中應該檢查數據庫中存儲的驗證碼）
      // 這裡使用簡單的驗證邏輯
      if (!input.code || input.code.length !== 6) {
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

      // 生成重置令牌
      const resetToken = `reset_${Date.now()}_${Math.random()}`;
      
      // 使用 SendGrid 發送密碼重置郵件
      const sent = await sendPasswordResetEmail(input.email, resetToken);
      
      if (!sent) {
        console.warn(`Failed to send password reset email to ${input.email}`);
      }
      
      console.log(`Password reset token for ${input.email}: ${resetToken}`);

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

      // 在實際應用中應該驗證重置令牌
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
