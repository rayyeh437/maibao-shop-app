import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getRedirectResult } from "@/lib/_core/firebase";
import { auth } from "@/lib/_core/firebase";
import * as Auth from "@/lib/_core/auth";

export default function FirebaseCallback() {
  const router = useRouter();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleFirebaseCallback = async () => {
      try {
        console.log("🔵 Firebase OAuth 回調處理開始...");
        
        // Check if Firebase auth is available
        if (!auth) {
          console.warn("Firebase auth not initialized, redirecting to login");
          router.replace("/login");
          return;
        }
        // 獲取 Firebase 重定向結果
        const result = await getRedirectResult(auth);
        
        if (result) {
          const user = result.user;
          console.log("✅ Firebase OAuth 成功:", {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
          });

          // 將 Firebase 用戶信息存儲到本地
          const userInfo: Auth.User = {
            id: 0,
            openId: user.uid,
            name: user.displayName || user.email || "User",
            email: user.email || "",
            loginMethod: "firebase",
            lastSignedIn: new Date(),
          };

          await Auth.setUserInfo(userInfo);
          console.log("✅ 用戶信息已保存");

          setStatus("success");
          
          // 延遲 1 秒後重定向到首頁
          setTimeout(() => {
            router.replace("/(tabs)");
          }, 1000);
        } else {
          console.log("ℹ️ 沒有 Firebase OAuth 重定向結果");
          // 如果沒有重定向結果，直接返回登入頁面
          router.replace("/login");
        }
      } catch (error: any) {
        console.error("❌ Firebase OAuth 回調失敗:", error);
        setStatus("error");
        setErrorMessage(error.message || "Firebase OAuth 失敗");
        
        // 5 秒後返回登入頁面
        setTimeout(() => {
          router.replace("/login");
        }, 5000);
      }
    };

    handleFirebaseCallback();
  }, [router]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        {status === "processing" && (
          <>
            <ActivityIndicator size="large" color="#8B5CF6" />
            <Text style={{ marginTop: 16, fontSize: 16, color: "#666" }}>
              正在處理登入...
            </Text>
          </>
        )}
        {status === "success" && (
          <>
            <Text style={{ fontSize: 18, fontWeight: "bold", color: "#10B981" }}>
              ✅ 登入成功！
            </Text>
            <Text style={{ marginTop: 8, fontSize: 14, color: "#666" }}>
              正在重定向...
            </Text>
          </>
        )}
        {status === "error" && (
          <>
            <Text style={{ fontSize: 18, fontWeight: "bold", color: "#EF4444" }}>
              ❌ 登入失敗
            </Text>
            <Text style={{ marginTop: 8, fontSize: 14, color: "#666", textAlign: "center" }}>
              {errorMessage}
            </Text>
            <Text style={{ marginTop: 16, fontSize: 12, color: "#999" }}>
              5 秒後返回登入頁面...
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
