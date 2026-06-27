/**
 * 安全儲存服務層
 * 提供統一的 API 用於儲存敏感資料
 * - iOS: 使用 Keychain
 * - Android: 使用 EncryptedSharedPreferences
 * - Web: 使用 SessionStorage（開發用）
 */

import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/**
 * 儲存敏感資料（Token、密碼、金鑰等）
 * @param key - 儲存鍵名
 * @param value - 要儲存的值
 * @returns 是否儲存成功
 */
export async function saveSecure(key: string, value: string): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      // Web 環境：使用 SessionStorage（開發用）
      sessionStorage.setItem(`secure_${key}`, value);
      console.log(`[SecureStorage] Saved to SessionStorage: ${key}`);
      return true;
    }

    // iOS & Android：使用 expo-secure-store
    // - iOS: 自動使用 Keychain
    // - Android: 自動使用 EncryptedSharedPreferences（API 23+）或 Keystore
    await SecureStore.setItemAsync(key, value);
    console.log(`[SecureStorage] Saved securely: ${key}`);
    return true;
  } catch (error) {
    console.error(`[SecureStorage] Failed to save ${key}:`, error);
    return false;
  }
}

/**
 * 讀取敏感資料
 * @param key - 儲存鍵名
 * @returns 儲存的值，如果不存在或讀取失敗則返回 null
 */
export async function getSecure(key: string): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      // Web 環境：從 SessionStorage 讀取
      const value = sessionStorage.getItem(`secure_${key}`);
      if (value) {
        console.log(`[SecureStorage] Retrieved from SessionStorage: ${key}`);
      }
      return value;
    }

    // iOS & Android：從安全儲存讀取
    const value = await SecureStore.getItemAsync(key);
    if (value) {
      console.log(`[SecureStorage] Retrieved securely: ${key}`);
    }
    return value || null;
  } catch (error) {
    console.error(`[SecureStorage] Failed to retrieve ${key}:`, error);
    return null;
  }
}

/**
 * 刪除敏感資料
 * @param key - 儲存鍵名
 * @returns 是否刪除成功
 */
export async function removeSecure(key: string): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      // Web 環境：從 SessionStorage 刪除
      sessionStorage.removeItem(`secure_${key}`);
      console.log(`[SecureStorage] Removed from SessionStorage: ${key}`);
      return true;
    }

    // iOS & Android：從安全儲存刪除
    await SecureStore.deleteItemAsync(key);
    console.log(`[SecureStorage] Removed securely: ${key}`);
    return true;
  } catch (error) {
    console.error(`[SecureStorage] Failed to remove ${key}:`, error);
    return false;
  }
}

/**
 * 檢查是否存在敏感資料
 * @param key - 儲存鍵名
 * @returns 是否存在
 */
export async function hasSecure(key: string): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      return sessionStorage.getItem(`secure_${key}`) !== null;
    }

    const value = await SecureStore.getItemAsync(key);
    return value !== null;
  } catch (error) {
    console.error(`[SecureStorage] Failed to check ${key}:`, error);
    return false;
  }
}

/**
 * 清除所有敏感資料（謹慎使用）
 * @returns 是否清除成功
 */
export async function clearAllSecure(): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      // Web 環境：清除所有 secure_ 開頭的 SessionStorage 項目
      const keys = Object.keys(sessionStorage);
      keys.forEach((key) => {
        if (key.startsWith("secure_")) {
          sessionStorage.removeItem(key);
        }
      });
      console.log("[SecureStorage] Cleared all from SessionStorage");
      return true;
    }

    // iOS & Android：無法直接清除所有項目，需要逐個刪除
    // 這裡只記錄日誌，實際應用應該維護一個鍵列表
    console.log("[SecureStorage] Clear all operation not fully implemented for native");
    return false;
  } catch (error) {
    console.error("[SecureStorage] Failed to clear all:", error);
    return false;
  }
}

/**
 * 常用的儲存鍵常數
 */
export const SECURE_KEYS = {
  // 認證相關
  AUTH_TOKEN: "auth_token",
  REFRESH_TOKEN: "refresh_token",
  USER_ID: "user_id",
  SESSION_ID: "session_id",

  // 用戶資料
  USER_PASSWORD: "user_password", // 僅用於本地驗證，不應儲存真實密碼
  BIOMETRIC_ENABLED: "biometric_enabled",

  // 支付相關
  PAYMENT_TOKEN: "payment_token",
  PAYMENT_KEY: "payment_key",

  // 其他敏感資料
  ENCRYPTION_KEY: "encryption_key",
  API_KEY: "api_key",
} as const;

/**
 * 安全儲存管理器
 * 提供便利的方法來管理常用的敏感資料
 */
export class SecureStorageManager {
  /**
   * 儲存認證 Token
   */
  static async saveAuthToken(token: string): Promise<boolean> {
    return saveSecure(SECURE_KEYS.AUTH_TOKEN, token);
  }

  /**
   * 讀取認證 Token
   */
  static async getAuthToken(): Promise<string | null> {
    return getSecure(SECURE_KEYS.AUTH_TOKEN);
  }

  /**
   * 清除認證 Token
   */
  static async clearAuthToken(): Promise<boolean> {
    return removeSecure(SECURE_KEYS.AUTH_TOKEN);
  }

  /**
   * 儲存刷新 Token
   */
  static async saveRefreshToken(token: string): Promise<boolean> {
    return saveSecure(SECURE_KEYS.REFRESH_TOKEN, token);
  }

  /**
   * 讀取刷新 Token
   */
  static async getRefreshToken(): Promise<string | null> {
    return getSecure(SECURE_KEYS.REFRESH_TOKEN);
  }

  /**
   * 清除刷新 Token
   */
  static async clearRefreshToken(): Promise<boolean> {
    return removeSecure(SECURE_KEYS.REFRESH_TOKEN);
  }

  /**
   * 儲存用戶 ID
   */
  static async saveUserId(userId: string): Promise<boolean> {
    return saveSecure(SECURE_KEYS.USER_ID, userId);
  }

  /**
   * 讀取用戶 ID
   */
  static async getUserId(): Promise<string | null> {
    return getSecure(SECURE_KEYS.USER_ID);
  }

  /**
   * 清除用戶 ID
   */
  static async clearUserId(): Promise<boolean> {
    return removeSecure(SECURE_KEYS.USER_ID);
  }

  /**
   * 登出 - 清除所有認證資料
   */
  static async logout(): Promise<boolean> {
    const results = await Promise.all([
      this.clearAuthToken(),
      this.clearRefreshToken(),
      this.clearUserId(),
    ]);
    return results.every((r) => r === true);
  }

  /**
   * 儲存支付 Token
   */
  static async savePaymentToken(token: string): Promise<boolean> {
    return saveSecure(SECURE_KEYS.PAYMENT_TOKEN, token);
  }

  /**
   * 讀取支付 Token
   */
  static async getPaymentToken(): Promise<string | null> {
    return getSecure(SECURE_KEYS.PAYMENT_TOKEN);
  }

  /**
   * 清除支付 Token
   */
  static async clearPaymentToken(): Promise<boolean> {
    return removeSecure(SECURE_KEYS.PAYMENT_TOKEN);
  }
}
