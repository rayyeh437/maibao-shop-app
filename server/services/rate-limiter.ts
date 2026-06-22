/**
 * 簡訊發送頻率限制服務
 * 
 * 基於 IP 地址和手機號碼的雙層限制機制：
 * 1. IP 層級限制：防止同一 IP 短時間內發送過多簡訊
 * 2. 手機號碼層級限制：防止同一手機號碼被頻繁驗證
 * 
 * 配置：
 * - IP 限制：每小時最多 10 次請求
 * - 手機號碼限制：每小時最多 5 次請求
 * - 全局限制：每分鐘最多 100 次請求
 */

interface RateLimitRecord {
  count: number;
  firstRequestTime: number;
  lastRequestTime: number;
}

interface RateLimitConfig {
  ipLimit: number; // 每小時每個 IP 的最大請求數
  ipWindow: number; // IP 限制時間窗口（毫秒）
  mobileLimit: number; // 每小時每個手機號碼的最大請求數
  mobileWindow: number; // 手機號碼限制時間窗口（毫秒）
  globalLimit: number; // 每分鐘全局最大請求數
  globalWindow: number; // 全局限制時間窗口（毫秒）
}

// 記憶體暫存限制記錄（生產環境應使用 Redis）
const ipLimitStore = new Map<string, RateLimitRecord>();
const mobileLimitStore = new Map<string, RateLimitRecord>();
const globalLimitStore = new Map<string, RateLimitRecord>();

// 預設配置
const DEFAULT_CONFIG: RateLimitConfig = {
  ipLimit: 10, // 每小時每個 IP 最多 10 次
  ipWindow: 60 * 60 * 1000, // 1 小時
  mobileLimit: 5, // 每小時每個手機號碼最多 5 次
  mobileWindow: 60 * 60 * 1000, // 1 小時
  globalLimit: 100, // 每分鐘最多 100 次
  globalWindow: 60 * 1000, // 1 分鐘
};

let config = { ...DEFAULT_CONFIG };

/**
 * 設定頻率限制配置
 */
export function setRateLimitConfig(newConfig: Partial<RateLimitConfig>): void {
  config = { ...config, ...newConfig };
}

/**
 * 取得目前的頻率限制配置
 */
export function getRateLimitConfig(): RateLimitConfig {
  return { ...config };
}

/**
 * 清理過期的限制記錄
 */
function cleanExpiredRecords(): void {
  const now = Date.now();

  // 清理 IP 限制記錄
  for (const [key, record] of ipLimitStore.entries()) {
    if (now - record.firstRequestTime > config.ipWindow) {
      ipLimitStore.delete(key);
    }
  }

  // 清理手機號碼限制記錄
  for (const [key, record] of mobileLimitStore.entries()) {
    if (now - record.firstRequestTime > config.mobileWindow) {
      mobileLimitStore.delete(key);
    }
  }

  // 清理全局限制記錄
  for (const [key, record] of globalLimitStore.entries()) {
    if (now - record.firstRequestTime > config.globalWindow) {
      globalLimitStore.delete(key);
    }
  }
}

/**
 * 檢查並記錄 IP 層級的請求
 * 
 * @returns { allowed: boolean, remaining: number, resetTime: number }
 */
export function checkIpRateLimit(ip: string): { allowed: boolean; remaining: number; resetTime: number } {
  cleanExpiredRecords();

  const now = Date.now();
  const record = ipLimitStore.get(ip);

  if (!record) {
    // 新的 IP，建立記錄
    ipLimitStore.set(ip, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.ipLimit - 1,
      resetTime: now + config.ipWindow,
    };
  }

  // 檢查是否超過時間窗口
  if (now - record.firstRequestTime > config.ipWindow) {
    // 時間窗口已過期，重設記錄
    ipLimitStore.set(ip, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.ipLimit - 1,
      resetTime: now + config.ipWindow,
    };
  }

  // 檢查是否超過限制
  if (record.count >= config.ipLimit) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.firstRequestTime + config.ipWindow,
    };
  }

  // 增加計數
  record.count += 1;
  record.lastRequestTime = now;

  return {
    allowed: true,
    remaining: config.ipLimit - record.count,
    resetTime: record.firstRequestTime + config.ipWindow,
  };
}

/**
 * 檢查並記錄手機號碼層級的請求
 * 
 * @returns { allowed: boolean, remaining: number, resetTime: number }
 */
