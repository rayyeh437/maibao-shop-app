/**
 * 二次驗證模態框元件
 * 用於在變更重要安全設定時進行二次驗證
 */

import { Modal, View, Text, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useState } from "react";

import { useColors } from "@/hooks/use-colors";
import {
  twoFactorVerification,
  VerificationType,
  VerificationChallenge,
} from "@/lib/two-factor-verification";

export interface TwoFactorVerificationModalProps {
  visible: boolean;
  action: string;
  userId?: string;
  supportedMethods?: VerificationType[];
  onSuccess: (challenge: VerificationChallenge) => void;
  onCancel: () => void;
}

export function TwoFactorVerificationModal({
  visible,
  action,
  userId,
  supportedMethods = [VerificationType.BIOMETRIC, VerificationType.PASSWORD],
  onSuccess,
  onCancel,
}: TwoFactorVerificationModalProps) {
  const colors = useColors();

  // 狀態管理
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<VerificationType | null>(
    supportedMethods[0] || VerificationType.BIOMETRIC
  );
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  /**
   * 初始化驗證挑戰
   */
  const initializeChallenge = () => {
    setError("");
    setPassword("");
    setOtp("");
    const newChallenge = twoFactorVerification.createChallenge(action, userId);
    setChallenge(newChallenge);
  };

  /**
   * 處理模態框打開
   */
  const handleModalShow = () => {
    initializeChallenge();
  };

  /**
   * 處理生物識別驗證
   */
  const handleBiometricVerification = async () => {
    if (!challenge) return;

    try {
      setLoading(true);
      setError("");

      const result = await twoFactorVerification.verifyBiometric(challenge.id, userId);

      if (result.success) {
        const updatedChallenge = twoFactorVerification.getChallenge(challenge.id);
        if (updatedChallenge) {
          onSuccess(updatedChallenge);
        }
      } else {
        setError(result.error || "生物識別驗證失敗");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "驗證失敗";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * 處理密碼驗證
   */
  const handlePasswordVerification = async () => {
    if (!challenge) return;

    if (!password) {
      setError("請輸入密碼");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await twoFactorVerification.verifyPassword(challenge.id, password, userId);

      if (result.success) {
        const updatedChallenge = twoFactorVerification.getChallenge(challenge.id);
        if (updatedChallenge) {
          onSuccess(updatedChallenge);
        }
      } else {
        setError(result.error || "密碼驗證失敗");
        setPassword("");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "驗證失敗";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * 處理 OTP 驗證
   */
  const handleOTPVerification = async () => {
    if (!challenge) return;

    if (!otp) {
      setError("請輸入驗證碼");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await twoFactorVerification.verifyOTP(challenge.id, otp, userId);

      if (result.success) {
        const updatedChallenge = twoFactorVerification.getChallenge(challenge.id);
        if (updatedChallenge) {
          onSuccess(updatedChallenge);
        }
      } else {
        setError(result.error || "OTP 驗證失敗");
        setOtp("");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "驗證失敗";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * 處理驗證按鈕點擊
   */
  const handleVerify = () => {
    switch (selectedMethod) {
      case VerificationType.BIOMETRIC:
        handleBiometricVerification();
        break;
      case VerificationType.PASSWORD:
        handlePasswordVerification();
        break;
      case VerificationType.OTP:
        handleOTPVerification();
        break;
    }
  };

  /**
   * 處理取消
   */
  const handleCancel = () => {
    if (challenge) {
      twoFactorVerification.clearChallenge(challenge.id);
    }
    setPassword("");
    setOtp("");
    setError("");
    onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onShow={handleModalShow}
      onRequestClose={handleCancel}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-6">
        <View className="bg-background rounded-2xl w-full max-w-sm overflow-hidden">
          {/* 標題 */}
          <View className="bg-primary p-6">
            <View className="flex-row items-center">
              <View className="w-12 h-12 rounded-full bg-background/20 items-center justify-center mr-4">
                <MaterialIcons name="security" size={24} color={colors.background} />
              </View>
              <View className="flex-1">
                <Text className="text-xl font-bold text-background">二次驗證</Text>
                <Text className="text-sm text-background/80 mt-1">確認 {action}</Text>
              </View>
            </View>
          </View>

          {/* 內容 */}
          <View className="p-6">
            {/* 驗證方法選擇 */}
            {supportedMethods.length > 1 && (
              <View className="mb-6">
                <Text className="text-sm font-semibold text-foreground mb-3">選擇驗證方法</Text>
                <View className="flex-row gap-2">
                  {supportedMethods.includes(VerificationType.BIOMETRIC) && (
                    <TouchableOpacity
                      onPress={() => setSelectedMethod(VerificationType.BIOMETRIC)}
                      disabled={loading}
                      className={`flex-1 py-3 rounded-lg border-2 items-center justify-center ${
                        selectedMethod === VerificationType.BIOMETRIC
                          ? "bg-primary border-primary"
                          : "bg-surface border-border"
                      }`}
                    >
                      <MaterialIcons
                        name="face"
                        size={20}
                        color={
                          selectedMethod === VerificationType.BIOMETRIC
                            ? colors.background
                            : colors.foreground
                        }
                      />
                      <Text
                        className={`text-xs mt-1 font-semibold ${
                          selectedMethod === VerificationType.BIOMETRIC
                            ? "text-background"
                            : "text-foreground"
                        }`}
                      >
                        生物識別
                      </Text>
                    </TouchableOpacity>
                  )}

                  {supportedMethods.includes(VerificationType.PASSWORD) && (
                    <TouchableOpacity
                      onPress={() => setSelectedMethod(VerificationType.PASSWORD)}
                      disabled={loading}
                      className={`flex-1 py-3 rounded-lg border-2 items-center justify-center ${
                        selectedMethod === VerificationType.PASSWORD
                          ? "bg-primary border-primary"
                          : "bg-surface border-border"
                      }`}
                    >
                      <MaterialIcons
                        name="lock"
                        size={20}
                        color={
                          selectedMethod === VerificationType.PASSWORD
                            ? colors.background
                            : colors.foreground
                        }
                      />
                      <Text
                        className={`text-xs mt-1 font-semibold ${
                          selectedMethod === VerificationType.PASSWORD
                            ? "text-background"
                            : "text-foreground"
                        }`}
                      >
                        密碼
                      </Text>
                    </TouchableOpacity>
                  )}

                  {supportedMethods.includes(VerificationType.OTP) && (
                    <TouchableOpacity
                      onPress={() => setSelectedMethod(VerificationType.OTP)}
                      disabled={loading}
                      className={`flex-1 py-3 rounded-lg border-2 items-center justify-center ${
                        selectedMethod === VerificationType.OTP
                          ? "bg-primary border-primary"
                          : "bg-surface border-border"
                      }`}
                    >
                      <MaterialIcons
                        name="mail"
                        size={20}
                        color={
                          selectedMethod === VerificationType.OTP
                            ? colors.background
                            : colors.foreground
                        }
                      />
                      <Text
                        className={`text-xs mt-1 font-semibold ${
                          selectedMethod === VerificationType.OTP
                            ? "text-background"
                            : "text-foreground"
                        }`}
                      >
                        OTP
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* 驗證輸入區域 */}
            {selectedMethod === VerificationType.PASSWORD && (
              <View className="mb-6">
                <Text className="text-sm font-semibold text-foreground mb-2">輸入密碼</Text>
                <View className="flex-row items-center border border-border rounded-lg bg-surface">
                  <TextInput
                    className="flex-1 px-4 py-3 text-foreground"
                    placeholder="請輸入您的密碼"
                    placeholderTextColor={colors.muted}
                    value={password}
                    onChangeText={setPassword}
                    editable={!loading}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="px-4">
                    <MaterialIcons
                      name={showPassword ? "visibility" : "visibility-off"}
                      size={20}
                      color={colors.muted}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {selectedMethod === VerificationType.OTP && (
              <View className="mb-6">
                <Text className="text-sm font-semibold text-foreground mb-2">輸入驗證碼</Text>
                <TextInput
                  className="border border-border rounded-lg px-4 py-3 text-foreground bg-surface"
                  placeholder="請輸入 6 位驗證碼"
                  placeholderTextColor={colors.muted}
                  value={otp}
                  onChangeText={setOtp}
                  editable={!loading}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>
            )}

            {selectedMethod === VerificationType.BIOMETRIC && (
              <View className="mb-6 items-center py-4">
                <MaterialIcons name="face" size={48} color={colors.primary} />
                <Text className="text-sm text-muted mt-4 text-center">
                  請使用您的生物識別進行驗證
                </Text>
              </View>
            )}

            {/* 錯誤訊息 */}
            {error && (
              <View className="bg-error/10 border border-error rounded-lg p-3 mb-6">
                <Text className="text-sm text-error">{error}</Text>
              </View>
            )}

            {/* 按鈕 */}
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={handleCancel}
                disabled={loading}
                className="flex-1 py-3 rounded-lg bg-surface border border-border items-center justify-center"
              >
                <Text className="text-base font-semibold text-foreground">取消</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleVerify}
                disabled={loading}
                className="flex-1 py-3 rounded-lg bg-primary items-center justify-center"
              >
                {loading ? (
                  <ActivityIndicator color={colors.background} />
                ) : (
                  <Text className="text-base font-semibold text-background">驗證</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
