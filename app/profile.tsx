import { ScrollView, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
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
                {user.name || "使用者"}
              </Text>
              <Text className="text-sm text-muted">
                {user.loginMethod || "Manus 帳戶"}
              </Text>
            </View>
          </View>

          {/* User Info */}
          <View className="gap-4">
            {/* Email */}
            {user.email && (
              <View className="bg-surface rounded-lg p-4 gap-2">
                <View className="flex-row items-center gap-2">
                  <MaterialIcons name="email" size={20} color={colors.primary} />
                  <Text className="text-sm text-muted">電子郵件</Text>
                </View>
                <Text className="text-base font-semibold text-foreground ml-8">
                  {user.email}
                </Text>
              </View>
            )}

            {/* Last Signed In */}
            <View className="bg-surface rounded-lg p-4 gap-2">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="schedule" size={20} color={colors.primary} />
                <Text className="text-sm text-muted">最後登入</Text>
              </View>
              <Text className="text-base font-semibold text-foreground ml-8">
                {new Date(user.lastSignedIn).toLocaleString("zh-TW")}
              </Text>
            </View>

            {/* User ID */}
            <View className="bg-surface rounded-lg p-4 gap-2">
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="badge" size={20} color={colors.primary} />
                <Text className="text-sm text-muted">會員 ID</Text>
              </View>
              <Text className="text-base font-semibold text-foreground ml-8">
                {user.id}
              </Text>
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
            <TouchableOpacity className="flex-row items-center justify-between bg-surface rounded-lg p-4">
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

            {/* Notifications */}
            <TouchableOpacity className="flex-row items-center justify-between bg-surface rounded-lg p-4">
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="notifications" size={20} color={colors.primary} />
                <Text className="font-semibold text-foreground">
                  通知設定
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.muted} />
            </TouchableOpacity>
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
