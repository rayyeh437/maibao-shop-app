import axios from "axios";

const SANCHU_API_URL = process.env.SANCHU_API_URL;
const SANCHU_USERNAME = process.env.SANCHU_USERNAME;
const SANCHU_PASSWORD = process.env.SANCHU_PASSWORD;

/**
 * 檢查是否為台灣門號
 * 台灣門號格式：09xxxxxxxx 或 +886 9xxxxxxxx
 */
function isTaiwanNumber(phoneNumber: string): boolean {
  // 移除所有非數字字符
  const cleaned = phoneNumber.replace(/\D/g, "");
  
  // 台灣門號：09 開頭，共 10 位數字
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
 * 透過山竹簡訊 API 發送 OTP
 */
export async function sendSmsViaSanchu(phoneNumber: string, otp: string): Promise<boolean> {
  try {
    if (!SANCHU_API_URL || !SANCHU_USERNAME || !SANCHU_PASSWORD) {
      console.warn("Sanchu SMS not configured");
      return false;
    }

    // 檢查是否為台灣門號
    if (!isTaiwanNumber(phoneNumber)) {
      console.warn("Not a Taiwan number, skipping Sanchu SMS");
      return false;
    }

    const normalizedNumber = normalizeTaiwanNumber(phoneNumber);
    const message = `您的 SIMENG 驗證碼是：${otp}。此碼 5 分鐘內有效。`;

    // 構建山竹 API 請求
    const params = new URLSearchParams();
    params.append("username", SANCHU_USERNAME);
    params.append("password", SANCHU_PASSWORD);
    params.append("dstaddr", normalizedNumber);
    params.append("smbody", message);

    const response = await axios.post(
      `${SANCHU_API_URL}?CharsetURL=UTF-8`,
      params.toString(),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 10000,
      }
    );

    console.log("Sanchu SMS response:", response.data);
    
    // 山竹 API 成功回應通常包含 msgid 或類似的成功標記
    return response.status === 200 && response.data;
  } catch (error) {
    console.error("Failed to send SMS via Sanchu:", error);
    return false;
  }
}

/**
 * 驗證 OTP
 */
export async function verifySmsOtp(
  phoneNumber: string,
  otp: string,
  storedOtp: string,
  expiryTime: number
): Promise<{ success: boolean; message: string }> {
  const now = Date.now();

  if (now > expiryTime) {
    return { success: false, message: "驗證碼已過期" };
  }

  if (otp !== storedOtp) {
    return { success: false, message: "驗證碼不正確" };
  }

  return { success: true, message: "驗證成功" };
}
