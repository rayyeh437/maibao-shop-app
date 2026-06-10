import React, { useState, useEffect, useCallback } from "react";
import { FlatList, Text, View, TouchableOpacity, RefreshControl } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

interface NotificationItem {
  id: string;
  type: "orders" | "promotions" | "messages" | "reminders";
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  /** Optional data for navigation (e.g., orderId, productId) */
  data?: Record<string, string>;
}

const NOTIFICATION_TYPE_INFO: Record<string, { icon: string; label: string; color: string }> = {
  orders: { icon: "local-shipping", label: "訂單通知", color: "#22C55E" },
  promotions: { icon: "campaign", label: "促銷活動", color: "#F59E0B" },
  messages: { icon: "chat", label: "訊息通知", color: "#0a7ea4" },
  reminders: { icon: "notifications-active", label: "提醒通知", color: "#8B5CF6" },
};

export const STORAGE_KEY_NOTIFICATIONS = "@simeng_notifications";
export const STORAGE_KEY_PREFERENCES = "@simeng_notification_preferences";

/** Helper to get unread count - used by tab layout for badge */
export async function getUnreadNotificationCount(): Promise<number> {
  try {
    const prefsJson = await AsyncStorage.getItem(STORAGE_KEY_PREFERENCES);
    let enabledIds: string[] = ["orders", "promotions", "messages", "reminders"];
    if (prefsJson) {
      const prefs = JSON.parse(prefsJson);
      enabledIds = prefs.filter((p: any) => p.enabled).map((p: any) => p.id);
    }

    const notifsJson = await AsyncStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    if (!notifsJson) return 0;

    const all: NotificationItem[] = JSON.parse(notifsJson);
    return all.filter((n) => enabledIds.includes(n.type) && !n.read).length;
  } catch {
    return 0;
  }
}

