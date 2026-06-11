import { useCallback, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

      // Check AsyncStorage for cached user using the correct keys
      console.log("[useAuth] Checking AsyncStorage for cached user...");
      const token = await AsyncStorage.getItem(SESSION_KEY);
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
