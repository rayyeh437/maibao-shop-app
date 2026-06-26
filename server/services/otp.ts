/**
 * OTP (One-Time Password) 服務
 * 用於手機號碼驗證的簡訊驗證碼系統
 * 
 * 功能：
 * - 產生 6 位數驗證碼
 * - 暫存驗證碼（5 分鐘有效期）
 * - 驗證輸入的驗證碼
 * - 防止頻繁發送（60 秒冷卻期）
 * - 開發環境：使用模擬簡訊
 * - 生產環境：優先使用三竹簡訊（台灣門號），備用山竹簡訊，國際號碼使用 Twilio
 */

import { sendOtpMitake } from "./mitake-sms";
import { sendSmsViaSanchu } from "./sanchu-sms";
import { sendSmsOtp as sendSmsViaTwilio } from "./twilio-sms";
import { sendMockOtp } from "./mock-sms";
import { logSmsSent, logSmsFailed } from "./sms-log";

// 檢查是否為開發環境
// 只有在 NODE_ENV 明確設為 'development' 時才使用模擬簡訊
const isDevelopment = process.env.NODE_ENV === "development";

interface OtpRecord {
  code: string;
  mobile: string;
  userId: number;
  createdAt: number;
  expiresAt: number;
  verified: boolean;
  attempts: number;
}

// 記憶體暫存 OTP 記錄（生產環境應使用 Redis）
const otpStore = new Map<string, OtpRecord>();

// 配置
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 分鐘有效期
const OTP_COOLDOWN_MS = 60 * 1000; // 60 秒冷卻期
const MAX_ATTEMPTS = 5; // 最多嘗試次數

/**
 * 產生 6 位數隨機驗證碼
 */
function generateCode(): string {
  return Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("");
}

/**
 * 取得 OTP 記錄的 key
 */
function getKey(userId: number, mobile: string): string {
  return `${userId}:${mobile}`;
}

/**
 * 清理過期的 OTP 記錄
 */
function cleanupExpiredOtps() {
  const now = Date.now();
  for (const [key, record] of otpStore.entries()) {
    if (now > record.expiresAt) {
      otpStore.delete(key);
    }
  }
}

/**
 * 發送 OTP 驗證碼
 */
