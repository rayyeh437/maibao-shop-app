import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SecureStorageManager } from "@/lib/secure-storage";

// Use the same keys as useAuthSession
const SESSION_KEY = "auth_session_token";
const USER_KEY = "auth_user";

export interface User {
  id: number;
  email: string;
  name: string;
  memberCode?: string | null;
  nickname?: string | null;
  realName?: string | null;
  realNameLocked?: number;
  mobile?: string | null;
  role?: string;
}

type UseAuthOptions = {
  autoFetch?: boolean;
};

export function useAuth(options?: UseAuthOptions) {
  const { autoFetch = true } = options ?? {};
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchUser = useCallback(async () => {
    console.log("[useAuth] fetchUser called");
    try {
      setLoading(true);
      setError(null);

      // 優先從安全儲存讀取 Token（iOS Keychain / Android EncryptedSharedPreferences）
      console.log("[useAuth] Checking secure storage for token...");
      let token = await SecureStorageManager.getAuthToken();

      // 備用：從 AsyncStorage 讀取（舊版本相容性）
      if (!token) {
        console.log("[useAuth] Token not in secure storage, checking AsyncStorage...");
        token = await AsyncStorage.getItem(SESSION_KEY);
        // 如果在 AsyncStorage 找到，遷移到安全儲存
        if (token) {
          console.log("[useAuth] Migrating token from AsyncStorage to secure storage");
          await SecureStorageManager.saveAuthToken(token);
          await AsyncStorage.removeItem(SESSION_KEY);
        }
      }

      // 從 AsyncStorage 讀取用戶資料（用戶資料不包含敏感資訊）
      const userJson = await AsyncStorage.getItem(USER_KEY);

      console.log("[useAuth] Token:", token ? "exists" : "not found");
      console.log("[useAuth] User JSON:", userJson ? "exists" : "not found");

      if (token && userJson) {
        try {
          const parsedUser = JSON.parse(userJson);
          console.log("[useAuth] Setting cached user from AsyncStorage:", parsedUser.email);
          setUser(parsedUser);
        } catch (parseErr) {
          console.error("[useAuth] Failed to parse user JSON:", parseErr);
          setUser(null);
        }
      } else {
        console.log("[useAuth] No cached user in AsyncStorage");
        setUser(null);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error("Failed to fetch user");
      console.error("[useAuth] fetchUser error:", error);
      setError(error);
      setUser(null);
    } finally {
      setLoading(false);
      console.log("[useAuth] fetchUser completed, loading: false");
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      console.log("[useAuth] Logging out...");
      // 從安全儲存清除敏感資料
      await SecureStorageManager.logout();
      // 從 AsyncStorage 清除用戶資料
      await AsyncStorage.removeItem(SESSION_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      setUser(null);
      setError(null);
      console.log("[useAuth] Logout completed");
    } catch (err) {
      console.error("[useAuth] Logout error:", err);
      // Continue with logout even if storage clear fails
      setUser(null);
      setError(null);
    }
  }, []);

  const isAuthenticated = useMemo(() => Boolean(user), [user]);

  useEffect(() => {
    console.log("[useAuth] useEffect triggered, autoFetch:", autoFetch);
    if (autoFetch) {
      fetchUser();
    } else {
      console.log("[useAuth] autoFetch disabled, setting loading to false");
      setLoading(false);
    }
  }, [autoFetch, fetchUser]);

  useEffect(() => {
    console.log("[useAuth] State updated:", {
      hasUser: !!user,
      loading,
      isAuthenticated,
      error: error?.message,
    });
  }, [user, loading, isAuthenticated, error]);

  return {
    user,
    loading,
    error,
    isAuthenticated,
    refresh: fetchUser,
    logout,
  };
}
