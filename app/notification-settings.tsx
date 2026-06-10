import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, Switch, Alert, Linking, Platform } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Notifications from "expo-notifications";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

const STORAGE_KEY_PREFERENCES = "@simeng_notification_preferences";

interface NotificationPreference {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const colors = useColors();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreference[]>([
    {
      id: "orders",
      title: "訂單通知",
      description: "接收訂單狀態更新（已出貨、已送達等）",
      enabled: true,
    },
    {
      id: "promotions",
      title: "促銷活動",
      description: "接收最新的優惠和促銷資訊",
      enabled: true,
    },
    {
      id: "messages",
      title: "訊息通知",
      description: "接收來自賣家的訊息",
      enabled: true,
    },
    {
      id: "reminders",
      title: "提醒通知",
      description: "接收購物提醒和願望清單提醒",
      enabled: false,
    },
  ]);

  useEffect(() => {
    checkNotificationPermission();
  }, []);

  const checkNotificationPermission = async () => {
    try {
      const settings = await Notifications.getPermissionsAsync();
      setNotificationsEnabled(settings.granted);
    } catch (error) {
      console.error("Failed to check notification permission:", error);
    }
  };

  const handleOpenNotificationSettings = async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (Platform.OS === "ios") {
        // iOS: 打開應用程式設定
        await Linking.openURL("app-settings:");
      } else if (Platform.OS === "android") {
        // Android: 打開應用程式通知設定
        await Linking.openURL(
          "android.settings.APP_NOTIFICATION_SETTINGS?app_package=com.app.maibaoshopapp"
        );
      }
    } catch (error) {
      console.error("Failed to open notification settings:", error);
      Alert.alert(
        "提示",
        Platform.OS === "ios"
          ? "請前往 設定 > 隱私權 > 通知 來啟用應用程式通知"
          : "請前往應用程式設定 > 通知 來啟用通知"
      );
    }
  };

  const handleTogglePreference = async (id: string) => {
    const updated = preferences.map((pref) =>
      pref.id === id ? { ...pref, enabled: !pref.enabled } : pref
    );
    setPreferences(updated);
    await AsyncStorage.setItem(STORAGE_KEY_PREFERENCES, JSON.stringify(updated));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Load saved preferences on mount
  useEffect(() => {
    const loadPrefs = async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY_PREFERENCES);
      if (saved) {
        setPreferences(JSON.parse(saved));
      }
    };
    loadPrefs();
  }, []);

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground flex-1 ml-4">
          通知設定
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
        {/* Notification Permission Card */}
        <View className="mx-4 mb-6 bg-surface rounded-lg p-4 border border-border">
          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-1">
              <Text className="text-base font-bold text-foreground">
                推播通知
              </Text>
              <Text className="text-sm text-muted mt-2">
                {notificationsEnabled
                  ? "✅ 已啟用"
                  : "❌ 未啟用"}
              </Text>
            </View>
            <View
              className={`w-12 h-6 rounded-full items-center justify-center ${
                notificationsEnabled ? "bg-success" : "bg-muted"
              }`}
            >
              <MaterialIcons
                name={notificationsEnabled ? "check" : "close"}
                size={16}
                color="white"
              />
            </View>
          </View>

          <Text className="text-sm text-muted mb-4">
            {notificationsEnabled
              ? "您已啟用推播通知。如要關閉，請前往手機設定。"
              : "啟用推播通知以接收重要的訂單和促銷資訊。"}
          </Text>

          <TouchableOpacity
            onPress={handleOpenNotificationSettings}
            className="bg-primary rounded-lg py-3 items-center flex-row justify-center gap-2"
          >
            <MaterialIcons name="settings" size={20} color="white" />
            <Text className="text-white font-bold">
              {notificationsEnabled ? "修改設定" : "立即啟用"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Notification Preferences */}
        <View className="mx-4 mb-4">
          <Text className="text-lg font-bold text-foreground mb-3">
            通知偏好
          </Text>

          {preferences.map((pref) => (
            <View
              key={pref.id}
              className="bg-surface rounded-lg p-4 mb-3 flex-row items-center justify-between border border-border"
            >
              <View className="flex-1">
                <Text className="text-base font-semibold text-foreground">
                  {pref.title}
                </Text>
                <Text className="text-sm text-muted mt-1">
                  {pref.description}
                </Text>
              </View>
              <Switch
                value={pref.enabled && notificationsEnabled}
                onValueChange={() => handleTogglePreference(pref.id)}
                disabled={!notificationsEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={pref.enabled && notificationsEnabled ? colors.primary : colors.muted}
              />
            </View>
          ))}
        </View>

        {/* Info Section */}
        <View className="mx-4 mb-6 bg-primary/10 rounded-lg p-4">
          <View className="flex-row gap-3">
            <MaterialIcons name="info" size={20} color={colors.primary} />
            <View className="flex-1">
              <Text className="text-sm font-semibold text-foreground mb-1">
                提示
              </Text>
              <Text className="text-xs text-muted">
                如果您無法在應用程式中看到通知設定選項，請直接前往手機設定應用程式 SIMENG 通知 來管理通知權限。
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
