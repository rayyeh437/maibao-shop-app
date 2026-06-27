/**
 * Token 自動刷新機制
 * 在 Token 即將過期時自動刷新，確保用戶會話持續有效
 */

import { getSessionToken, setSessionToken } from "@/lib/_core/auth";
// TODO: 實作 Token 刷新 API
// import { refreshSessionToken } from "@/lib/_core/auth";
import { saveSecure, getSecure } from "@/lib/secure-storage";

/**
 * Token 刷新配置
 */
export interface TokenRefreshConfig {
  // Token 過期前多少秒時刷新（預設 5 分鐘）
  refreshThresholdSeconds: number;
  // 刷新檢查間隔（秒）
  checkIntervalSeconds: number;
  // 最大重試次數
  maxRetries: number;
  // 重試延遲（毫秒）
  retryDelayMs: number;
}

/**
 * 預設 Token 刷新配置
 */
export const DEFAULT_TOKEN_REFRESH_CONFIG: TokenRefreshConfig = {
  refreshThresholdSeconds: 300, // 5 分鐘
  checkIntervalSeconds: 60, // 每分鐘檢查一次
  maxRetries: 3,
  retryDelayMs: 1000,
};

/**
 * Token 刷新狀態
 */
interface TokenRefreshState {
  isRefreshing: boolean;
  lastRefreshTime: number;
  nextRefreshTime: number;
  retryCount: number;
}

/**
 * 全局 Token 刷新狀態
 */
let tokenRefreshState: TokenRefreshState = {
  isRefreshing: false,
  lastRefreshTime: 0,
  nextRefreshTime: 0,
  retryCount: 0,
};

/**
 * Token 刷新計時器 ID
 */
let tokenRefreshTimerId: ReturnType<typeof setInterval> | null = null;

/**
 * 解析 JWT Token 以取得過期時間
 */
export function parseJwtExpiry(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      console.error("[TokenRefresh] Invalid JWT format");
      return null;
    }

    // 解碼 payload
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64").toString("utf-8")
    );

    // 取得 exp (過期時間，Unix 時間戳)
    if (payload.exp) {
      return payload.exp * 1000; // 轉換為毫秒
    }

    console.warn("[TokenRefresh] No expiry information in token");
    return null;
  } catch (error) {
    console.error("[TokenRefresh] Error parsing JWT:", error);
    return null;
  }
}

/**
 * 計算 Token 是否需要刷新
 */
export function shouldRefreshToken(
  expiryTime: number,
  config: TokenRefreshConfig = DEFAULT_TOKEN_REFRESH_CONFIG
): boolean {
  const now = Date.now();
  const thresholdMs = config.refreshThresholdSeconds * 1000;

  // 如果 Token 已過期
  if (now > expiryTime) {
    console.warn("[TokenRefresh] Token has expired");
    return true;
  }

  // 如果 Token 即將過期（在閾值內）
  if (expiryTime - now < thresholdMs) {
    console.log("[TokenRefresh] Token will expire soon, refreshing...");
    return true;
  }

  return false;
}

/**
 * 刷新 Token（帶重試機制）
 */
export async function refreshTokenWithRetry(
  config: TokenRefreshConfig = DEFAULT_TOKEN_REFRESH_CONFIG
): Promise<boolean> {
  try {
    // 防止並發刷新
    if (tokenRefreshState.isRefreshing) {
      console.log("[TokenRefresh] Token refresh already in progress");
      return false;
    }

    tokenRefreshState.isRefreshing = true;
    tokenRefreshState.retryCount = 0;

    while (tokenRefreshState.retryCount < config.maxRetries) {
      try {
        console.log(
          `[TokenRefresh] Attempting to refresh token (attempt ${tokenRefreshState.retryCount + 1}/${config.maxRetries})`
        );

        // TODO: 實作後端 Token 刷新 API
        // const newToken = await refreshSessionToken();
        const newToken = null;

        if (newToken) {
          console.log("[TokenRefresh] Token refreshed successfully");
          tokenRefreshState.lastRefreshTime = Date.now();
          tokenRefreshState.retryCount = 0;
          tokenRefreshState.isRefreshing = false;

          // 儲存刷新時間
          await saveSecure("token_refresh_time", Date.now().toString());

          return true;
        }

        throw new Error("Failed to get new token");
      } catch (error) {
        tokenRefreshState.retryCount++;

        if (tokenRefreshState.retryCount < config.maxRetries) {
          console.warn(
            `[TokenRefresh] Refresh attempt failed, retrying in ${config.retryDelayMs}ms:`,
            error
          );
          await new Promise((resolve) => setTimeout(resolve, config.retryDelayMs));
        } else {
          console.error("[TokenRefresh] Token refresh failed after max retries:", error);
          tokenRefreshState.isRefreshing = false;
          return false;
        }
      }
    }

    tokenRefreshState.isRefreshing = false;
    return false;
  } catch (error) {
    console.error("[TokenRefresh] Unexpected error during token refresh:", error);
    tokenRefreshState.isRefreshing = false;
    return false;
  }
}