export function checkMobileRateLimit(mobile: string): { allowed: boolean; remaining: number; resetTime: number } {
  cleanExpiredRecords();

  const now = Date.now();
  const record = mobileLimitStore.get(mobile);

  if (!record) {
    // 新的手機號碼，建立記錄
    mobileLimitStore.set(mobile, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.mobileLimit - 1,
      resetTime: now + config.mobileWindow,
    };
  }

  // 檢查是否超過時間窗口
  if (now - record.firstRequestTime > config.mobileWindow) {
    // 時間窗口已過期，重設記錄
    mobileLimitStore.set(mobile, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.mobileLimit - 1,
      resetTime: now + config.mobileWindow,
    };
  }

  // 檢查是否超過限制
  if (record.count >= config.mobileLimit) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.firstRequestTime + config.mobileWindow,
    };
  }

  // 增加計數
  record.count += 1;
  record.lastRequestTime = now;

  return {
    allowed: true,
    remaining: config.mobileLimit - record.count,
    resetTime: record.firstRequestTime + config.mobileWindow,
  };
}

/**
 * 檢查並記錄全局層級的請求
 * 
 * @returns { allowed: boolean, remaining: number, resetTime: number }
 */
export function checkGlobalRateLimit(): { allowed: boolean; remaining: number; resetTime: number } {
  cleanExpiredRecords();

  const now = Date.now();
  const globalKey = "global";
  const record = globalLimitStore.get(globalKey);

  if (!record) {
    // 建立全局記錄
    globalLimitStore.set(globalKey, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.globalLimit - 1,
      resetTime: now + config.globalWindow,
    };
  }

  // 檢查是否超過時間窗口
  if (now - record.firstRequestTime > config.globalWindow) {
    // 時間窗口已過期，重設記錄
    globalLimitStore.set(globalKey, {
      count: 1,
      firstRequestTime: now,
      lastRequestTime: now,
    });
    return {
      allowed: true,
      remaining: config.globalLimit - 1,
      resetTime: now + config.globalWindow,
    };
  }

  // 檢查是否超過限制
  if (record.count >= config.globalLimit) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.firstRequestTime + config.globalWindow,
    };
  }

  // 增加計數
  record.count += 1;
  record.lastRequestTime = now;

  return {
    allowed: true,
    remaining: config.globalLimit - record.count,
    resetTime: record.firstRequestTime + config.globalWindow,
  };
}

/**
 * 執行完整的頻率限制檢查（所有層級）
 * 
 * @returns { allowed: boolean, reason?: string, resetTime?: number }
 */
export function checkAllRateLimits(ip: string, mobile: string): {
  allowed: boolean;
  reason?: string;
  resetTime?: number;
  limits?: {
    ip: { allowed: boolean; remaining: number; resetTime: number };
    mobile: { allowed: boolean; remaining: number; resetTime: number };
    global: { allowed: boolean; remaining: number; resetTime: number };
  };
} {
  const globalCheck = checkGlobalRateLimit();
  if (!globalCheck.allowed) {
    return {
      allowed: false,
      reason: "系統繁忙，請稍後再試",
      resetTime: globalCheck.resetTime,
    };
  }

  const ipCheck = checkIpRateLimit(ip);
  if (!ipCheck.allowed) {
    return {
      allowed: false,
      reason: `您的 IP 在 1 小時內已達到請求上限，請在 ${new Date(ipCheck.resetTime).toLocaleTimeString("zh-TW")} 後重試`,
      resetTime: ipCheck.resetTime,
    };
  }

  const mobileCheck = checkMobileRateLimit(mobile);
  if (!mobileCheck.allowed) {
    return {
      allowed: false,
      reason: `此手機號碼在 1 小時內已達到驗證上限，請在 ${new Date(mobileCheck.resetTime).toLocaleTimeString("zh-TW")} 後重試`,
      resetTime: mobileCheck.resetTime,
    };
  }

  return {
    allowed: true,
    limits: {
      ip: ipCheck,
      mobile: mobileCheck,
      global: globalCheck,
    },
  };
}

/**
 * 清除特定 IP 的限制記錄（管理用途）
 */
export function clearIpRateLimit(ip: string): void {
  ipLimitStore.delete(ip);
}

/**
 * 清除特定手機號碼的限制記錄（管理用途）
 */
export function clearMobileRateLimit(mobile: string): void {
  mobileLimitStore.delete(mobile);
}

/**
 * 清除所有限制記錄（測試用途）
 */
export function clearAllRateLimits(): void {
  ipLimitStore.clear();
  mobileLimitStore.clear();
  globalLimitStore.clear();
}

/**
 * 取得目前的限制統計資訊（監控用途）
 */
export function getRateLimitStats(): {
  ipRecords: number;
  mobileRecords: number;
  globalRecords: number;
} {
  return {
    ipRecords: ipLimitStore.size,
    mobileRecords: mobileLimitStore.size,
    globalRecords: globalLimitStore.size,
  };
}
