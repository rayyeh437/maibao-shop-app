import { initializeApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  // @ts-ignore - getReactNativePersistence is available via react-native condition in package.json
  getReactNativePersistence,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// Firebase 配置
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// 驗證 Firebase 配置 - only warn, don't block app startup
const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId);
if (!isFirebaseConfigured) {
  console.warn("⚠️ Firebase 配置不完整 - Firebase 功能將無法使用:", {
    apiKey: !!firebaseConfig.apiKey,
    authDomain: !!firebaseConfig.authDomain,
    projectId: !!firebaseConfig.projectId,
  });
}

// 初始化 Firebase - only if configured
let app: any = null;
let auth: any = null;

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    console.log("✅ Firebase 初始化成功");
  } catch (error) {
    console.warn("❌ Firebase 初始化失敗:", error);
  }

  // 初始化 Auth
  if (app) {
    try {
      if (Platform.OS === "web") {
        auth = getAuth(app);
        console.log("✅ Firebase Auth (Web) 初始化成功");
      } else {
        auth = initializeAuth(app, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
        console.log("✅ Firebase Auth (Native) 初始化成功");
      }
    } catch (error) {
      console.warn("❌ Firebase Auth 初始化失敗:", error);
    }
  }
}

// 初始化 OAuth Providers
const googleProvider = new GoogleAuthProvider();
const facebookProvider = new FacebookAuthProvider();

// 配置 Google Provider
googleProvider.addScope("profile");
googleProvider.addScope("email");

// 配置 Facebook Provider
facebookProvider.addScope("email");
facebookProvider.addScope("public_profile");

// 導出函數
export {
  auth,
  app,
  googleProvider,
  facebookProvider,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
};
