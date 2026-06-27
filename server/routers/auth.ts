import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { users } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import * as crypto from "crypto";
import { sendOtp, verifyOtp } from "../services/otp";
import { checkAllRateLimits } from "../services/rate-limiter";
import { anomalyDetection } from "../../lib/anomaly-detection";
import { alertNotification } from "../../lib/alert-notification";
import { getNormalizedClientIp } from "../_core/ip-utils";
import {
  generateCaptcha,
  verifyCaptcha,
  isCaptchaVerified,
  generateCaptchaDataUrl,
} from "../services/captcha";
import {
  recordIpRequest,
  isCaptchaRequiredForIp,
  setCaptchaIdForIp,
  markCaptchaAsVerified,
} from "../services/captcha-tracker";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

/**
 * 產生唯一的會員編號：SM + 6位隨機數字（例如 SM482037）
 * 會檢查資料庫確保不重複
 */
async function generateMemberCode(): Promise<string> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    // 產生 6 位隨機數字
    const digits = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("");
    const code = `SM${digits}`;

    // 檢查是否已存在
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.memberCode, code))
      .limit(1);

    if (existing.length === 0) {
      return code;
    }

    attempts++;
  }

  throw new Error("Failed to generate unique member code after maximum attempts");
}

/** 檢查暱稱是否在兩週冷卻期內 */
function isNicknameCooldownActive(nicknameUpdatedAt: Date | null): boolean {
  if (!nicknameUpdatedAt) return false;
  const twoWeeksMs = 14 * 24 * 60 * 60 * 1000;
  return Date.now() - nicknameUpdatedAt.getTime() < twoWeeksMs;
}

/** 計算暱稱冷卻期剩餘天數 */
function getNicknameCooldownDaysLeft(nicknameUpdatedAt: Date | null): number {
  if (!nicknameUpdatedAt) return 0;
  const twoWeeksMs = 14 * 24 * 60 * 60 * 1000;
  const elapsed = Date.now() - nicknameUpdatedAt.getTime();
  const remaining = twoWeeksMs - elapsed;
  return remaining > 0 ? Math.ceil(remaining / (24 * 60 * 60 * 1000)) : 0;
}

