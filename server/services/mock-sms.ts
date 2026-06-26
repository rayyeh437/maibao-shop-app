/**
 * 模擬簡訊服務 - 用於開發環境
 * 在沙箱環境中無法訪問外部 HTTP API，使用此服務模擬簡訊發送
 * 
 * 在生產環境中，此服務會被真實的簡訊提供商服務替代
 */

// 模擬的簡訊記錄（開發用）
const mockSmsLog: Array<{
  phoneNumber: string;
  message: string;
  timestamp: Date;
  type: "otp" | "order" | "promo";
}> = [];

// 模擬的 OTP 代碼存儲（開發用）
const mockOtpCodes: Map<string, { code: string; timestamp: Date }> = new Map();

/**
 * 檢查是否為台灣門號
 */
function isTaiwanNumber(phoneNumber: string): boolean {
  const cleaned = phoneNumber.replace(/\D/g, "");
  return /^09\d{8}$/.test(cleaned) || /^8869\d{8}$/.test(cleaned);
}

/**
 * 標準化台灣門號格式
 */
function normalizeTaiwanNumber(phoneNumber: string): string {
  let cleaned = phoneNumber.replace(/\D/g, "");
  
  if (cleaned.startsWith("886")) {
    cleaned = "0" + cleaned.substring(3);
  }
  
  return cleaned;
}

/**
 * 模擬發送簡訊
 * 
 * @param phoneNumber 收件人電話號碼
 * @param message 簡訊內容
 * @param type 簡訊類型
 * @returns 成功返回 true
 */
export async function sendMockSms(
  phoneNumber: string,
  message: string,
  type: "otp" | "order" | "promo" = "otp"
): Promise<boolean> {
  try {
    if (!isTaiwanNumber(phoneNumber)) {
      console.warn(`[Mock SMS] Not a Taiwan number: ${phoneNumber}`);
      return false;
    }

    const normalizedNumber = normalizeTaiwanNumber(phoneNumber);

    // 模擬 API 延遲（100-500ms）
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 400 + 100));

    // 記錄簡訊
    mockSmsLog.push({
      phoneNumber: normalizedNumber,
      message,
      timestamp: new Date(),
      type,
    });

    console.log(`[Mock SMS] ✅ SMS sent to ${normalizedNumber}`);
    console.log(`[Mock SMS] Message: ${message.substring(0, 60)}...`);
    console.log(`[Mock SMS] Total sent: ${mockSmsLog.length}`);

    return true;
  } catch (error) {
    console.error(`[Mock SMS] Failed to send SMS:`, error);
    return false;
  }
}

/**
 * 模擬發送 OTP 驗證碼
 * 
 * @param phoneNumber 收件人電話號碼
 * @param otp 6 位數驗證碼
 * @returns 成功返回 true
 */
export async function sendMockOtp(phoneNumber: string, otp: string): Promise<boolean> {
  const message = `您的 SIMENG 驗證碼是：${otp}。此碼 5 分鐘內有效。`;
  
  // 存儲 OTP 代碼供後續驗證
  const normalizedNumber = normalizeTaiwanNumber(phoneNumber);
  mockOtpCodes.set(normalizedNumber, { code: otp, timestamp: new Date() });

  return sendMockSms(phoneNumber, message, "otp");
}

/**
 * 模擬發送訂單通知
 * 
 * @param phoneNumber 收件人電話號碼
 * @param orderNumber 訂單號
 * @param status 訂單狀態
 * @returns 成功返回 true
 */
export async function sendMockOrderNotification(
  phoneNumber: string,
  orderNumber: string,
  status: string
): Promise<boolean> {
  let message = "";
  
  switch (status) {
    case "pending":
      message = `您的訂單 ${orderNumber} 已收到，正在準備中。感謝您的購買！`;
      break;
    case "shipped":
      message = `您的訂單 ${orderNumber} 已出貨。請查看詳情以取得追蹤資訊。`;
      break;
    case "delivered":
      message = `您的訂單 ${orderNumber} 已送達。感謝您的購買！`;
      break;
    case "cancelled":
      message = `您的訂單 ${orderNumber} 已取消。如有問題，請聯絡客服。`;
      break;
    default:
      message = `訂單 ${orderNumber} 狀態更新：${status}`;
  }

  return sendMockSms(phoneNumber, message, "order");
}

/**
 * 模擬發送促銷通知
 * 
 * @param phoneNumber 收件人電話號碼
 * @param message 促銷內容
 * @returns 成功返回 true
 */
export async function sendMockPromoNotification(phoneNumber: string, message: string): Promise<boolean> {
  return sendMockSms(phoneNumber, message, "promo");
}

/**
 * 取得模擬簡訊日誌（開發用）
 */
export function getMockSmsLog() {
  return mockSmsLog;
}

/**
 * 取得最後發送的簡訊
 */
export function getLastMockSms() {
  return mockSmsLog[mockSmsLog.length - 1] || null;
}

/**
 * 取得特定號碼的所有簡訊
 */
export function getMockSmsByPhone(phoneNumber: string) {
  const normalizedNumber = normalizeTaiwanNumber(phoneNumber);
  return mockSmsLog.filter((sms) => sms.phoneNumber === normalizedNumber);
}

/**
 * 清空模擬簡訊日誌
 */
export function clearMockSmsLog() {
  mockSmsLog.length = 0;
  mockOtpCodes.clear();
  console.log("[Mock SMS] Log cleared");
}

/**
 * 取得模擬 OTP 代碼（用於測試）
 */
export function getMockOtpCode(phoneNumber: string): string | null {
  const normalizedNumber = normalizeTaiwanNumber(phoneNumber);
  const record = mockOtpCodes.get(normalizedNumber);
  
  if (!record) return null;
  
  // 檢查是否過期（5 分鐘）
  const expiryTime = 5 * 60 * 1000;
  if (Date.now() - record.timestamp.getTime() > expiryTime) {
    mockOtpCodes.delete(normalizedNumber);
    return null;
  }
  
  return record.code;
}

/**
 * 取得模擬簡訊統計
 */
export function getMockSmsStats() {
  const stats = {
    total: mockSmsLog.length,
    byType: {
      otp: mockSmsLog.filter((s) => s.type === "otp").length,
      order: mockSmsLog.filter((s) => s.type === "order").length,
      promo: mockSmsLog.filter((s) => s.type === "promo").length,
    },
    lastSent: mockSmsLog[mockSmsLog.length - 1] || null,
  };
  return stats;
}
