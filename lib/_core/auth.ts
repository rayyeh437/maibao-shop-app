import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SecureStorageManager, SECURE_KEYS } from "@/lib/secure-storage";
import { USER_INFO_KEY } from "@/constants/oauth";

// Use the same key as useAuthSession and useAuth hooks
const SESSION_KEY = "auth_session_token";

export type User = {
  id: number;
  openId: string;
  name: string | null;
  email: string | null;
  loginMethod: string | null;
  lastSignedIn: Date;
};

/**
 * 取得會話 Token
 * 優先從安全儲存讀取，備用從 AsyncStorage 讀取
 */
export async function getSessionToken(): Promise<string | null> {
  try {
    // 優先從安全儲存讀取（iOS Keychain / Android EncryptedSharedPreferences）
    console.log("[Auth] Checking secure storage for session token...");
    let token = await SecureStorageManager.getAuthToken();

    if (token) {
      console.log("[Auth] Session token retrieved from secure storage");
      return token;
    }

    // 備用：從 AsyncStorage 讀取（舊版本相容性）
    console.log("[Auth] Token not in secure storage, checking AsyncStorage...");
    token = await AsyncStorage.getItem(SESSION_KEY);

    if (token) {
      console.log("[Auth] Session token retrieved from AsyncStorage, migrating to secure storage...");
      // 遷移到安全儲存
      await SecureStorageManager.saveAuthToken(token);
      await AsyncStorage.removeItem(SESSION_KEY);
      return token;
    }

    console.log("[Auth] No session token found");
    return null;
  } catch (error) {
    console.error("[Auth] Failed to get session token:", error);
    return null;
  }
}

/**
 * 設定會話 Token
 * 儲存到安全儲存（iOS Keychain / Android EncryptedSharedPreferences）
 */
export async function setSessionToken(token: string): Promise<void> {
  try {
    console.log("[Auth] Setting session token to secure storage...");
    // 儲存到安全儲存
    const saved = await SecureStorageManager.saveAuthToken(token);

    if (!saved) {
      throw new Error("Failed to save token to secure storage");
    }

    // 清除 AsyncStorage 中的舊 Token
    await AsyncStorage.removeItem(SESSION_KEY);

    console.log("[Auth] Session token stored successfully in secure storage");
  } catch (error) {
    console.error("[Auth] Failed to set session token:", error);
    throw error;
  }
}

/**
 * 移除會話 Token
 */
export async function removeSessionToken(): Promise<void> {
  try {
    console.log("[Auth] Removing session token...");
    await SecureStorageManager.clearAuthToken();
    await AsyncStorage.removeItem(SESSION_KEY);
    console.log("[Auth] Session token removed successfully");
  } catch (error) {
    console.error("[Auth] Failed to remove session token:", error);
  }
}

/**
 * 取得用戶資訊
 * 用戶資訊不包含敏感資料，可儲存在 AsyncStorage
 */
export async function getUserInfo(): Promise<User | null> {
  try {
    console.log("[Auth] Getting user info...");

    // 從 AsyncStorage 讀取用戶資訊（用戶資訊不包含敏感資料）
    let info = await AsyncStorage.getItem("auth_user");

    if (!info) {
      console.log("[Auth] No user info found");
      return null;
    }

    const user = JSON.parse(info);
    console.log("[Auth] User info retrieved");
    return user;
  } catch (error) {
    console.error("[Auth] Failed to get user info:", error);
    return null;
  }
}

/**
 * 設定用戶資訊
 * 用戶資訊不包含敏感資料，儲存在 AsyncStorage
 */
export async function setUserInfo(user: User): Promise<void> {
  try {
    console.log("[Auth] Setting user info...");

    // 儲存用戶資訊到 AsyncStorage（用戶資訊不包含敏感資料）
    await AsyncStorage.setItem("auth_user", JSON.stringify(user));

    // 儲存用戶 ID 到安全儲存
    await SecureStorageManager.saveUserId(user.id.toString());

    console.log("[Auth] User info stored successfully");
  } catch (error) {
    console.error("[Auth] Failed to set user info:", error);
  }
}

/**
 * 清除用戶資訊
 */
export async function clearUserInfo(): Promise<void> {
  try {
    console.log("[Auth] Clearing user info...");
    await AsyncStorage.removeItem("auth_user");
    await SecureStorageManager.clearUserId();
    console.log("[Auth] User info cleared successfully");
  } catch (error) {
    console.error("[Auth] Failed to clear user info:", error);
  }
}

/**
 * 完整登出 - 清除所有認證資料
 */
export async function logout(): Promise<void> {
  try {
    console.log("[Auth] Performing complete logout...");
    await SecureStorageManager.logout();
    await AsyncStorage.removeItem(SESSION_KEY);
    await AsyncStorage.removeItem("auth_user");
    console.log("[Auth] Complete logout successful");
  } catch (error) {
    console.error("[Auth] Failed to logout:", error);
  }
}