export async function sendOtp(userId: number, mobile: string) {
  try {
    cleanupExpiredOtps();

    const key = getKey(userId, mobile);
    const existing = otpStore.get(key);

    // 檢查冷卻期
    if (existing && Date.now() - existing.createdAt < OTP_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((OTP_COOLDOWN_MS - (Date.now() - existing.createdAt)) / 1000);
      return {
        success: false,
        message: `請等待 ${remainingSeconds} 秒後再試`,
      };
    }

    const code = generateCode();
    const now = Date.now();

    console.log(`[OTP] Attempting to send OTP to ${mobile} for user ${userId}`);
    console.log(`[OTP] NODE_ENV: ${process.env.NODE_ENV}`);
    console.log(`[OTP] Environment: ${isDevelopment ? "DEVELOPMENT (Mock SMS)" : "PRODUCTION (Real SMS)"}`);

    // 在開發環境中使用模擬簡訊
    if (isDevelopment) {
      console.log("[OTP] Using Mock SMS for development");
      const sent = await sendMockOtp(mobile, code);
      
      if (!sent) {
        console.error("[OTP] Mock SMS failed");
        await logSmsFailed(
          { phoneNumber: mobile, content: `OTP: ${code}`, type: "otp", userId },
          "Mock SMS failed"
        );
        return {
          success: false,
          message: "簡訊發送失敗，請檢查網路連線或稍後重試",
        };
      }

      // 記錄簡訊發送
      await logSmsSent({
        phoneNumber: mobile,
        content: `OTP: ${code}`,
        type: "otp",
        userId,
      });

      // 暫存 OTP 記錄
      otpStore.set(key, {
        code,
        mobile,
        userId,
        createdAt: now,
        expiresAt: now + OTP_EXPIRY_MS,
        verified: false,
        attempts: 0,
      });

      console.log(`[OTP] Mock OTP sent successfully to ${mobile}`);
      return {
        success: true,
        message: "驗證碼已發送至您的手機",
      };
    }

    // 生產環境：優先使用三竹簡訊（台灣門號），備用山竹簡訊，失敗則使用 Twilio（國際門號）
    let sent = false;
    let lastError = "";

    // 嘗試三竹簡訊
    console.log("[OTP] Trying Mitake SMS...");
    sent = await sendOtpMitake(mobile, code);
    if (sent) {
      console.log("[OTP] Mitake SMS sent successfully");
    } else {
      lastError = "Mitake SMS failed";
      console.warn("[OTP] Mitake SMS failed, trying Sanchu...");
      
      // 嘗試山竹簡訊
      sent = await sendSmsViaSanchu(mobile, code);
      if (sent) {
        console.log("[OTP] Sanchu SMS sent successfully");
      } else {
        lastError = "Sanchu SMS failed";
        console.warn("[OTP] Sanchu SMS failed, trying Twilio...");
        
        // 嘗試 Twilio
        sent = await sendSmsViaTwilio(mobile, code);
        if (sent) {
          console.log("[OTP] Twilio SMS sent successfully");
        } else {
          lastError = "Twilio SMS failed";
          console.error("[OTP] All SMS providers failed");
        }
      }
    }
    
    if (!sent) {
      console.error(`[OTP] Failed to send OTP: ${lastError}`);
      await logSmsFailed(
        { phoneNumber: mobile, content: `OTP: ${code}`, type: "otp", userId },
        lastError
      );
      return {
        success: false,
        message: "簡訊發送失敗，請檢查網路連線或稍後重試",
        provider: lastError,
      };
    }

    // 記錄簡訊發送
    await logSmsSent({
      phoneNumber: mobile,
      content: `OTP: ${code}`,
      type: "otp",
      userId,
    });

    // 暫存 OTP 記錄
    otpStore.set(key, {
      code,
      mobile,
      userId,
      createdAt: now,
      expiresAt: now + OTP_EXPIRY_MS,
      verified: false,
      attempts: 0,
    });

    console.log(`[OTP] OTP sent successfully to ${mobile}`);
    return {
      success: true,
      message: "驗證碼已發送至您的手機",
    };
  } catch (error) {
    console.error("[OTP] Exception while sending OTP:", error);
    return {
      success: false,
      message: "發送驗證碼失敗，請稍後重試",
    };
  }
}

/**
 * 驗證 OTP 驗證碼
 */
export function verifyOtp(
  userId: number,
  mobile: string,
  code: string
): { success: boolean; message: string } {
  try {
    cleanupExpiredOtps();

    const key = getKey(userId, mobile);
    const record = otpStore.get(key);

    if (!record) {
      return {
        success: false,
        message: "驗證碼不存在或已過期，請重新申請",
      };
    }

    // 檢查是否已過期
    if (Date.now() > record.expiresAt) {
      otpStore.delete(key);
      return {
        success: false,
        message: "驗證碼已過期，請重新申請",
      };
    }

    // 檢查嘗試次數
    if (record.attempts >= MAX_ATTEMPTS) {
      otpStore.delete(key);
      return {
        success: false,
        message: "嘗試次數過多，請重新申請驗證碼",
      };
    }

    // 驗證碼不符
    if (code !== record.code) {
      record.attempts += 1;
      return {
        success: false,
        message: `驗證碼錯誤，還有 ${MAX_ATTEMPTS - record.attempts} 次嘗試機會`,
      };
    }

    // 驗證成功
    record.verified = true;
    otpStore.delete(key);

    return {
      success: true,
      message: "驗證成功",
    };
  } catch (error) {
    console.error("[OTP] Exception while verifying OTP:", error);
    return {
      success: false,
      message: "驗證失敗，請稍後重試",
    };
  }
}

/**
 * 檢查 OTP 是否已驗證
 */
export function isOtpVerified(userId: number, mobile: string): boolean {
  const key = getKey(userId, mobile);
  const record = otpStore.get(key);
  return record?.verified ?? false;
}
