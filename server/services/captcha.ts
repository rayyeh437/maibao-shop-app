/**
 * 圖形驗證碼服務
 * 
 * 提供圖形驗證碼的生成、驗證和管理功能
 * 支援：
 * - 隨機數字驗證碼生成
 * - 驗證碼圖片生成（SVG 格式）
 * - 驗證碼驗證和過期管理
 * - IP 層級的驗證碼追蹤
 */

import * as crypto from "crypto";

interface CaptchaRecord {
  code: string;
  createdAt: number;
  attempts: number;
  verified: boolean;
}

// 記憶體暫存驗證碼記錄（生產環境應使用 Redis）
const captchaStore = new Map<string, CaptchaRecord>();

// 配置
interface CaptchaConfig {
  codeLength: number; // 驗證碼長度
  expiryTime: number; // 驗證碼過期時間（毫秒）
  maxAttempts: number; // 最大驗證嘗試次數
  ipThreshold: number; // IP 請求超過此次數時需要驗證碼
}

const DEFAULT_CONFIG: CaptchaConfig = {
  codeLength: 4, // 4 位數字驗證碼
  expiryTime: 5 * 60 * 1000, // 5 分鐘
  maxAttempts: 5, // 最多 5 次嘗試
  ipThreshold: 3, // IP 超過 3 次請求時需要驗證碼
};

let config = { ...DEFAULT_CONFIG };

/**
 * 設定驗證碼配置
 */
export function setCaptchaConfig(newConfig: Partial<CaptchaConfig>): void {
  config = { ...config, ...newConfig };
}

/**
 * 取得驗證碼配置
 */
export function getCaptchaConfig(): CaptchaConfig {
  return { ...config };
}

/**
 * 生成隨機驗證碼
 */
function generateCode(length: number = config.codeLength): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += Math.floor(Math.random() * 10);
  }
  return code;
}

/**
 * 生成驗證碼 ID（基於 IP 和時間戳）
 */
function generateCaptchaId(ip: string): string {
  return `captcha_${ip}_${Date.now()}`;
}

/**
 * 清理過期的驗證碼
 */
function cleanExpiredCaptchas(): void {
  const now = Date.now();
  for (const [key, record] of captchaStore.entries()) {
    if (now - record.createdAt > config.expiryTime) {
      captchaStore.delete(key);
    }
  }
}

/**
 * 為指定 IP 生成新的驗證碼
 * 
 * @returns { captchaId: string, code: string }
 */
export function generateCaptcha(ip: string): { captchaId: string; code: string } {
  cleanExpiredCaptchas();

  const code = generateCode();
  const captchaId = generateCaptchaId(ip);

  captchaStore.set(captchaId, {
    code,
    createdAt: Date.now(),
    attempts: 0,
    verified: false,
  });

  console.log(`[CAPTCHA] Generated for IP ${ip}: ${code}`);

  return {
    captchaId,
    code, // 開發環境返回驗證碼，生產環境應移除
  };
}

/**
 * 驗證驗證碼
 * 
 * @returns { verified: boolean, message?: string, remaining?: number }
 */
export function verifyCaptcha(
  captchaId: string,
  userCode: string,
): { verified: boolean; message?: string; remaining?: number } {
  cleanExpiredCaptchas();

  const record = captchaStore.get(captchaId);

  if (!record) {
    return {
      verified: false,
      message: "驗證碼已過期或不存在，請重新申請",
    };
  }

  // 檢查是否已過期
  if (Date.now() - record.createdAt > config.expiryTime) {
    captchaStore.delete(captchaId);
    return {
      verified: false,
      message: "驗證碼已過期，請重新申請",
    };
  }

  // 檢查是否已驗證
  if (record.verified) {
    return {
      verified: true,
      message: "驗證碼已驗證",
    };
  }

  // 檢查嘗試次數
  if (record.attempts >= config.maxAttempts) {
    captchaStore.delete(captchaId);
    return {
      verified: false,
      message: `驗證失敗次數過多，請稍後重試`,
    };
  }

  // 驗證碼比對（不區分大小寫）
  if (userCode.trim().toLowerCase() === record.code.toLowerCase()) {
    record.verified = true;
    console.log(`[CAPTCHA] Verified successfully for captchaId: ${captchaId}`);
    return {
      verified: true,
      message: "驗證成功",
    };
  }

  // 驗證失敗，增加嘗試計數
  record.attempts += 1;
  const remaining = config.maxAttempts - record.attempts;

  if (remaining <= 0) {
    captchaStore.delete(captchaId);
    return {
      verified: false,
      message: "驗證失敗次數過多，請稍後重試",
      remaining: 0,
    };
  }

  return {
    verified: false,
    message: `驗證碼錯誤，還有 ${remaining} 次嘗試機會`,
    remaining,
  };
}

