/**
 * 整合生物識別認證的登入頁面
 * 支援 Face ID/Touch ID 和傳統密碼登入
 */

import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert, Image } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useState } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { getApiBaseUrl } from "@/constants/oauth";
import { useAuthSession } from "@/hooks/use-auth-session";
import {
  authenticateWithBiometric,
  isBiometricAvailable,
  isBiometricLoginEnabled,
  enableBiometricLogin,
  disableBiometricLogin,
  getAvailableBiometricTypes,
  BiometricType,
} from "@/lib/biometric-auth";
import { logAuditEvent, AuditEventType } from "@/lib/security-audit";

export default function LoginWithBiometricScreen() {
  const router = useRouter();
  const colors = useColors();
  const { saveSession, isAuthenticated, loading: authLoading } = useAuthSession();

  // 狀態管理
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"auth" | "verify" | "reset" | "biometric">("auth");
  const [verificationCode, setVerificationCode] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // 生物識別狀態
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [availableBiometricTypes, setAvailableBiometricTypes] = useState<BiometricType[]>([]);
  const [showBiometricOption, setShowBiometricOption] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // 初始化生物識別檢查
  useEffect(() => {
    const initBiometric = async () => {
      try {
        const available = await isBiometricAvailable();
        setBiometricAvailable(available);

        if (available) {
          const types = await getAvailableBiometricTypes();
          setAvailableBiometricTypes(types);
        }
      } catch (error) {
        console.error("[Login] Error checking biometric availability:", error);
      }
    };

    initBiometric();
  }, []);

  // 檢查是否已認證
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      router.replace("/(tabs)");
    }
  }, [authLoading, isAuthenticated, router]);

  /**
   * 使用生物識別登入
   */
  const handleBiometricLogin = async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      // 執行生物識別認證
      const authResult = await authenticateWithBiometric("使用生物識別登入");

      if (!authResult.success) {
        await logAuditEvent(AuditEventType.BIOMETRIC_LOGIN_FAILED, authResult.error || "生物識別認證失敗", {
          severity: "MEDIUM",
        });
        setErrorMessage(authResult.error || "生物識別認證失敗");
        return;
      }

      // 生物識別認證成功，使用儲存的認證資訊進行登入
      // TODO: 實作使用儲存的 Token 直接登入的邏輯
      // 或者顯示提示要求用戶輸入密碼進行雙因素認證

      await logAuditEvent(AuditEventType.BIOMETRIC_LOGIN, "生物識別登入成功", {
        details: { biometricType: authResult.biometricType },
        severity: "LOW",
      });

      Alert.alert("成功", "生物識別認證成功！");
      // router.replace("/(tabs)");
    } catch (error) {
      console.error("[Login] Biometric login error:", error);
      const msg = error instanceof Error ? error.message : "生物識別登入失敗";
      setErrorMessage(msg);

      await logAuditEvent(AuditEventType.BIOMETRIC_LOGIN_FAILED, msg, {
        severity: "HIGH",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * 傳統密碼登入
   */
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
      const payload = isLogin ? { email, password } : { email, password, name };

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

        await logAuditEvent(AuditEventType.LOGIN, "用戶註冊成功", {
          userId: data.user?.id,
          severity: "LOW",
        });
      } else {
        // 儲存會話 Token 和用戶資訊
        if (data.user && data.sessionToken) {
          await saveSession(data.sessionToken, data.user, rememberMe);
          setUserId(data.user.id);

          // 檢查用戶是否已啟用生物識別登入
          if (biometricAvailable) {
            const enabled = await isBiometricLoginEnabled(data.user.id);
            setBiometricEnabled(enabled);

            // 如果未啟用，提示用戶是否要啟用
            if (!enabled) {
              Alert.alert(
                "啟用生物識別登入",
                "您可以使用 Face ID/Touch ID 快速登入。要啟用嗎？",
                [
                  { text: "稍後", onPress: () => router.replace("/(tabs)") },
                  {
                    text: "啟用",
                    onPress: async () => {
                      const success = await enableBiometricLogin(data.user.id);
                      if (success) {
                        setBiometricEnabled(true);
                        Alert.alert("成功", "生物識別登入已啟用");
                      } else {
                        Alert.alert("失敗", "無法啟用生物識別登入");
                      }
                      router.replace("/(tabs)");
                    },
                  },
                ]
              );
            } else {
              router.replace("/(tabs)");
            }
          } else {
            router.replace("/(tabs)");
          }
        }

        await logAuditEvent(AuditEventType.LOGIN, "用戶登入成功", {
          userId: data.user?.id,
          severity: "LOW",
        });
      }
    } catch (error) {
      console.error("Auth error:", error);
      const msg = error instanceof Error ? error.message : "認證失敗";

      await logAuditEvent(AuditEventType.LOGIN_FAILED, msg, {
        details: { email },
        severity: "MEDIUM",
      });

      if (msg.includes("Failed to fetch") || msg.includes("Network")) {
        setErrorMessage("無法連接伺服器，請檢查網路連線後重試");
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * 驗證電子郵件
   */
  const handleVerifyEmail = async () => {
    if (!verificationCode) {
      Alert.alert("錯誤", "請輸入驗證碼");
      return;
    }

    setLoading(true);
    try {
      const apiUrl = getApiBaseUrl();
      const response = await fetch(apiUrl + "/api/auth/verify-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, verificationCode }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || "驗證失敗");
      }

      if (data.user && data.sessionToken) {
        await saveSession(data.sessionToken, data.user, rememberMe);
        router.replace("/(tabs)");
      }
    } catch (error) {
      console.error("Verify error:", error);
      const msg = error instanceof Error ? error.message : "驗證失敗";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // 取得生物識別圖標
  const getBiometricIcon = () => {
    if (availableBiometricTypes.includes(BiometricType.FACE_ID)) {
      return "face";
    } else if (availableBiometricTypes.includes(BiometricType.TOUCH_ID)) {
      return "fingerprint";
    }
    return "security";
  };

  // 取得生物識別標籤
  const getBiometricLabel = () => {
    if (availableBiometricTypes.includes(BiometricType.FACE_ID)) {
      return "Face ID 登入";
    } else if (availableBiometricTypes.includes(BiometricType.TOUCH_ID)) {
      return "Touch ID 登入";
    }
    return "生物識別登入";
  };

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="flex-1 justify-center px-6 py-8">
          {/* 標題 */}
          <View className="mb-8 items-center">
            <Text className="text-4xl font-bold text-foreground mb-2">賣貨便</Text>
            <Text className="text-base text-muted">{isLogin ? "登入您的帳戶" : "建立新帳戶"}</Text>
          </View>

          {/* 生物識別登入按鈕 */}
          {step === "auth" && isLogin && biometricAvailable && (
            <View className="mb-6">
              <TouchableOpacity
                onPress={handleBiometricLogin}
                disabled={loading}
                className="bg-primary rounded-lg py-4 flex-row items-center justify-center"
              >
                <MaterialIcons name={getBiometricIcon()} size={24} color={colors.background} />
                <Text className="text-base font-semibold text-background ml-2">{getBiometricLabel()}</Text>
              </TouchableOpacity>

              <View className="flex-row items-center my-6">
                <View className="flex-1 h-px bg-border" />
                <Text className="text-sm text-muted mx-3">或</Text>
                <View className="flex-1 h-px bg-border" />
              </View>
            </View>
          )}

          {/* 登入/註冊表單 */}
          {step === "auth" && (
            <View>
              {/* 電子郵件輸入 */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-foreground mb-2">電子郵件</Text>
                <TextInput
                  className="border border-border rounded-lg px-4 py-3 text-foreground bg-surface"
                  placeholder="請輸入電子郵件"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              {/* 姓名輸入（僅限註冊） */}
              {!isLogin && (
                <View className="mb-4">
                  <Text className="text-sm font-semibold text-foreground mb-2">姓名</Text>
                  <TextInput
                    className="border border-border rounded-lg px-4 py-3 text-foreground bg-surface"
                    placeholder="請輸入您的姓名"
                    placeholderTextColor={colors.muted}
                    value={name}
                    onChangeText={setName}
                    editable={!loading}
                  />
                </View>
              )}

              {/* 密碼輸入 */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-foreground mb-2">密碼</Text>
                <View className="flex-row items-center border border-border rounded-lg bg-surface">
                  <TextInput
                    className="flex-1 px-4 py-3 text-foreground"
                    placeholder="請輸入密碼"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
                    editable={!loading}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="px-4">
                    <MaterialIcons name={showPassword ? "visibility" : "visibility-off"} size={20} color={colors.muted} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* 記住我 / 忘記密碼 */}
              {isLogin && (
                <View className="flex-row justify-between items-center mb-6">
                  <TouchableOpacity className="flex-row items-center" onPress={() => setRememberMe(!rememberMe)}>
                    <View
                      className={`w-5 h-5 rounded border-2 mr-2 ${rememberMe ? "bg-primary border-primary" : "border-border"}`}
                    >
                      {rememberMe && <MaterialIcons name="check" size={16} color={colors.background} />}
                    </View>
                    <Text className="text-sm text-muted">記住我</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setStep("reset")}>
                    <Text className="text-sm text-primary font-semibold">忘記密碼？</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* 錯誤訊息 */}
              {errorMessage && (
                <View className="bg-error/10 border border-error rounded-lg p-3 mb-6">
                  <Text className="text-sm text-error">{errorMessage}</Text>
                </View>
              )}

              {/* 登入/註冊按鈕 */}
              <TouchableOpacity
                onPress={handleAuth}
                disabled={loading}
                className="bg-primary rounded-lg py-4 mb-4"
              >
                {loading ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <Text className="text-base font-semibold text-background text-center">{isLogin ? "登入" : "建立帳戶"}</Text>
                )}
              </TouchableOpacity>

              {/* 切換登入/註冊 */}
              <View className="flex-row justify-center">
                <Text className="text-sm text-muted">{isLogin ? "還沒有帳戶？" : "已有帳戶？"}</Text>
                <TouchableOpacity onPress={() => setIsLogin(!isLogin)} disabled={loading}>
                  <Text className="text-sm text-primary font-semibold ml-1">{isLogin ? "建立帳戶" : "登入"}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 驗證碼輸入 */}
          {step === "verify" && (
            <View>
              <Text className="text-sm text-muted mb-4">我們已向 {email} 發送驗證碼</Text>
              <TextInput
                className="border border-border rounded-lg px-4 py-3 text-foreground bg-surface mb-6"
                placeholder="請輸入驗證碼"
                placeholderTextColor={colors.muted}
                value={verificationCode}
                onChangeText={setVerificationCode}
                editable={!loading}
                keyboardType="number-pad"
              />

              {errorMessage && (
                <View className="bg-error/10 border border-error rounded-lg p-3 mb-6">
                  <Text className="text-sm text-error">{errorMessage}</Text>
                </View>
              )}

              <TouchableOpacity onPress={handleVerifyEmail} disabled={loading} className="bg-primary rounded-lg py-4 mb-4">
                {loading ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <Text className="text-base font-semibold text-background text-center">驗證</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setStep("auth")}>
                <Text className="text-sm text-primary font-semibold text-center">返回登入</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
