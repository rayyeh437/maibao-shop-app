import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useLocalSearchParams } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState, useEffect } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { extractReferralCodeFromUrl, getReferralCodeFromRoute, isValidReferralCode } from "@/lib/referral-utils";

export default function AuthScreen() {
  const router = useRouter();
  const colors = useColors();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"auth" | "verify" | "reset">("auth");
  const [verificationCode, setVerificationCode] = useState("");

  // Auto-populate referral code from URL parameters
  const params = useLocalSearchParams();
  useEffect(() => {
    const refFromRoute = getReferralCodeFromRoute(params as Record<string, any>);
    if (refFromRoute && isValidReferralCode(refFromRoute)) {
      setReferralCode(refFromRoute);
    }
  }, [params]);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert("錯誤", "請填寫所有必填欄位");
      return;
    }

    if (!isLogin && !name) {
      Alert.alert("錯誤", "請輸入您的名稱");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? "loginLocal" : "registerLocal";
      const payload = isLogin
        ? { email, password }
        : { email, password, name };

      const response = await fetch("/api/trpc/auth." + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Authentication failed");
      }

      if (!isLogin) {
        setStep("verify");
        Alert.alert("成功", "驗證碼已發送至您的電子郵件");
      } else {
        Alert.alert("成功", "登入成功");
        router.push("/(tabs)");
      }
    } catch (error) {
      Alert.alert("錯誤", error instanceof Error ? error.message : "認證失敗");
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
      // 模擬驗證碼驗證
      if (verificationCode === "123456") {
        Alert.alert("成功", "電子郵件驗證成功，請完成個人資料");
        // Navigate to edit-profile with referral code
        const params = new URLSearchParams();
        if (referralCode) {
          params.append("referralCode", referralCode);
        }
        router.push(`/edit-profile?${params.toString()}`);
        setStep("auth");
        setIsLogin(true);
        setEmail("");
        setPassword("");
        setName("");
        setReferralCode("");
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
      // 模擬密碼重置
      Alert.alert("成功", "密碼重置連結已發送至您的電子郵件");
      setStep("auth");
      setEmail("");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    Alert.alert("提示", "Google 登入功能即將推出");
  };

  const handleFacebookLogin = async () => {
    Alert.alert("提示", "Facebook 登入功能即將推出");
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
            onPress={() => {
              setStep("auth");
              setEmail("");
            }}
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
                輸入您的電子郵件，我們將發送密碼重置連結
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
      {/* Header */}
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
          {/* Logo */}
          <View className="items-center mb-4">
            <MaterialIcons name="account-circle" size={80} color={colors.primary} />
          </View>

          {/* Title */}
          <View className="items-center gap-2 mb-4">
            <Text className="text-2xl font-bold text-foreground">
              {isLogin ? "歡迎回到 SIMENG" : "加入 SIMENG"}
            </Text>
            <Text className="text-sm text-muted">
              {isLogin ? "登入您的帳戶以繼續購物" : "建立新帳戶開始購物"}
            </Text>
          </View>

          {/* Name Input (Registration Only) */}
          {!isLogin && (
            <View className="gap-2">
              <Text className="text-sm font-semibold text-foreground">名稱</Text>
              <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
                <MaterialIcons name="person" size={20} color={colors.muted} />
                <TextInput
                  style={{ flex: 1, marginLeft: 8 }}
                  placeholder="請輸入您的名稱"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            </View>
          )}

          {/* Referral Code Input (Registration Only) */}
          {!isLogin && (
            <View className="gap-2">
              <Text className="text-sm font-semibold text-foreground">推薦代碼（選填）</Text>
              <View className="flex-row items-center border border-border rounded-lg px-4 py-3 bg-background">
                <MaterialIcons name="card-giftcard" size={20} color={colors.muted} />
                <TextInput
                  style={{ flex: 1, marginLeft: 8 }}
                  placeholder="輸入推薦人會員編號"
                  placeholderTextColor={colors.muted}
                  value={referralCode}
                  onChangeText={setReferralCode}
                  autoCapitalize="characters"
                />
              </View>
              <Text className="text-xs text-muted">輸入推薦人的會員編號即可獲得獎勵</Text>
            </View>
          )}

          {/* Email Input */}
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

          {/* Password Input */}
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

          {/* Forgot Password Link (Login Only) */}
          {isLogin && (
            <TouchableOpacity
              onPress={() => setStep("reset")}
              className="items-end"
            >
              <Text className="text-sm text-primary font-semibold">
                忘記密碼？
              </Text>
            </TouchableOpacity>
          )}

          {/* Auth Button */}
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

          {/* Divider */}
          <View className="flex-row items-center gap-4 my-4">
            <View className="flex-1 h-px bg-border" />
            <Text className="text-sm text-muted">或</Text>
            <View className="flex-1 h-px bg-border" />
          </View>

          {/* Social Login Buttons */}
          <View className="gap-3">
            <TouchableOpacity
              onPress={handleGoogleLogin}
              className="flex-row items-center justify-center gap-2 border border-border rounded-lg py-3"
            >
              <MaterialIcons name="language" size={20} color={colors.primary} />
              <Text className="text-sm font-semibold text-foreground">
                使用 Google 登入
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleFacebookLogin}
              className="flex-row items-center justify-center gap-2 border border-border rounded-lg py-3"
            >
              <MaterialIcons name="language" size={20} color={colors.primary} />
              <Text className="text-sm font-semibold text-foreground">
                使用 Facebook 登入
              </Text>
            </TouchableOpacity>
          </View>

          {/* Toggle Auth Mode */}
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
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
