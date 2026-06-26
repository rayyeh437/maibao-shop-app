/**
 * 三竹簡訊 API 服務
 * 用於發送 OTP 驗證碼和訂單通知
 * 
 * API 文件：http://smsb2c.mitake.com.tw/
 * 支援台灣門號發送
 * 
 * 回應格式：
 * - 成功：msgid=xxxxx 或 0
 * - 失敗：其他錯誤碼
 */

import axios from "axios";

/**
 * 取得三竹簡訊配置（動態讀取環境變數）
 */
function getMitakeConfig() {
  return {
    apiUrl: process.env.MITAKE_SMS_API_URL,
    username: process.env.MITAKE_SMS_USERNAME,
    password: process.env.MITAKE_SMS_PASSWORD,
  };
}

/**
 * 檢查是否為台灣門號
 * 台灣門號格式：09xxxxxxxx 或 +886 9xxxxxxxx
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
  
  // 如果是 +886 開頭，轉換為 09
  if (cleaned.startsWith("886")) {
    cleaned = "0" + cleaned.substring(3);
  }
  
  return cleaned;
}

/**
 * 解析三竹 API 回應
 * 成功回應：msgid=xxxxx 或 0
 * 失敗回應：其他錯誤碼
 */
function parseMitakeResponse(responseData: any): { success: boolean; message: string } {
  const responseText = String(responseData).trim();
  
  console.log(`[Mitake SMS] Raw response: "${responseText}"`);
  
  // 檢查成功標記
  if (responseText === "0" || responseText.startsWith("msgid=")) {
    return { success: true, message: "成功" };
  }
  
  // 嘗試解析錯誤碼
  if (responseText.includes("=")) {
    const [key, value] = responseText.split("=");
    return { success: false, message: `${key}: ${value}` };
  }
  
  // 其他格式視為失敗
  return { success: false, message: responseText };
}

/**
 * 透過三竹簡訊 API 發送簡訊
 * 
 * @param phoneNumber 收件人電話號碼
 * @param message 簡訊內容
 * @returns 成功返回 true，失敗返回 false
 */
export async function sendSmsMitake(phoneNumber: string, message: string): Promise<boolean> {
  try {
    const config = getMitakeConfig();
    
    if (!config.apiUrl || !config.username || !config.password) {
      console.warn("[Mitake SMS] Configuration missing:", {
        hasApiUrl: !!config.apiUrl,
        hasUsername: !!config.username,
        hasPassword: !!config.password,
      });
      return false;
    }

    // 檢查是否為台灣門號
    if (!isTaiwanNumber(phoneNumber)) {
      console.warn(`[Mitake SMS] Not a Taiwan number: ${phoneNumber}`);
      return false;
    }

    const normalizedNumber = normalizeTaiwanNumber(phoneNumber);

    // 構建三竹 API 請求參數
    const params = new URLSearchParams();
    params.append("username", config.username);
    params.append("password", config.password);
    params.append("dstaddr", normalizedNumber);
    params.append("smbody", message);
    params.append("CharsetURL", "UTF-8");

    console.log(`[Mitake SMS] Sending to ${normalizedNumber}: ${message.substring(0, 50)}...`);

    const response = await axios.post(config.apiUrl, params.toString(), {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      timeout: 10000,
    });

    const parseResult = parseMitakeResponse(response.data);
    
    if (parseResult.success) {
      console.log("[Mitake SMS] Message sent successfully");
      return true;
    } else {
      console.warn(`[Mitake SMS] API returned error: ${parseResult.message}`);
      return false;
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error(`[Mitake SMS] Failed to send SMS: ${errorMsg}`);
    
    if (axios.isAxiosError(error)) {
      console.error("[Mitake SMS] Response status:", error.response?.status);
      console.error("[Mitake SMS] Response data:", error.response?.data);
    }
    
    return false;
  }
}

/**
 * 發送 OTP 驗證碼
 * 
 * @param phoneNumber 收件人電話號碼
 * @param otp 6 位數驗證碼
 * @returns 成功返回 true，失敗返回 false
 */
export async function sendOtpMitake(phoneNumber: string, otp: string): Promise<boolean> {
  const message = `您的 SIMENG 驗證碼是：${otp}。此碼 5 分鐘內有效。`;
  return sendSmsMitake(phoneNumber, message);
}

/**
 * 發送訂單通知
 * 
 * @param phoneNumber 收件人電話號碼
 * @param orderNumber 訂單號
 * @param status 訂單狀態
 * @returns 成功返回 true，失敗返回 false
 */
export async function sendOrderNotificationMitake(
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

  return sendSmsMitake(phoneNumber, message);
}

/**
 * 發送促銷通知
 * 
 * @param phoneNumber 收件人電話號碼
 * @param message 促銷內容
 * @returns 成功返回 true，失敗返回 false
 */
export async function sendPromoNotificationMitake(phoneNumber: string, message: string): Promise<boolean> {
  return sendSmsMitake(phoneNumber, message);
}
