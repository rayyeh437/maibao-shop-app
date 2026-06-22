/**
 * OTP (One-Time Password) 服務
 * 用於手機號碼驗證的簡訊驗證碼系統
 * 
 * 功能：
 * - 產生 6 位數驗證碼
 * - 暫存驗證碼（5 分鐘有效期）
 * - 驗證輸入的驗證碼
 * - 防止頻繁發送（60 秒冷卻期）
 * - 整合 Firebase Admin SDK 發送真實簡訊
 */

import { sendOtpViaFirebaseAdmin, isFirebaseAdminConfigured } from "../_core/firebase-admin-sms";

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
 * 
 * @returns 成功時返回 { success: true, message: string }
 * @throws 冷卻期未到或其他錯誤時拋出異常
 */
export async function sendOtp(userId: number, mobile: string): Promise<{ success: boolean; message: string; cooldownSeconds?: number }> {
  cleanExpired();
  
  const key = getKey(userId, mobile);
  const existing = otpStore.get(key);
  
  // 檢查冷卻期
  if (existing && !existing.verified) {
    const elapsed = Date.now() - existing.createdAt;
    if (elapsed < OTP_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((OTP_COOLDOWN_MS - elapsed) / 1000);
      return {
        success: false,
        message: `請等待 ${remainingSeconds} 秒後再重新發送`,
        cooldownSeconds: remainingSeconds,
      };
    }
  }
  
  // 產生新驗證碼
  const code = generateCode();
  const now = Date.now();
  
  const record: OtpRecord = {
    code,
    mobile,
    userId,
    createdAt: now,
    expiresAt: now + OTP_EXPIRY_MS,
    verified: false,
    attempts: 0,
  };
  
  otpStore.set(key, record);
  
  // 嘗試透過 Firebase Admin SDK 發送真實簡訊
  if (isFirebaseAdminConfigured()) {
    try {
      const firebaseResult = await sendOtpViaFirebaseAdmin(userId.toString(), mobile);
      if (firebaseResult.success) {
        console.log(`[OTP] Firebase SMS 已發送至 ${mobile}（驗證碼：${code}，有效期 5 分鐘）`);
        return {
          success: true,
          message: `驗證碼已發送至 ${mobile}`,
        };
      } else {
        console.warn(`[OTP] Firebase SMS 發送失敗: ${firebaseResult.message}`);
        // 降級到本地模擬模式
        console.log(`[OTP] 降級到本地模擬模式。驗證碼：${code}（有效期 5 分鐘）`);
      }
    } catch (error) {
      console.error(`[OTP] Firebase SMS 發送異常:`, error);
      console.log(`[OTP] 降級到本地模擬模式。驗證碼：${code}（有效期 5 分鐘）`);
    }
  } else {
    // Firebase 未配置，使用本地模擬模式
    console.log(`[OTP] Firebase 未配置，使用本地模擬模式。驗證碼已發送至 ${mobile}：${code}（有效期 5 分鐘）`);
  }
  
  return {
    success: true,
    message: `驗證碼已發送至 ${mobile}`,
  };
}

/**
 * 驗證 OTP 驗證碼
 * 
 * @returns 驗證結果
 */
export function verifyOtp(userId: number, mobile: string, code: string): { success: boolean; message: string } {
  cleanExpired();
  
  const key = getKey(userId, mobile);
  const record = otpStore.get(key);
  
  if (!record) {
    return {
      success: false,
      message: "驗證碼不存在或已過期，請重新發送",
    };
  }
  
  if (record.verified) {
    return {
      success: true,
      message: "此手機號碼已驗證",
    };
  }
  
  // 檢查是否過期
  if (Date.now() > record.expiresAt) {
    otpStore.delete(key);
    return {
      success: false,
      message: "驗證碼已過期，請重新發送",
    };
  }
  
  // 檢查嘗試次數
  if (record.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(key);
    return {
      success: false,
      message: "驗證碼嘗試次數過多，請重新發送",
    };
  }
  
  // 增加嘗試次數
  record.attempts += 1;
  
  // 驗證碼比對
  if (record.code !== code) {
    return {
      success: false,
      message: `驗證碼錯誤，還剩 ${MAX_ATTEMPTS - record.attempts} 次嘗試機會`,
    };
  }
  
  // 驗證成功
  record.verified = true;
  return {
    success: true,
    message: "手機號碼驗證成功",
  };
}

/**
 * 檢查某手機號碼是否已通過 OTP 驗證
 */
export function isOtpVerified(userId: number, mobile: string): boolean {
  const key = getKey(userId, mobile);
  const record = otpStore.get(key);
  return record?.verified === true;
}

/**
 * 清除用戶的 OTP 記錄（例如手機號碼變更時）
 */
export function clearOtp(userId: number, mobile: string): void {
  const key = getKey(userId, mobile);
  otpStore.delete(key);
}
