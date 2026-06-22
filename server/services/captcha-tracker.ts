/**
 * 驗證碼追蹤服務
 * 
 * 追蹤每個 IP 的 OTP 請求次數，決定是否需要驗證碼
 * 支援：
 * - IP 層級的請求計數
 * - 動態驗證碼觸發閾值
 * - 驗證碼驗證狀態追蹤
 * - 自動過期清理
 */

interface IpCaptchaTracker {
  requestCount: number;
  captchaRequired: boolean;
  lastCaptchaId?: string;
  captchaVerified: boolean;
  firstRequestTime: number;
  lastRequestTime: number;
}

interface CaptchaTrackerConfig {
  ipThreshold: number; // IP 超過此次數時需要驗證碼
  trackingWindow: number; // 追蹤時間窗口（毫秒）
  resetAfterVerification: boolean; // 驗證後是否重設計數
}

// 記憶體暫存追蹤記錄
const trackerStore = new Map<string, IpCaptchaTracker>();

const DEFAULT_CONFIG: CaptchaTrackerConfig = {
  ipThreshold: 3, // 3 次請求後需要驗證碼
  trackingWindow: 60 * 60 * 1000, // 1 小時
  resetAfterVerification: true, // 驗證後重設計數
};

let config = { ...DEFAULT_CONFIG };

/**
 * 設定追蹤配置
 */
export function setCaptchaTrackerConfig(newConfig: Partial<CaptchaTrackerConfig>): void {
  config = { ...config, ...newConfig };
}

/**
 * 取得追蹤配置
 */
export function getCaptchaTrackerConfig(): CaptchaTrackerConfig {
  return { ...config };
}

/**
 * 清理過期的追蹤記錄
 */
function cleanExpiredTrackers(): void {
  const now = Date.now();
  for (const [key, record] of trackerStore.entries()) {
    if (now - record.firstRequestTime > config.trackingWindow) {
      trackerStore.delete(key);
    }
  }
}

/**
 * 記錄 IP 的 OTP 請求
 * 
 * @returns { captchaRequired: boolean, requestCount: number, remaining: number }
 */
export function recordIpRequest(ip: string): {
  captchaRequired: boolean;
  requestCount: number;
  remaining: number;
} {
  cleanExpiredTrackers();

  const now = Date.now();
  let tracker = trackerStore.get(ip);

  if (!tracker) {
    // 新的 IP，建立追蹤記錄
    tracker = {
      requestCount: 1,
      captchaRequired: false,
      captchaVerified: false,
      firstRequestTime: now,
      lastRequestTime: now,
    };
    trackerStore.set(ip, tracker);

    console.log(`[CAPTCHA Tracker] New IP tracked: ${ip}, requests: 1`);

    return {
      captchaRequired: false,
      requestCount: 1,
      remaining: config.ipThreshold - 1,
    };
  }

  // 檢查是否超過時間窗口
  if (now - tracker.firstRequestTime > config.trackingWindow) {
    // 時間窗口已過期，重設記錄
    tracker.requestCount = 1;
    tracker.captchaRequired = false;
    tracker.captchaVerified = false;
    tracker.firstRequestTime = now;
    tracker.lastRequestTime = now;

    console.log(`[CAPTCHA Tracker] Tracking window expired for IP ${ip}, reset`);

    return {
      captchaRequired: false,
      requestCount: 1,
      remaining: config.ipThreshold - 1,
    };
  }

  // 增加請求計數
  tracker.requestCount += 1;
  tracker.lastRequestTime = now;

  // 檢查是否需要驗證碼
  if (tracker.requestCount > config.ipThreshold && !tracker.captchaVerified) {
    tracker.captchaRequired = true;
    console.log(`[CAPTCHA Tracker] CAPTCHA required for IP ${ip}, requests: ${tracker.requestCount}`);
  }

  const remaining = Math.max(0, config.ipThreshold - tracker.requestCount);

  return {
    captchaRequired: tracker.captchaRequired,
    requestCount: tracker.requestCount,
    remaining,
  };
}

/**
 * 設定 IP 的驗證碼 ID
 */
export function setCaptchaIdForIp(ip: string, captchaId: string): void {
  const tracker = trackerStore.get(ip);
  if (tracker) {
    tracker.lastCaptchaId = captchaId;
  }
}

/**
 * 標記 IP 的驗證碼為已驗證
 */
export function markCaptchaAsVerified(ip: string): void {
  const tracker = trackerStore.get(ip);
  if (tracker) {
    tracker.captchaVerified = true;
    tracker.captchaRequired = false;

    if (config.resetAfterVerification) {
      tracker.requestCount = 0;
      tracker.firstRequestTime = Date.now();
    }

    console.log(`[CAPTCHA Tracker] CAPTCHA verified for IP ${ip}`);
  }
}

/**
 * 檢查 IP 是否需要驗證碼
 */
export function isCaptchaRequiredForIp(ip: string): boolean {
  cleanExpiredTrackers();

  const tracker = trackerStore.get(ip);
  if (!tracker) return false;

  // 檢查時間窗口
  if (Date.now() - tracker.firstRequestTime > config.trackingWindow) {
    trackerStore.delete(ip);
    return false;
  }

  return tracker.captchaRequired && !tracker.captchaVerified;
}

/**
 * 取得 IP 的追蹤資訊
 */
export function getIpTrackerInfo(ip: string): IpCaptchaTracker | null {
  cleanExpiredTrackers();

  const tracker = trackerStore.get(ip);
  if (!tracker) return null;

  // 檢查時間窗口
  if (Date.now() - tracker.firstRequestTime > config.trackingWindow) {
    trackerStore.delete(ip);
    return null;
  }

  return { ...tracker };
}

/**
 * 清除特定 IP 的追蹤記錄（管理用途）
 */
export function clearIpTracker(ip: string): void {
  trackerStore.delete(ip);
}

/**
 * 清除所有追蹤記錄（測試用途）
 */
export function clearAllTrackers(): void {
  trackerStore.clear();
}

/**
 * 取得追蹤統計資訊
 */
export function getTrackerStats(): {
  totalTrackedIps: number;
  ipsRequiringCaptcha: number;
  ipsWithVerifiedCaptcha: number;
} {
  cleanExpiredTrackers();

  let captchaRequiredCount = 0;
  let verifiedCount = 0;

  for (const tracker of trackerStore.values()) {
    if (tracker.captchaRequired) {
      captchaRequiredCount++;
    }
    if (tracker.captchaVerified) {
      verifiedCount++;
    }
  }

  return {
    totalTrackedIps: trackerStore.size,
    ipsRequiringCaptcha: captchaRequiredCount,
    ipsWithVerifiedCaptcha: verifiedCount,
  };
}
