import { ScrollView, Text, View, TouchableOpacity, Alert } from "react-native";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { startOAuthLogin } from "@/constants/oauth";

/**
 * Profile Screen
 *
 * 顯示使用者個人資訊、帳戶設定等
 */

export default function ProfileScreen() {
  const colors = useColors();
  const { user, isAuthenticated, logout } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handleLogin = async () => {
    try {
      await startOAuthLogin();
    } catch (error) {
      Alert.alert("登入失敗", "無法啟動登入流程，請稍後重試");
    }
  };

  const handleLogout = () => {
    Alert.alert("確認登出", "您確定要登出嗎？", [
      { text: "取消", onPress: () => {} },
      {
        text: "登出",
        onPress: async () => {
          await logout();
        },
        style: "destructive",
      },
    ]);
  };

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 items-center justify-center gap-6">
            <View className="w-20 h-20 rounded-full bg-primary/10 items-center justify-center">
              <MaterialIcons name="person" size={40} color={colors.primary} />
            </View>

            <View className="gap-2 items-center">
              <Text className="text-2xl font-bold text-foreground">歡迎登入</Text>
              <Text className="text-sm text-muted text-center">
                登入帳戶以享受完整功能
              </Text>
            </View>

            <View className="w-full gap-3">
              <TouchableOpacity
                onPress={handleLogin}
                className="bg-primary rounded-lg py-4 items-center"
              >
                <Text className="text-white font-bold text-base">登入帳戶</Text>
              </TouchableOpacity>

              <TouchableOpacity className="bg-surface border border-border rounded-lg py-4 items-center">
                <Text className="text-foreground font-bold text-base">建立新帳戶</Text>
              </TouchableOpacity>
            </View>

            <View className="w-full bg-surface rounded-lg p-4 gap-3 mt-4">
              <Text className="text-sm font-semibold text-foreground">未登入也可以：</Text>
              <View className="gap-2">
                <View className="flex-row items-center gap-2">
                  <MaterialIcons name="check-circle" size={18} color={colors.success} />
                  <Text className="text-sm text-foreground">瀏覽商品</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <MaterialIcons name="check-circle" size={18} color={colors.success} />
                  <Text className="text-sm text-foreground">下單購買</Text>
                </View>
                <View className="flex-row items-center gap-2">
                  <MaterialIcons name="check-circle" size={18} color={colors.success} />
                  <Text className="text-sm text-foreground">使用貨到付款</Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-0">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          {/* Profile Header */}
          <View className="bg-gradient-to-b from-primary to-secondary px-6 py-8 gap-4">
            <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center">
              <MaterialIcons name="person" size={32} color="white" />
            </View>
            <View className="gap-1">
              <Text className="text-2xl font-bold text-white">{user?.name || "使用者"}</Text>
              <Text className="text-sm text-white/80">{user?.email || "user@example.com"}</Text>
            </View>
          </View>

          {/* Account Info Section */}
          <View className="px-6 py-6 gap-4">
            <Text className="text-lg font-bold text-foreground">帳戶資訊</Text>

            <View className="bg-surface rounded-lg p-4 gap-4 border border-border">
              <View className="gap-1">
                <Text className="text-xs text-muted">會員等級</Text>
                <Text className="text-base font-semibold text-foreground">一般會員</Text>
              </View>
              <View className="h-px bg-border" />
              <View className="gap-1">
                <Text className="text-xs text-muted">加入日期</Text>
                <Text className="text-base font-semibold text-foreground">2026 年 1 月</Text>
              </View>
            </View>
          </View>

          {/* Settings Section */}
          <View className="px-6 py-6 gap-4">
            <Text className="text-lg font-bold text-foreground">設定</Text>

            {/* Notification Toggle */}
            <TouchableOpacity
              onPress={() => setNotificationsEnabled(!notificationsEnabled)}
              className="bg-surface rounded-lg p-4 border border-border flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3 flex-1">
                <MaterialIcons name="notifications-active" size={24} color={colors.primary} />
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">推播通知</Text>
                  <Text className="text-xs text-muted">
                    {notificationsEnabled ? "已啟用" : "已停用"}
                  </Text>
                </View>
              </View>
              <View
                className={`w-12 h-7 rounded-full items-center justify-center ${
                  notificationsEnabled ? "bg-primary" : "bg-border"
                }`}
              >
                <View
                  className={`w-6 h-6 rounded-full bg-white ${
                    notificationsEnabled ? "ml-2" : "-ml-2"
                  }`}
                />
              </View>
            </TouchableOpacity>

            {/* Other Settings */}
            <TouchableOpacity className="bg-surface rounded-lg p-4 border border-border flex-row items-center justify-between">
              <View className="flex-row items-center gap-3 flex-1">
                <MaterialIcons name="security" size={24} color={colors.primary} />
                <Text className="text-base font-semibold text-foreground">隱私設定</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={colors.muted} />
            </TouchableOpacity>

            <TouchableOpacity className="bg-surface rounded-lg p-4 border border-border flex-row items-center justify-between">
              <View className="flex-row items-center gap-3 flex-1">
                <MaterialIcons name="help-outline" size={24} color={colors.primary} />
                <Text className="text-base font-semibold text-foreground">幫助與支援</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={colors.muted} />
            </TouchableOpacity>

            <TouchableOpacity className="bg-surface rounded-lg p-4 border border-border flex-row items-center justify-between">
              <View className="flex-row items-center gap-3 flex-1">
                <MaterialIcons name="info-outline" size={24} color={colors.primary} />
                <Text className="text-base font-semibold text-foreground">關於應用程式</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={colors.muted} />
            </TouchableOpacity>
          </View>

          {/* Logout Button */}
          <View className="px-6 py-6">
            <TouchableOpacity
              onPress={handleLogout}
              className="bg-error/10 border border-error rounded-lg py-4 items-center"
            >
              <Text className="text-error font-bold text-base">登出帳戶</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
