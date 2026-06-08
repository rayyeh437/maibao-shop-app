import { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { startOAuthLogin } from "@/constants/oauth";

export default function LoginScreen() {
  const router = useRouter();
  const colors = useColors();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    // 使用 OAuth 登入
    setLoading(true);
    try {
      await startOAuthLogin();
    } catch (error) {
      Alert.alert("登入失敗", "無法啟動登入流程，請稍後重試");
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    // 使用 OAuth 註冊
    setLoading(true);
    try {
      // 導向 OAuth 註冊頁面
      const redirectUri = require("@/constants/oauth").getRedirectUri();
      const state = require("@/constants/oauth").encodeState(redirectUri);
      const { OAUTH_PORTAL_URL, APP_ID } = require("@/constants/oauth");

      const url = new URL(`${OAUTH_PORTAL_URL}/app-auth`);
      url.searchParams.set("appId", APP_ID);
      url.searchParams.set("redirectUri", redirectUri);
      url.searchParams.set("state", state);
      url.searchParams.set("type", "signUp");

      const { Linking } = require("react-native");
      await Linking.openURL(url.toString());
    } catch (error) {
      Alert.alert("註冊失敗", "無法啟動註冊流程，請稍後重試");
      console.error("Sign up error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground flex-1 ml-4">
          會員登入
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8 justify-center gap-6">
          {/* Logo */}
          <View className="items-center mb-4">
            <MaterialIcons name="account-circle" size={80} color={colors.primary} />
          </View>

          {/* Title */}
          <View className="items-center gap-2 mb-4">
            <Text className="text-2xl font-bold text-foreground">
              歡迎回到 SIMENG
            </Text>
            <Text className="text-sm text-muted">
              登入您的帳戶以繼續購物
            </Text>
          </View>

          {/* Email Input */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">
              電子郵件或手機號碼
            </Text>
            <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
              <MaterialIcons name="email" size={20} color={colors.muted} />
              <TextInput
                style={{ flex: 1, marginLeft: 8 }}
                placeholder="請輸入電子郵件或手機號碼"
                placeholderTextColor={colors.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Password Input */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">
              密碼
            </Text>
            <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
              <MaterialIcons name="lock" size={20} color={colors.muted} />
              <TextInput
                style={{ flex: 1, marginLeft: 8 }}
                placeholder="請輸入密碼"
                placeholderTextColor={colors.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialIcons
                  name={showPassword ? "visibility" : "visibility-off"}
                  size={20}
                  color={colors.muted}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot Password Link */}
          <TouchableOpacity className="items-end">
            <Text className="text-sm text-primary font-semibold">
              忘記密碼？
            </Text>
          </TouchableOpacity>

          {/* Login Button */}
          <TouchableOpacity
            onPress={handleLogin}
            className="bg-primary rounded-lg py-4 items-center mt-4 flex-row justify-center gap-2"
            disabled={loading}
            style={{ opacity: loading ? 0.6 : 1 }}
          >
            {loading && <ActivityIndicator color="white" />}
            <Text className="text-white font-bold text-lg">使用 Manus 登入</Text>
          </TouchableOpacity>

          {/* Divider */}
          <View className="flex-row items-center gap-4 my-4">
            <View className="flex-1 h-px bg-border" />
            <Text className="text-sm text-muted">或</Text>
            <View className="flex-1 h-px bg-border" />
          </View>

          {/* Note: OAuth handles multiple login methods */}
          <View className="bg-blue-50 rounded-lg p-4 items-center">
            <Text className="text-sm text-blue-700 text-center">
              點擊「使用 Manus 登入」以使用 Google、Facebook 或其他社群帳戶登入
            </Text>
          </View>

          {/* Sign Up Link */}
          <View className="flex-row items-center justify-center gap-2 mt-6">
            <Text className="text-sm text-muted">還沒有帳戶？</Text>
            <TouchableOpacity onPress={handleSignUp} disabled={loading}>
              <Text className="text-sm text-primary font-bold">
                立即註冊
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