/**
 * 啟動 Token 自動刷新監視
 */
export async function startTokenRefreshMonitor(
  config: TokenRefreshConfig = DEFAULT_TOKEN_REFRESH_CONFIG
): Promise<void> {
  try {
    console.log("[TokenRefresh] Starting token refresh monitor");

    // 停止現有的監視（如果有）
    if (tokenRefreshTimerId) {
      stopTokenRefreshMonitor();
    }

    // 立即檢查一次
    await checkAndRefreshToken(config);

    // 設定定期檢查
    tokenRefreshTimerId = setInterval(
      () => checkAndRefreshToken(config),
      config.checkIntervalSeconds * 1000
    );

    console.log(
      `[TokenRefresh] Token refresh monitor started (check interval: ${config.checkIntervalSeconds}s)`
    );
  } catch (error) {
    console.error("[TokenRefresh] Error starting token refresh monitor:", error);
  }
}

/**
 * 停止 Token 自動刷新監視
 */
export function stopTokenRefreshMonitor(): void {
  try {
    if (tokenRefreshTimerId) {
      clearInterval(tokenRefreshTimerId);
      tokenRefreshTimerId = null;
      console.log("[TokenRefresh] Token refresh monitor stopped");
    }
  } catch (error) {
    console.error("[TokenRefresh] Error stopping token refresh monitor:", error);
  }
}

/**
 * 檢查並刷新 Token
 */
async function checkAndRefreshToken(
  config: TokenRefreshConfig = DEFAULT_TOKEN_REFRESH_CONFIG
): Promise<void> {
  try {
    const token = await getSessionToken();

    if (!token) {
      console.log("[TokenRefresh] No session token found");
      return;
    }

    // 解析 Token 過期時間
    const expiryTime = parseJwtExpiry(token);

    if (!expiryTime) {
      console.warn("[TokenRefresh] Could not determine token expiry time");
      return;
    }

    // 檢查是否需要刷新
    if (shouldRefreshToken(expiryTime, config)) {
      const success = await refreshTokenWithRetry(config);

      if (!success) {
        console.error("[TokenRefresh] Failed to refresh token, user may need to re-login");
        // TODO: 觸發重新登入流程
      }
    }
  } catch (error) {
    console.error("[TokenRefresh] Error during token refresh check:", error);
  }
}

/**
 * 取得 Token 刷新狀態
 */
export function getTokenRefreshState(): Readonly<TokenRefreshState> {
  return { ...tokenRefreshState };
}

/**
 * 重設 Token 刷新狀態
 */
export function resetTokenRefreshState(): void {
  tokenRefreshState = {
    isRefreshing: false,
    lastRefreshTime: 0,
    nextRefreshTime: 0,
    retryCount: 0,
  };
  console.log("[TokenRefresh] Token refresh state reset");
}

/**
 * 取得 Token 刷新摘要
 */
export async function getTokenRefreshSummary(): Promise<string> {
  try {
    const token = await getSessionToken();
    const expiryTime = token ? parseJwtExpiry(token) : null;
    const now = Date.now();
    const timeUntilExpiry = expiryTime ? Math.round((expiryTime - now) / 1000) : null;

    return `
Token 自動刷新配置:
- 監視狀態: ${tokenRefreshTimerId ? "啟用" : "禁用"}
- 正在刷新: ${tokenRefreshState.isRefreshing ? "是" : "否"}
- 上次刷新時間: ${tokenRefreshState.lastRefreshTime > 0 ? new Date(tokenRefreshState.lastRefreshTime).toLocaleString() : "未刷新"}
- 重試次數: ${tokenRefreshState.retryCount}
- Token 過期時間: ${expiryTime ? new Date(expiryTime).toLocaleString() : "未知"}
- 距離過期時間: ${timeUntilExpiry ? `${timeUntilExpiry}秒` : "未知"}
    `.trim();
  } catch (error) {
    console.error("[TokenRefresh] Error getting summary:", error);
    return "無法取得 Token 刷新配置資訊";
  }
}
