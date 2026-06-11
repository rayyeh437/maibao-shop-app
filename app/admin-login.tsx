import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { getApiBaseUrl } from "@/constants/oauth";

export default function AdminLogin() {
  const colors = useColors();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // If user is already logged in and is admin, go directly to admin panel
  useEffect(() => {
    if (isAuthenticated && user?.role === "admin") {
      AsyncStorage.setItem("adminToken", "authenticated");
      AsyncStorage.setItem("adminUsername", user.email);
      router.replace("/admin");
    }
  }, [isAuthenticated, user]);

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMessage("請輸入電子郵件和密碼");
      return;
    }

    setErrorMessage("");
    setLoading(true);
    try {
      const apiUrl = getApiBaseUrl();
      const response = await fetch(apiUrl + "/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "登入失敗");
      }

      // Check if user has admin role
      if (data.user?.role !== "admin") {
        setErrorMessage("此帳號沒有管理員權限，無法進入後台");
        return;
      }

      // Save admin authentication
      await AsyncStorage.setItem("adminToken", "authenticated");
      await AsyncStorage.setItem("adminUsername", data.user.email);

      router.replace("/admin");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "登入失敗";
      if (msg.includes("Failed to fetch") || msg.includes("Network")) {
        setErrorMessage("無法連接伺服器，請檢查網路連線後重試");
      } else if (msg.includes("Invalid email or password")) {
        setErrorMessage("電子郵件或密碼不正確");
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScreenContainer className="p-6">
        <View style={{ flex: 1, justifyContent: "center" }}>
          {/* Header with back button */}
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              padding: 8,
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.foreground} />
          </TouchableOpacity>

          {/* Logo 和標題 */}
          <View style={{ alignItems: "center", marginBottom: 40 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                backgroundColor: colors.primary + "15",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <MaterialIcons name="admin-panel-settings" size={36} color={colors.primary} />
            </View>
            <Text
              style={{
                fontSize: 24,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 8,
              }}
            >
              商家後台登入
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.muted,
                textAlign: "center",
              }}
            >
              請使用管理員帳號登入
            </Text>
          </View>

          {/* Error Message */}
          {errorMessage ? (
            <View
              style={{
                backgroundColor: colors.error + "15",
                borderRadius: 8,
                padding: 12,
                marginBottom: 16,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <MaterialIcons name="error-outline" size={20} color={colors.error} />
              <Text style={{ color: colors.error, fontSize: 14, flex: 1 }}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {/* 登入表單 */}
          <View style={{ gap: 16 }}>
            {/* 電子郵件輸入框 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                電子郵件
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: colors.foreground,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                placeholder="輸入管理員電子郵件"
                placeholderTextColor={colors.muted}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setErrorMessage("");
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
            </View>

            {/* 密碼輸入框 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                密碼
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  fontSize: 14,
                  color: colors.foreground,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
                placeholder="輸入密碼"
                placeholderTextColor={colors.muted}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setErrorMessage("");
                }}
                secureTextEntry
                editable={!loading}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
            </View>

            {/* 登入按鈕 */}
            <TouchableOpacity
              style={{
                backgroundColor: colors.primary,
                borderRadius: 8,
                paddingVertical: 14,
                alignItems: "center",
                marginTop: 8,
                opacity: loading ? 0.6 : 1,
              }}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text
                style={{
                  color: "#ffffff",
                  fontSize: 16,
                  fontWeight: "600",
                }}
              >
                {loading ? "驗證中..." : "登入後台"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 安全提示 */}
          <View
            style={{
              marginTop: 32,
              backgroundColor: colors.surface,
              borderRadius: 8,
              padding: 12,
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 8,
            }}
          >
            <MaterialIcons name="security" size={18} color={colors.muted} style={{ marginTop: 2 }} />
            <Text
              style={{
                fontSize: 12,
                color: colors.muted,
                lineHeight: 18,
                flex: 1,
              }}
            >
              僅限具有管理員權限的帳號可登入後台。如需開通管理員權限，請聯繫系統管理員。
            </Text>
          </View>
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