/**
 * 檢查驗證碼是否已驗證
 */
export function isCaptchaVerified(captchaId: string): boolean {
  const record = captchaStore.get(captchaId);
  if (!record) return false;

  // 檢查是否過期
  if (Date.now() - record.createdAt > config.expiryTime) {
    captchaStore.delete(captchaId);
    return false;
  }

  return record.verified;
}

/**
 * 生成驗證碼圖片（SVG 格式）
 * 
 * 返回 SVG 字符串，可直接用於 HTML img 標籤
 */
export function generateCaptchaImage(code: string): string {
  // 添加視覺干擾線和噪點
  const width = 200;
  const height = 80;
  const fontSize = 40;

  // 生成隨機干擾線
  let lines = "";
  for (let i = 0; i < 3; i++) {
    const x1 = Math.random() * width;
    const y1 = Math.random() * height;
    const x2 = Math.random() * width;
    const y2 = Math.random() * height;
    const color = `rgb(${Math.random() * 200}, ${Math.random() * 200}, ${Math.random() * 200})`;
    lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1" opacity="0.5"/>`;
  }

  // 生成隨機噪點
  let dots = "";
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const color = `rgb(${Math.random() * 200}, ${Math.random() * 200}, ${Math.random() * 200})`;
    dots += `<circle cx="${x}" cy="${y}" r="1" fill="${color}" opacity="0.6"/>`;
  }

  // 生成驗證碼文字（扭曲效果）
  let text = "";
  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const x = 30 + i * 45;
    const y = 55;
    const rotation = (Math.random() - 0.5) * 20; // ±10 度旋轉
    const skew = (Math.random() - 0.5) * 5;

    text += `<text x="${x}" y="${y}" font-size="${fontSize}" font-weight="bold" fill="rgb(${Math.floor(Math.random() * 100 + 50)}, ${Math.floor(Math.random() * 100 + 50)}, ${Math.floor(Math.random() * 100 + 50)})" transform="rotate(${rotation} ${x} ${y}) skewY(${skew})" font-family="Arial, sans-serif">${char}</text>`;
  }

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${width}" height="${height}" fill="rgb(240, 240, 240)"/>
      ${lines}
      ${dots}
      ${text}
    </svg>
  `;

  return svg;
}

/**
 * 生成驗證碼圖片的 Data URL
 */
export function generateCaptchaDataUrl(code: string): string {
  const svg = generateCaptchaImage(code);
  const encoded = Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${encoded}`;
}

/**
 * 清除特定 IP 的驗證碼（管理用途）
 */
export function clearCaptchaForIp(ip: string): void {
  for (const [key] of captchaStore.entries()) {
    if (key.includes(`captcha_${ip}`)) {
      captchaStore.delete(key);
    }
  }
}

/**
 * 清除所有驗證碼（測試用途）
 */
export function clearAllCaptchas(): void {
  captchaStore.clear();
}

/**
 * 取得驗證碼統計資訊
 */
export function getCaptchaStats(): {
  totalCaptchas: number;
  verifiedCaptchas: number;
  pendingCaptchas: number;
} {
  cleanExpiredCaptchas();

  let verifiedCount = 0;
  let pendingCount = 0;

  for (const record of captchaStore.values()) {
    if (record.verified) {
      verifiedCount++;
    } else {
      pendingCount++;
    }
  }

  return {
    totalCaptchas: captchaStore.size,
    verifiedCaptchas: verifiedCount,
    pendingCaptchas: pendingCount,
  };
}
