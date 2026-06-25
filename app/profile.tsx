import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";

export default function ProfileScreen() {
  const router = useRouter();
  const colors = useColors();
  const { user, isAuthenticated, loading, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.push("/(tabs)");
  };

  if (loading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <ScreenContainer className="p-0">
        {/* Header */}
        <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground flex-1 ml-4">
            會員資料
          </Text>
        </View>

        <View className="flex-1 items-center justify-center px-6 gap-4">
          <MaterialIcons name="account-circle" size={80} color={colors.muted} />
          <Text className="text-lg font-bold text-foreground">
            請先登入
          </Text>
          <Text className="text-sm text-muted text-center">
            登入以查看您的會員資料、訂單歷史和收藏商品
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/login")}
            className="bg-primary rounded-lg px-8 py-3 mt-4"
          >
            <Text className="text-white font-bold text-center">
              前往登入
            </Text>
          </TouchableOpacity>
        </View>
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
          會員資料
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8 gap-6">
          {/* User Avatar */}
          <View className="items-center gap-4">
            <View className="w-24 h-24 rounded-full bg-primary items-center justify-center">
              <MaterialIcons name="account-circle" size={96} color="white" />
            </View>
            <View className="items-center">
              <Text className="text-2xl font-bold text-foreground">
                {user.nickname || user.name || "使用者"}
              </Text>
              <Text className="text-sm text-muted">
                本地帳戶
              </Text>
            </View>
          </View>

          {/* User Info */}
          <View className="gap-4">
            {/* Member Code */}
            <View className="bg-surface rounded-lg p-4 gap-2">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="badge" size={24} color={colors.primary} />
                <Text className="text-sm text-muted">會員編號</Text>
              </View>
              <View className="flex-row items-center justify-between ml-8">
                <Text className="text-base font-semibold text-foreground">
                  {user.memberCode || `SM${String(user.id).padStart(6, '0')}`}
                </Text>
                <TouchableOpacity
                  onPress={async () => {
                    const code = user.memberCode || `SM${String(user.id).padStart(6, '0')}`;
                    await Clipboard.setStringAsync(code);
                    Alert.alert("已複製", `會員編號 ${code} 已複製到剪貼簿`);
                  }}
                  className="flex-row items-center gap-1 px-2 py-1 rounded bg-primary/10"
                >
                  <MaterialIcons name="content-copy" size={14} color={colors.primary} />
                  <Text className="text-xs text-primary">複製</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Account Settings */}
          <View className="gap-3 mt-4">
            <Text className="text-lg font-bold text-foreground">
              帳戶設定
            </Text>

            {/* Edit Profile */}
            <TouchableOpacity 
              onPress={() => router.push("/edit-profile")}
              className="flex-row items-center justify-between bg-surface rounded-lg p-4"
            >
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="edit" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  編輯個人資料
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>

            {/* Saved Addresses */}
            <TouchableOpacity 
              onPress={() => router.push("/saved-addresses")}
              className="flex-row items-center justify-between bg-surface rounded-lg p-4"
            >
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="location-on" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  儲存的地址
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>

            {/* Saved Payment Methods */}
            <TouchableOpacity className="flex-row items-center justify-between bg-surface rounded-lg p-4">
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="payment" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  儲存的付款方式
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>

            {/* My Coupons */}
            <TouchableOpacity 
              onPress={() => router.push("/my-coupons")}
              className="flex-row items-center justify-between bg-surface rounded-lg p-4"
            >
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="local-offer" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  我的優惠券
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
                        {/* Referral Center */}
            <TouchableOpacity
              onPress={() => router.push("/referral-center")}
              className="flex-row items-center justify-between bg-surface rounded-lg p-4"
            >
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="people" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  推薦中心
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>
            </TouchableOpacity>

            {/* Notifications */}
            <TouchableOpacity 
              onPress={() => router.push("/notification-settings")}
              className="flex-row items-center justify-between bg-surface rounded-lg p-4"
            >
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="notifications" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  通知設定
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>

            {/* Admin Panel - only visible to admin users */}
            {user.role === "admin" && (
              <TouchableOpacity 
                onPress={() => router.push("/admin-login")}
                className="flex-row items-center justify-between bg-surface rounded-lg p-4 border border-primary/20"
              >
                <View className="flex-row items-center gap-3">
                  <MaterialIcons name="admin-panel-settings" size={20} color={colors.primary} />
                  <View>
                    <Text className="font-semibold text-foreground">
                      商家後台
                    </Text>
                    <Text className="text-xs text-muted">
                      管理商品、訂單與設定
                    </Text>
                  </View>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Logout Button */}
          <TouchableOpacity
            onPress={handleLogout}
            className="bg-error rounded-lg py-4 items-center mt-8"
          >
            <Text className="text-white font-bold text-lg">登出</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
