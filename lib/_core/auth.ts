import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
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

export async function getSessionToken(): Promise<string | null> {
  try {
    // Use AsyncStorage for all platforms (consistent with login flow)
    const token = await AsyncStorage.getItem(SESSION_KEY);
    if (token) {
      console.log("[Auth] Session token retrieved from AsyncStorage:", token.substring(0, 20) + "...");
      return token;
    }

    // Fallback: try SecureStore on native platforms
    if (Platform.OS !== "web") {
      const secureToken = await SecureStore.getItemAsync(SESSION_KEY);
      if (secureToken) {
        console.log("[Auth] Session token retrieved from SecureStore:", secureToken.substring(0, 20) + "...");
        return secureToken;
      }
    }

    console.log("[Auth] No session token found");
    return null;
  } catch (error) {
    console.error("[Auth] Failed to get session token:", error);
    return null;
  }
}

export async function setSessionToken(token: string): Promise<void> {
  try {
    console.log("[Auth] Setting session token...", token.substring(0, 20) + "...");
    // Store in AsyncStorage (consistent with login flow)
    await AsyncStorage.setItem(SESSION_KEY, token);

    // Also store in SecureStore on native for backup
    if (Platform.OS !== "web") {
      await SecureStore.setItemAsync(SESSION_KEY, token);
    }
    console.log("[Auth] Session token stored successfully");
  } catch (error) {
    console.error("[Auth] Failed to set session token:", error);
    throw error;
  }
}

export async function removeSessionToken(): Promise<void> {
  try {
    console.log("[Auth] Removing session token...");
    await AsyncStorage.removeItem(SESSION_KEY);

    if (Platform.OS !== "web") {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
    console.log("[Auth] Session token removed successfully");
  } catch (error) {
    console.error("[Auth] Failed to remove session token:", error);
  }
}

export async function getUserInfo(): Promise<User | null> {
  try {
    console.log("[Auth] Getting user info...");

    let info: string | null = null;
    if (Platform.OS === "web") {
      info = window.localStorage.getItem(USER_INFO_KEY);
    } else {
      info = await SecureStore.getItemAsync(USER_INFO_KEY);
    }

    // Also check AsyncStorage (used by useAuthSession)
    if (!info) {
      info = await AsyncStorage.getItem("auth_user");
    }

    if (!info) {
      console.log("[Auth] No user info found");
      return null;
    }
    const user = JSON.parse(info);
    console.log("[Auth] User info retrieved:", user);
    return user;
  } catch (error) {
    console.error("[Auth] Failed to get user info:", error);
    return null;
  }
}

export async function setUserInfo(user: User): Promise<void> {
  try {
    console.log("[Auth] Setting user info...", user);

    if (Platform.OS === "web") {
      window.localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
      console.log("[Auth] User info stored in localStorage successfully");
      return;
    }

    await SecureStore.setItemAsync(USER_INFO_KEY, JSON.stringify(user));
    console.log("[Auth] User info stored in SecureStore successfully");
  } catch (error) {
    console.error("[Auth] Failed to set user info:", error);
  }
}

export async function clearUserInfo(): Promise<void> {
  try {
    if (Platform.OS === "web") {
      window.localStorage.removeItem(USER_INFO_KEY);
      return;
    }

    await SecureStore.deleteItemAsync(USER_INFO_KEY);
  } catch (error) {
    console.error("[Auth] Failed to clear user info:", error);
  }
}
