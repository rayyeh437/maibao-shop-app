/**
 * OTP (One-Time Password) 服務
 * 用於手機號碼驗證的簡訊驗證碼系統
 * 
 * 功能：
 * - 產生 6 位數驗證碼
 * - 暫存驗證碼（5 分鐘有效期）
 * - 驗證輸入的驗證碼
 * - 防止頻繁發送（60 秒冷卻期）
 * - 優先使用三竹簡訊（台灣門號），備用山竹簡訊，國際號碼使用 Twilio
 */

import { sendOtpMitake } from "./mitake-sms";
import { sendSmsViaSanchu } from "./sanchu-sms";
import { sendSmsOtp as sendSmsViaTwilio } from "./twilio-sms";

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
function cleanExpired(): void {
  const now = Date.now();
  for (const [key, record] of otpStore.entries()) {
    if (now > record.expiresAt) {
      otpStore.delete(key);
    }
  }
}

/**
 * 發送 OTP 驗證碼
 * 優先使用山竹簡訊（台灣門號），失敗則使用 Twilio（國際門號）
 * 
 * @returns 成功時返回 { success: true, message: string }
 */
export async function sendOtp(userId: number, mobile: string): Promise<{ success: boolean; message: string }> {
  try {
    cleanExpired();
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

    // 優先使用三竹簡訊（台灣門號），備用山竹簡訊，失敗則使用 Twilio（國際門號）
    let sent = await sendOtpMitake(mobile, code);
    if (!sent) {
      sent = await sendSmsViaSanchu(mobile, code);
    }
    if (!sent) {
      sent = await sendSmsViaTwilio(mobile, code);
    }
    
    if (!sent) {
      return {
        success: false,
        message: "簡訊發送失敗，請稍後重試",
      };
    }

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

    return {
      success: true,
      message: "驗證碼已發送至您的手機",
    };
  } catch (error) {
    console.error("Failed to send OTP:", error);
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
    cleanExpired();
    const key = getKey(userId, mobile);
    const record = otpStore.get(key);

    if (!record) {
      return { success: false, message: "驗證碼不存在或已過期" };
    }

    // 檢查過期
    if (Date.now() > record.expiresAt) {
      otpStore.delete(key);
      return { success: false, message: "驗證碼已過期" };
    }

    // 檢查嘗試次數
    if (record.attempts >= MAX_ATTEMPTS) {
      return { success: false, message: "嘗試次數過多，請重新申請驗證碼" };
    }

    // 檢查驗證碼
    if (code !== record.code) {
      record.attempts++;
      return { success: false, message: "驗證碼不正確" };
    }

    // 驗證成功
    record.verified = true;
    return { success: true, message: "驗證成功" };
  } catch (error) {
    console.error("Failed to verify OTP:", error);
    return { success: false, message: "驗證失敗，請稍後重試" };
  }
}

/**
 * 清除 OTP 記錄（驗證成功後）
 */
export function clearOtp(userId: number, mobile: string): void {
  const key = getKey(userId, mobile);
  otpStore.delete(key);
}

/**
 * 取得 OTP 記錄（用於測試）
 */
export function getOtpRecord(userId: number, mobile: string): OtpRecord | undefined {
  const key = getKey(userId, mobile);
  return otpStore.get(key);
}