export default function NotificationsScreen() {
  const router = useRouter();
  const colors = useColors();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [enabledTypes, setEnabledTypes] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      // Load notification preferences
      const prefsJson = await AsyncStorage.getItem(STORAGE_KEY_PREFERENCES);
      let enabledIds: string[] = ["orders", "promotions", "messages", "reminders"];
      if (prefsJson) {
        const prefs = JSON.parse(prefsJson);
        enabledIds = prefs.filter((p: any) => p.enabled).map((p: any) => p.id);
      }
      setEnabledTypes(enabledIds);

      // Load notifications
      const notifsJson = await AsyncStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
      let allNotifications: NotificationItem[] = [];
      if (notifsJson) {
        allNotifications = JSON.parse(notifsJson);
      } else {
        // Generate sample notifications for first time
        allNotifications = generateSampleNotifications();
        await AsyncStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(allNotifications));
      }

      // Filter by enabled types
      const filtered = allNotifications.filter((n) => enabledIds.includes(n.type));
      setNotifications(filtered);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload data when screen is focused (e.g., coming back from settings)
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleNotificationPress = async (item: NotificationItem) => {
    // Mark as read
    await handleMarkAsRead(item.id);

    // Navigate based on notification type
    switch (item.type) {
      case "orders":
        // Navigate to orders tab
        router.push("/(tabs)/orders");
        break;
      case "promotions":
        // Navigate to product search (promotions/deals)
        router.push("/product-search");
        break;
      case "messages":
        // Navigate to LINE customer service or profile
        router.push("/profile");
        break;
      case "reminders":
        // Navigate to wishlist
        router.push("/(tabs)/wishlist");
        break;
    }
  };

  const handleMarkAsRead = async (id: string) => {
    const updated = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    setNotifications(updated);

    // Also update storage
    const notifsJson = await AsyncStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    if (notifsJson) {
      const all = JSON.parse(notifsJson).map((n: NotificationItem) =>
        n.id === id ? { ...n, read: true } : n
      );
      await AsyncStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(all));
    }
  };

  const handleMarkAllAsRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);

    const notifsJson = await AsyncStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    if (notifsJson) {
      const all = JSON.parse(notifsJson).map((n: NotificationItem) => ({ ...n, read: true }));
      await AsyncStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(all));
    }
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "剛剛";
    if (minutes < 60) return `${minutes} 分鐘前`;
    if (hours < 24) return `${hours} 小時前`;
    if (days < 7) return `${days} 天前`;
    return new Date(timestamp).toLocaleDateString("zh-TW");
  };

  const getNavigationHint = (type: string) => {
    switch (type) {
      case "orders": return "查看訂單 ›";
      case "promotions": return "前往商城 ›";
      case "messages": return "查看詳情 ›";
      case "reminders": return "查看願望清單 ›";
      default: return "";
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const renderNotificationItem = ({ item }: { item: NotificationItem }) => {
    const typeInfo = NOTIFICATION_TYPE_INFO[item.type];
    return (
      <TouchableOpacity
        onPress={() => handleNotificationPress(item)}
        style={{ opacity: item.read ? 0.7 : 1 }}
        className={`mx-4 mb-3 bg-surface rounded-lg p-4 border ${
          item.read ? "border-border" : "border-primary"
        }`}
      >
        <View className="flex-row items-start gap-3">
          <View
            style={{ backgroundColor: typeInfo.color }}
            className="w-10 h-10 rounded-full items-center justify-center flex-shrink-0"
          >
            <MaterialIcons name={typeInfo.icon as any} size={20} color="white" />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs text-muted">{typeInfo.label}</Text>
              <Text className="text-xs text-muted">{formatTime(item.timestamp)}</Text>
            </View>
            <Text className={`text-base ${item.read ? "text-muted" : "text-foreground font-semibold"}`}>
              {item.title}
            </Text>
            <Text className="text-sm text-muted mt-1">{item.body}</Text>
            <Text className="text-xs text-primary mt-2 font-medium">
              {getNavigationHint(item.type)}
            </Text>
          </View>
          {!item.read && (
            <View className="w-2.5 h-2.5 bg-primary rounded-full mt-1" />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View className="flex-1 items-center justify-center py-20">
      <MaterialIcons name="notifications-off" size={64} color={colors.muted} />
      <Text className="text-lg font-semibold text-foreground mt-4">沒有通知</Text>
      <Text className="text-sm text-muted mt-2 text-center px-8">
        {enabledTypes.length === 0
          ? "您尚未開啟任何通知類型，請前往通知設定開啟"
          : "目前沒有新的通知訊息"}
      </Text>
      {enabledTypes.length === 0 && (
        <TouchableOpacity
          onPress={() => router.push("/notification-settings")}
          className="mt-4 bg-primary px-6 py-3 rounded-full"
        >
          <Text className="text-white font-semibold">前往通知設定</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-border">
        <Text className="text-lg font-bold text-foreground">通知</Text>
        <View className="flex-row items-center gap-3">
          {unreadCount > 0 && (
            <TouchableOpacity onPress={handleMarkAllAsRead} className="p-2">
              <Text className="text-sm text-primary font-semibold">全部已讀</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => router.push("/notification-settings")}
            className="p-2"
          >
            <MaterialIcons name="settings" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={notifications}
        renderItem={renderNotificationItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      />
    </ScreenContainer>
  );
}

function generateSampleNotifications(): NotificationItem[] {
  const now = Date.now();
  return [
    {
      id: "1",
      type: "orders",
      title: "您的訂單已出貨",
      body: "訂單 #20250610001 已由賣家出貨，預計 2-3 天內送達。",
      timestamp: now - 1800000,
      read: false,
      data: { orderId: "20250610001" },
    },
    {
      id: "2",
      type: "promotions",
      title: "限時優惠！全館 85 折",
      body: "即日起至 6/15，全館商品享 85 折優惠，滿 $1000 再折 $100！",
      timestamp: now - 7200000,
      read: false,
    },
    {
      id: "3",
      type: "messages",
      title: "賣家已回覆您的訊息",
      body: "關於您詢問的寶可夢卡牌商品，賣家已回覆，請查看。",
      timestamp: now - 14400000,
      read: false,
    },
    {
      id: "4",
      type: "orders",
      title: "訂單已送達",
      body: "訂單 #20250608003 已送達，請確認收貨。如有問題請聯繫客服。",
      timestamp: now - 86400000,
      read: true,
      data: { orderId: "20250608003" },
    },
    {
      id: "5",
      type: "reminders",
      title: "願望清單商品降價通知",
      body: "您關注的「寶可夢 30 週年紀念卡組」已降價 20%！",
      timestamp: now - 172800000,
      read: false,
    },
    {
      id: "6",
      type: "promotions",
      title: "新品上架通知",
      body: "本週新上架 15 件商品，快來看看有沒有您喜歡的！",
      timestamp: now - 259200000,
      read: true,
    },
    {
      id: "7",
      type: "orders",
      title: "訂單確認",
      body: "訂單 #20250605002 已確認，賣家正在準備出貨。",
      timestamp: now - 432000000,
      read: true,
      data: { orderId: "20250605002" },
    },
  ];
}
