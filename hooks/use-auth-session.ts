import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSION_KEY = "auth_session_token";
const USER_KEY = "auth_user";

export interface AuthUser {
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

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export function useAuthSession() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Load session from storage on mount
  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    try {
      console.log("[useAuthSession] Loading session from AsyncStorage...");
      const token = await AsyncStorage.getItem(SESSION_KEY);
      const userJson = await AsyncStorage.getItem(USER_KEY);

      console.log("[useAuthSession] Token:", token ? "exists" : "not found");
      console.log("[useAuthSession] User:", userJson ? "exists" : "not found");

      if (token && userJson) {
        try {
          const user = JSON.parse(userJson);
          setSession({ token, user });
          console.log("[useAuthSession] Session loaded successfully:", user.email);
        } catch (e) {
          console.error("[useAuthSession] Failed to parse user JSON:", e);
          setSession(null);
        }
      } else {
        setSession(null);
        console.log("[useAuthSession] No session found");
      }
    } catch (error) {
      console.error("[useAuthSession] Failed to load session:", error);
      setSession(null);
    } finally {
      setLoading(false);
      console.log("[useAuthSession] Loading complete");
    }
  };

  const saveSession = async (token: string, user: AuthUser, rememberMe: boolean = true) => {
    try {
      console.log("[useAuthSession] Saving session:", user.email, "rememberMe:", rememberMe);
      // Always save token for current session (needed for API calls)
      await AsyncStorage.setItem(SESSION_KEY, token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
      // Store remember preference
      await AsyncStorage.setItem("auth_remember_me", rememberMe ? "true" : "false");
      setSession({ token, user });
      console.log("[useAuthSession] Session saved successfully");
    } catch (error) {
      console.error("[useAuthSession] Failed to save session:", error);
      throw error;
    }
  };

  const clearSession = async () => {
    try {
      console.log("[useAuthSession] Clearing session");
      await AsyncStorage.removeItem(SESSION_KEY);
      await AsyncStorage.removeItem(USER_KEY);
      setSession(null);
      console.log("[useAuthSession] Session cleared");
    } catch (error) {
      console.error("[useAuthSession] Failed to clear session:", error);
      throw error;
    }
  };

  const getAuthHeader = () => {
    if (!session?.token) return {};
    return {
      Authorization: `Bearer ${session.token}`,
    };
  };

  return {
    session,
    loading,
    saveSession,
    clearSession,
    getAuthHeader,
    isAuthenticated: session !== null,
  };
}
