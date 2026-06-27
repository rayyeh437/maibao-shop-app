/**
 * 生物識別設定頁面
 * 允許用戶啟用/禁用生物識別登入和管理偏好設定
 */

import { ScrollView, Text, View, TouchableOpacity, Switch, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useState } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import {
  isBiometricAvailable,
  isBiometricLoginEnabled,
  enableBiometricLogin,
  disableBiometricLogin,
  getAvailableBiometricTypes,
  BiometricType,
  authenticateWithBiometric,
} from "@/lib/biometric-auth";
import { logAuditEvent, AuditEventType } from "@/lib/security-audit";
import { getSecure } from "@/lib/secure-storage";

export default function BiometricSettingsScreen() {
  const router = useRouter();
  const colors = useColors();

  // 狀態管理
  const [loading, setLoading] = useState(true);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [availableTypes, setAvailableTypes] = useState<BiometricType[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // 初始化
  useEffect(() => {
    const initSettings = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        // 取得用戶 ID
        const userIdStr = await getSecure("user_id");
        if (userIdStr) {
          setUserId(userIdStr);

          // 檢查生物識別可用性
          const available = await isBiometricAvailable();
          setBiometricAvailable(available);

          if (available) {
            // 取得可用的生物識別類型
            const types = await getAvailableBiometricTypes();
            setAvailableTypes(types);

            // 檢查用戶是否已啟用生物識別
            const enabled = await isBiometricLoginEnabled(userIdStr);
            setBiometricEnabled(enabled);
          }
        }
      } catch (error) {
        console.error("[BiometricSettings] Error initializing:", error);
        setErrorMessage("無法載入生物識別設定");
      } finally {
        setLoading(false);
      }
    };

    initSettings();
  }, []);

  /**
   * 切換生物識別登入
   */
  const handleToggleBiometric = async (enabled: boolean) => {
    if (!userId) {
      Alert.alert("錯誤", "無法取得用戶資訊");
      return;
    }

    try {
      setUpdating(true);
      setErrorMessage("");

      if (enabled) {
        // 啟用生物識別
        const success = await enableBiometricLogin(userId);

        if (success) {
          setBiometricEnabled(true);
          Alert.alert("成功", "生物識別登入已啟用");

          await logAuditEvent(AuditEventType.BIOMETRIC_ENABLED, "用戶啟用生物識別登入", {
            userId,
            details: { biometricTypes: availableTypes },
            severity: "LOW",
          });
        } else {
          setErrorMessage("無法啟用生物識別登入");
          await logAuditEvent(AuditEventType.BIOMETRIC_ENABLED, "啟用生物識別失敗", {
            userId,
            severity: "MEDIUM",
          });
        }
      } else {
        // 禁用生物識別
        const success = await disableBiometricLogin(userId);

        if (success) {
          setBiometricEnabled(false);
          Alert.alert("成功", "生物識別登入已禁用");

          await logAuditEvent(AuditEventType.BIOMETRIC_DISABLED, "用戶禁用生物識別登入", {
            userId,
            severity: "LOW",
          });
        } else {
          setErrorMessage("無法禁用生物識別登入");
          await logAuditEvent(AuditEventType.BIOMETRIC_DISABLED, "禁用生物識別失敗", {
            userId,
            severity: "MEDIUM",
          });
        }
      }
    } catch (error) {
      console.error("[BiometricSettings] Error toggling biometric:", error);
      const msg = error instanceof Error ? error.message : "操作失敗";
      setErrorMessage(msg);

      await logAuditEvent(AuditEventType.SECURITY_ALERT, `生物識別設定變更失敗: ${msg}`, {
        userId,
        severity: "HIGH",
      });
    } finally {
      setUpdating(false);
    }
  };

  /**
   * 取得生物識別類型的顯示名稱
   */
  const getBiometricTypeName = (type: BiometricType): string => {
    switch (type) {
      case BiometricType.FACE_ID:
        return "Face ID";
      case BiometricType.TOUCH_ID:
        return "Touch ID";
      case BiometricType.FINGERPRINT:
        return "指紋識別";
      case BiometricType.IRIS:
        return "虹膜識別";
      case BiometricType.FACE:
        return "臉部識別";
      default:
        return "生物識別";
    }
  };

  /**
   * 取得生物識別類型的圖標
   */
  const getBiometricTypeIcon = (type: BiometricType): string => {
    switch (type) {
      case BiometricType.FACE_ID:
      case BiometricType.FACE:
        return "face";
      case BiometricType.TOUCH_ID:
      case BiometricType.FINGERPRINT:
        return "fingerprint";
      case BiometricType.IRIS:
        return "remove-red-eye";
      default:
        return "security";
    }
  };

  if (loading) {
    return (
      <ScreenContainer>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="text-muted mt-4">載入中...</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View className="px-6 py-8">
          {/* 標題 */}
          <View className="mb-8">
            <TouchableOpacity onPress={() => router.back()} className="mb-4">
              <MaterialIcons name="arrow-back" size={24} color={colors.foreground} />
            </TouchableOpacity>
            <Text className="text-3xl font-bold text-foreground">生物識別設定</Text>
            <Text className="text-sm text-muted mt-2">管理您的生物識別登入偏好</Text>
          </View>

          {/* 生物識別可用性提示 */}
          {!biometricAvailable && (
            <View className="bg-warning/10 border border-warning rounded-lg p-4 mb-6">
              <View className="flex-row items-start">
                  <MaterialIcons name="warning" size={20} color="#F59E0B" />
                <View className="flex-1">
                  <Text className="font-semibold text-warning">設備不支援生物識別</Text>
                  <Text className="text-sm text-warning mt-1">您的設備不支援生物識別認證功能。</Text>
                </View>
              </View>
            </View>
          )}

          {/* 錯誤訊息 */}
          {errorMessage && (
            <View className="bg-error/10 border border-error rounded-lg p-4 mb-6">
              <View className="flex-row items-start">
                  <MaterialIcons name="error" size={20} color="#EF4444" />
                <View className="flex-1">
                  <Text className="font-semibold text-error">錯誤</Text>
                  <Text className="text-sm text-error mt-1">{errorMessage}</Text>
                </View>
              </View>
            </View>
          )}

          {/* 生物識別狀態卡片 */}
          {biometricAvailable && (
            <View className="bg-surface border border-border rounded-lg p-6 mb-6">
              <View className="flex-row items-center justify-between mb-6">
                <View className="flex-row items-center flex-1">
                  <View className="w-12 h-12 rounded-full bg-primary/10 items-center justify-center mr-4">
                    <MaterialIcons name="security" size={24} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-lg font-semibold text-foreground">生物識別登入</Text>
                    <Text className="text-sm text-muted mt-1">
                      {biometricEnabled ? "已啟用" : "已禁用"}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={handleToggleBiometric}
                  disabled={updating}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.background}
                />
              </View>

              {updating && (
                <View className="flex-row items-center">
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text className="text-sm text-muted ml-2">更新中...</Text>
                </View>
              )}
            </View>
          )}

          {/* 可用的生物識別類型 */}
          {biometricAvailable && availableTypes.length > 0 && (
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-4">支援的生物識別類型</Text>
              {availableTypes.map((type, index) => (
                <View
                  key={index}
                  className="flex-row items-center bg-surface border border-border rounded-lg p-4 mb-3"
                >
                  <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
                    <MaterialIcons name={getBiometricTypeIcon(type) as any} size={20} color={colors.primary} />
                  </View>
                  <Text className="text-base text-foreground flex-1">{getBiometricTypeName(type)}</Text>
                  <MaterialIcons name="check-circle" size={20} color={colors.success} />
                </View>
              ))}
            </View>
          )}

          {/* 生物識別說明 */}
          <View className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6">
            <Text className="font-semibold text-foreground mb-2">什麼是生物識別登入？</Text>
            <Text className="text-sm text-muted leading-relaxed">
              生物識別登入允許您使用 Face ID、Touch ID 或其他生物識別方式快速登入應用程式，無需輸入密碼。這提供了更高的安全性和便利性。
            </Text>
          </View>

          {/* 安全提示 */}
          <View className="bg-success/5 border border-success/20 rounded-lg p-4">
            <View className="flex-row items-start">
              <MaterialIcons name="info" size={20} color={colors.success} className="mt-1 mr-3" />
              <View className="flex-1">
                <Text className="font-semibold text-foreground mb-1">安全提示</Text>
                <Text className="text-sm text-muted">
                  您的生物識別資料存儲在設備上，不會被發送到我們的伺服器。啟用生物識別登入時，請確保您的設備已設定生物識別。
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
