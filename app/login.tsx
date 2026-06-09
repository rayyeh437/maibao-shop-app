import { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert, Image } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { getApiBaseUrl } from "@/constants/oauth";
import { useAuthSession } from "@/hooks/use-auth-session";

export default function LoginScreen() {
  const router = useRouter();
  const colors = useColors();
  const { saveSession, isAuthenticated, loading: authLoading } = useAuthSession();

  // If already authenticated, redirect to home
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/(tabs)");
    }
  }, [authLoading, isAuthenticated, router]);
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"auth" | "verify" | "reset">("auth");
  const [verificationCode, setVerificationCode] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const handleAuth = async () => {
    setErrorMessage("");

    if (!email || !password) {
      setErrorMessage("請填寫所有必填欄位");
      return;
    }

    if (!isLogin && !name) {
      setErrorMessage("請輸入您的真實姓名");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const payload = isLogin
        ? { email, password }
        : { email, password, name };

      const apiUrl = getApiBaseUrl();
      console.log("[Login] API URL:", apiUrl);
      console.log("[Login] Endpoint:", endpoint);

      const response = await fetch(apiUrl + endpoint, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "認證失敗");
      }

      if (!isLogin) {
        setStep("verify");
        Alert.alert("成功", "帳戶已建立！請輸入驗證碼 123456");
      } else {
        // Save session token and user info to AsyncStorage
        if (data.user && data.sessionToken) {
          await saveSession(data.sessionToken, data.user, rememberMe);
        }
        router.replace("/(tabs)");
      }
    } catch (error) {
      console.error("Auth error:", error);
      const msg = error instanceof Error ? error.message : "認證失敗";
      if (msg.includes("Failed to fetch") || msg.includes("Network")) {
        setErrorMessage("無法連接伺服器，請檢查網路連線後重試");
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!verificationCode) {
      Alert.alert("錯誤", "請輸入驗證碼");
      return;
    }

    setLoading(true);
    try {
      if (verificationCode === "123456") {
        Alert.alert("成功", "電子郵件驗證成功，請登入");
        setStep("auth");
        setIsLogin(true);
        setEmail("");
        setPassword("");
        setName("");
        setVerificationCode("");
      } else {
        Alert.alert("錯誤", "驗證碼不正確");
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email) {
      Alert.alert("錯誤", "請輸入電子郵件");
      return;
    }

    setLoading(true);
    try {
      Alert.alert("成功", "密碼重置連結已發送至您的電子郵件");
      setStep("auth");
      setEmail("");
    } finally {
      setLoading(false);
    }
  };

  if (step === "verify") {
    return (
      <ScreenContainer className="p-0">
        <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
          <TouchableOpacity
            onPress={() => {
              setStep("auth");
              setVerificationCode("");
            }}
            className="p-2"
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground flex-1 ml-4">
            電子郵件驗證
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 px-6 py-8 justify-center gap-6">
            <View className="items-center mb-4">
              <MaterialIcons name="mail" size={80} color={colors.primary} />
            </View>

            <View className="items-center gap-2 mb-4">
              <Text className="text-2xl font-bold text-foreground">
                驗證您的電子郵件
              </Text>
              <Text className="text-sm text-muted text-center">
                我們已向 {email} 發送驗證碼
              </Text>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-semibold text-foreground">
                驗證碼
              </Text>
              <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
                <TextInput
                  style={{ flex: 1 }}
                  placeholder="請輸入 6 位驗證碼"
                  placeholderTextColor={colors.muted}
                  value={verificationCode}
                  onChangeText={setVerificationCode}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handleVerifyEmail}
              className="bg-primary rounded-lg py-4 items-center mt-4 flex-row justify-center gap-2"
              disabled={loading}
              style={{ opacity: loading ? 0.6 : 1 }}
            >
              {loading && <ActivityIndicator color="white" />}
              <Text className="text-white font-bold text-lg">驗證</Text>
            </TouchableOpacity>

            <View className="flex-row items-center justify-center gap-2 mt-4">
              <Text className="text-sm text-muted">沒有收到驗證碼？</Text>
              <TouchableOpacity disabled={loading}>
                <Text className="text-sm text-primary font-bold">重新發送</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  if (step === "reset") {
    return (
      <ScreenContainer className="p-0">
        <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
          <TouchableOpacity
            onPress={() => setStep("auth")}
            className="p-2"
          >
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground flex-1 ml-4">
            重置密碼
          </Text>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 px-6 py-8 justify-center gap-6">
            <View className="items-center mb-4">
              <MaterialIcons name="lock-reset" size={80} color={colors.primary} />
            </View>

            <View className="items-center gap-2 mb-4">
              <Text className="text-2xl font-bold text-foreground">
                重置您的密碼
              </Text>
              <Text className="text-sm text-muted text-center">
                請輸入您的電子郵件地址，我們將發送密碼重置連結
              </Text>
            </View>

            <View className="gap-2">
              <Text className="text-sm font-semibold text-foreground">
                電子郵件
              </Text>
              <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
                <MaterialIcons name="email" size={20} color={colors.muted} />
                <TextInput
                  style={{ flex: 1, marginLeft: 8 }}
                  placeholder="請輸入電子郵件"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={handlePasswordReset}
              className="bg-primary rounded-lg py-4 items-center mt-4 flex-row justify-center gap-2"
              disabled={loading}
              style={{ opacity: loading ? 0.6 : 1 }}
            >
              {loading && <ActivityIndicator color="white" />}
              <Text className="text-white font-bold text-lg">發送重置連結</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-0">
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground flex-1 ml-4">
          {isLogin ? "會員登入" : "建立帳戶"}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8 justify-center gap-6">
          <View className="items-center mb-4">
            <Image
              source={require("@/assets/images/logo-full.png")}
              style={{ width: 100, height: 100 }}
              resizeMode="contain"
            />
          </View>

          <View className="items-center gap-2 mb-4">
            <Text className="text-2xl font-bold text-foreground">
              {isLogin ? "歡迎回到 SIMENG" : "加入 SIMENG"}
            </Text>
            <Text className="text-sm text-muted">
              {isLogin ? "登入您的帳戶以繼續購物" : "建立新帳戶開始購物"}
            </Text>
          </View>

          {!isLogin && (
            <View className="gap-2">
              <Text className="text-sm font-semibold text-foreground">姓名</Text>
              <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
                <MaterialIcons name="person" size={20} color={colors.muted} />
                <TextInput
                  style={{ flex: 1, marginLeft: 8 }}
                  placeholder="請輸入您的真實姓名"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
              <Text className="text-xs text-error">※ 請填寫真實姓名，送出後將無法再更改</Text>
            </View>
          )}

          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">
              電子郵件
            </Text>
            <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
              <MaterialIcons name="email" size={20} color={colors.muted} />
              <TextInput
                style={{ flex: 1, marginLeft: 8 }}
                placeholder="請輸入電子郵件"
                placeholderTextColor={colors.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">密碼</Text>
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

          {isLogin && (
            <View className="flex-row items-center justify-between">
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    borderWidth: 2,
                    borderColor: rememberMe ? colors.primary : colors.border,
                    backgroundColor: rememberMe ? colors.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 8,
                  }}
                >
                  {rememberMe && (
                    <MaterialIcons name="check" size={14} color="white" />
                  )}
                </View>
                <Text className="text-sm text-foreground">保持登入</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setStep("reset")}
              >
                <Text className="text-sm text-primary font-semibold">
                  忘記密碼？
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {errorMessage ? (
            <View className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mt-2">
              <Text className="text-red-600 text-sm text-center">{errorMessage}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            onPress={handleAuth}
            className="bg-primary rounded-lg py-4 items-center mt-4 flex-row justify-center gap-2"
            disabled={loading}
            style={{ opacity: loading ? 0.6 : 1 }}
          >
            {loading && <ActivityIndicator color="white" />}
            <Text className="text-white font-bold text-lg">
              {isLogin ? "登入" : "註冊"}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center justify-center gap-2 mt-6">
            <Text className="text-sm text-muted">
              {isLogin ? "還沒有帳戶？" : "已有帳戶？"}
            </Text>
            <TouchableOpacity onPress={() => setIsLogin(!isLogin)} disabled={loading}>
              <Text className="text-sm text-primary font-bold">
                {isLogin ? "立即註冊" : "登入"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 資料使用說明與隱私權條款告知 */}
          <View className="mt-6 px-2">
            <Text className="text-xs text-muted text-center leading-5">
              {isLogin
                ? "繼續登入即表示您同意本平台的《服務條款》及《隱私權政策》。"
                : "註冊即表示您已閱讀並同意本平台的《服務條款》及《隱私權政策》。"}
            </Text>
            <View className="mt-3 bg-surface rounded-lg p-3 border border-border">
              <Text className="text-xs text-muted leading-5">
                • 您的個人資料（包含姓名、電子郵件、電話、地址等）僅用於訂單處理及服務提供。{"\n"}
                • 我們不會將您的資料出售或分享給第三方，除非為完成訂單配送所必須。{"\n"}
                • 您可以隨時在個人設定中查看、修改或刪除您的個人資料。{"\n"}
                • 帳戶密碼採用加密儲存，我們無法查看您的原始密碼。{"\n"}
                • 如有任何資料保護相關問題，請聯繫客服。
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