export const authRouter = router({
  registerLocal: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(6),
        name: z.string().min(2),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      if (existing.length > 0) {
        throw new Error("Email already registered");
      }

      // 產生唯一的會員編號
      const memberCode = await generateMemberCode();

      await db.insert(users).values({
        email: input.email,
        name: input.name,
        realName: input.name, // 註冊時填寫的姓名即為真實姓名
        realNameLocked: 1, // 註冊時即鎖定，無法再更改
        nickname: input.name, // 預設暱稱為註冊姓名
        passwordHash: hashPassword(input.password),
        loginMethod: "local",
        openId: `local_${Date.now()}_${Math.random()}`,
        isVerified: 1,
        memberCode,
      });

      return { success: true, memberCode };
    }),

  loginLocal: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string(),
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

      if (userList.length === 0 || !userList[0].passwordHash) {
        // 記錄登入失敗
        anomalyDetection.recordLoginAttempt(input.email, false);
        throw new Error("Invalid email or password");
      }

      const user = userList[0];
      
      // 檢查帳戶是否被鎖定
      if (anomalyDetection.isAccountLocked(user.id.toString())) {
        throw new Error("帳戶已被鎖定，請聯繫客服");
      }
      
      if (!user.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
        // 記錄登入失敗
        anomalyDetection.recordLoginAttempt(user.id.toString(), false);
        throw new Error("Invalid email or password");
      }
      
      // 記錄成功登入
      anomalyDetection.recordLoginAttempt(user.id.toString(), true);
      
      // 發送異常活動警報
      const alerts = anomalyDetection.getAlerts(user.id.toString(), 1);
      if (alerts.length > 0) {
        const alert = alerts[0];
        await alertNotification.sendAlert(alert, user.id.toString());
      }

      await db
        .update(users)
        .set({ lastSignedIn: new Date() })
        .where(eq(users.id, user.id));

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          nickname: user.nickname,
          openId: user.openId,
          memberCode: user.memberCode,
          realName: user.realName,
          realNameLocked: user.realNameLocked,
          mobile: user.mobile,
          role: user.role,
        },
      };
    }),

  getProfile: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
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
      return {
        id: user.id,
        name: user.name,
        nickname: user.nickname,
        nicknameUpdatedAt: user.nicknameUpdatedAt,
        nicknameCooldownDaysLeft: getNicknameCooldownDaysLeft(user.nicknameUpdatedAt),
        realName: user.realName,
        realNameLocked: user.realNameLocked ?? 0,
        email: user.email,
        mobile: user.mobile,
        mobileVerified: user.mobileVerified ?? 0,
        phone: user.phone,
        address: user.address,
        city: user.city,
        district: user.district,
        zipCode: user.zipCode,
        memberCode: user.memberCode,
        role: user.role,
      };
    }),

  updateProfile: publicProcedure
    .input(
      z.object({
        userId: z.number(),
        nickname: z.string().min(1).max(50).optional(),
        realName: z.string().min(2).max(50).optional(),
        mobile: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        district: z.string().optional(),
        zipCode: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const { userId, nickname, realName, ...otherData } = input;

      // 獲取當前用戶資料
      const userList = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (userList.length === 0) {
        throw new Error("User not found");
      }

      const currentUser = userList[0];
      const updateData: Record<string, any> = { ...otherData };

      // 處理暱稱更新（兩週冷卻期）
      if (nickname !== undefined && nickname !== currentUser.nickname) {
        if (isNicknameCooldownActive(currentUser.nicknameUpdatedAt)) {
          const daysLeft = getNicknameCooldownDaysLeft(currentUser.nicknameUpdatedAt);
          throw new Error(`暱稱修改冷卻中，還需等待 ${daysLeft} 天才能再次修改`);
        }
        updateData.nickname = nickname;
        updateData.nicknameUpdatedAt = new Date();
      }

      // 處理真實姓名更新（保存後鎖定）
      if (realName !== undefined) {
        if (currentUser.realNameLocked === 1) {
          throw new Error("真實姓名已鎖定，無法再次修改");
        }
        updateData.realName = realName;
        updateData.realNameLocked = 1; // 保存後立即鎖定
      }

      await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId));

      return { success: true };
    }),

  /** 發送 OTP 驗證碼到手機 */
  sendOtp: publicProcedure
    .input(z.object({
      userId: z.number(),
      mobile: z.string().regex(/^09\d{8}$/, "手機號碼格式無效，請輸入 09 開頭的 10 位數字"),
      captchaId: z.string().optional(),
      captchaCode: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { userId, mobile, captchaId, captchaCode } = input;
      
      // 執行頻率限制檢查
      const clientIp = getNormalizedClientIp(ctx.req);
      const rateLimitCheck = checkAllRateLimits(clientIp, mobile);
      
      if (!rateLimitCheck.allowed) {
        return {
          success: false,
          message: rateLimitCheck.reason || "請求過於頻繁，請稍後再試",
        };
      }
      
      // 記錄 IP 請求並檢查是否需要驗證碼
      const trackerResult = recordIpRequest(clientIp);
      
      // 檢查是否需要驗證碼
      if (trackerResult.captchaRequired) {
        // 如果還沒有驗證碼 ID，生成新的
        if (!captchaId) {
          const { captchaId: newCaptchaId, code } = generateCaptcha(clientIp);
          setCaptchaIdForIp(clientIp, newCaptchaId);
          const imageUrl = generateCaptchaDataUrl(code);
          
          return {
            success: false,
            message: "請先完成圖形驗證",
            requiresCaptcha: true,
            captchaId: newCaptchaId,
            captchaImage: imageUrl,
          };
        }
        
        // 驗證使用者提交的驗證碼
        if (!captchaCode) {
          return {
            success: false,
            message: "請輸入驗證碼",
            requiresCaptcha: true,
            captchaId,
          };
        }
        
        const captchaResult = verifyCaptcha(captchaId, captchaCode);
        if (!captchaResult.verified) {
          return {
            success: false,
            message: captchaResult.message || "驗證碼錯誤",
            requiresCaptcha: true,
            captchaId,
            remaining: captchaResult.remaining,
          };
        }
        
        // 驗證碼驗證成功，標記 IP 為已驗證
        markCaptchaAsVerified(clientIp);
      }
      
      const result = await sendOtp(userId, mobile);
      return result;
    }),

  /** 驗證 OTP 驗證碼 */
  verifyOtp: publicProcedure
    .input(z.object({
      userId: z.number(),
      mobile: z.string().regex(/^09\d{8}$/, "手機號碼格式無效"),
      code: z.string().length(6, "驗證碼必須為 6 位數字"),
    }))
    .mutation(async ({ input }) => {
      const { userId, mobile, code } = input;
      const result = verifyOtp(userId, mobile, code);

      // 驗證成功後，將手機號碼儲存到用戶資料
      if (result.success) {
        const db = await getDb();
        if (db) {
          await db
            .update(users)
            .set({ mobile, mobileVerified: 1 })
            .where(eq(users.id, userId));
        }
      }

      return result;
    }),

  /** 檢查手機號碼是否已驗證 */
  checkMobileVerified: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const userList = await db
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (userList.length === 0) {
        return { verified: false, mobile: null };
      }

      const user = userList[0];
      return {
        verified: user.mobileVerified === 1,
        mobile: user.mobile,
      };
    }),

  /** 檢查用戶是否可以購買預購商品（需要真實姓名和已驗證手機） */
  checkPreorderEligibility: publicProcedure
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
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
      const missingFields: string[] = [];

      if (!user.realName) {
        missingFields.push("真實姓名");
      }
      if (!user.mobile || user.mobileVerified !== 1) {
        missingFields.push("已驗證手機號碼");
      }

      return {
        eligible: missingFields.length === 0,
        missingFields,
        message: missingFields.length > 0
          ? `請先填寫${missingFields.join("和")}才能購買預購商品`
          : "可以購買預購商品",
      };
    }),
});
