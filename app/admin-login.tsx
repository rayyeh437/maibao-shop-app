import { View, Text, TextInput, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

export default function AdminLogin() {
  const colors = useColors();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert("錯誤", "請輸入用戶名和密碼");
      return;
    }

    setLoading(true);
    try {
      // 簡化的認證邏輯 - 實際應用應該調用後端 API
      // 預設管理員帳號：admin / admin123
      if (username === "admin" && password === "admin123") {
        // 保存認證令牌到本地存儲
        await AsyncStorage.setItem("adminToken", "authenticated");
        await AsyncStorage.setItem("adminUsername", username);
        
        Alert.alert("成功", "登入成功");
        router.replace("/admin");
      } else {
        Alert.alert("錯誤", "用戶名或密碼不正確");
      }
    } catch (error) {
      Alert.alert("錯誤", "登入失敗，請重試");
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
          {/* Logo 和標題 */}
          <View style={{ alignItems: "center", marginBottom: 40 }}>
            <Text
              style={{
                fontSize: 28,
                fontWeight: "bold",
                color: colors.primary,
                marginBottom: 8,
              }}
            >
              SIMENG
            </Text>
            <Text
              style={{
                fontSize: 16,
                color: colors.muted,
              }}
            >
              後台管理系統
            </Text>
          </View>

          {/* 登入表單 */}
          <View style={{ gap: 16 }}>
            {/* 用戶名輸入框 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                用戶名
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
                placeholder="輸入用戶名"
                placeholderTextColor={colors.muted}
                value={username}
                onChangeText={setUsername}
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
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>

            {/* 登入按鈕 */}
            <TouchableOpacity
              style={{
                backgroundColor: colors.primary,
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
                marginTop: 8,
                opacity: loading ? 0.6 : 1,
              }}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text
                style={{
                  color: colors.background,
                  fontSize: 16,
                  fontWeight: "600",
                }}
              >
                {loading ? "登入中..." : "登入"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 提示信息 */}
          <View
            style={{
              marginTop: 32,
              backgroundColor: colors.surface,
              borderRadius: 8,
              padding: 12,
              borderLeftWidth: 4,
              borderLeftColor: colors.warning,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                color: colors.muted,
                lineHeight: 18,
              }}
            >
              <Text style={{ fontWeight: "600" }}>演示帳號：</Text>
              {"\n"}用戶名: admin{"\n"}密碼: admin123
            </Text>
          </View>
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
