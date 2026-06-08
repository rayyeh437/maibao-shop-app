import { ScrollView, Text, View, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScreenContainer className="p-0">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          {/* Hero Section with Logo */}
          <View className="bg-gradient-to-b from-primary to-secondary px-6 pt-8 pb-12 items-center gap-4">
            <Image
              source={require("@/assets/images/company-logo.png")}
              style={{ width: 120, height: 120 }}
              resizeMode="contain"
            />
            <Text className="text-3xl font-bold text-white text-center">SIMENG</Text>
            <Text className="text-base text-white text-center opacity-90">
              快速、安全、便利的線上購物平台
            </Text>
          </View>

          {/* Main Content */}
          <View className="px-6 py-8 gap-6">
            {/* Features Section */}
            <View className="gap-4">
              <Text className="text-2xl font-bold text-foreground">為什麼選擇 SIMENG？</Text>

              {/* Feature Card 1 */}
              <View className="bg-surface rounded-2xl p-5 border border-border gap-3">
                <View className="flex-row items-center gap-3">
                  <View className="w-10 h-10 rounded-full bg-primary items-center justify-center">
                    <Text className="text-white text-lg font-bold">✓</Text>
                  </View>
                  <Text className="text-lg font-semibold text-foreground flex-1">貨到付款</Text>
                </View>
                <Text className="text-sm text-muted ml-13">
                  收到商品後再付款，安全又放心
                </Text>
              </View>

              {/* Feature Card 2 */}
              <View className="bg-surface rounded-2xl p-5 border border-border gap-3">
                <View className="flex-row items-center gap-3">
                  <View className="w-10 h-10 rounded-full bg-primary items-center justify-center">
                    <Text className="text-white text-lg font-bold">⚡</Text>
                  </View>
                  <Text className="text-lg font-semibold text-foreground flex-1">超低運費</Text>
                </View>
                <Text className="text-sm text-muted ml-13">
                  7-11 店到店運費只要 35 元起
                </Text>
              </View>

              {/* Feature Card 3 */}
              <View className="bg-surface rounded-2xl p-5 border border-border gap-3">
                <View className="flex-row items-center gap-3">
                  <View className="w-10 h-10 rounded-full bg-primary items-center justify-center">
                    <Text className="text-white text-lg font-bold">🛡</Text>
                  </View>
                  <Text className="text-lg font-semibold text-foreground flex-1">安全交易</Text>
                </View>
                <Text className="text-sm text-muted ml-13">
                  7-11 賣貨便平台保障，交易有保障
                </Text>
              </View>
            </View>

            {/* CTA Button */}
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/shop" as any)}
              className="bg-gradient-to-r from-primary to-secondary rounded-2xl py-4 items-center active:opacity-80"
            >
              <Text className="text-white font-bold text-lg">立即購物</Text>
            </TouchableOpacity>

            {/* Info Section */}
            <View className="bg-surface rounded-2xl p-5 border border-border gap-3">
              <Text className="text-base font-semibold text-foreground">💡 小提示</Text>
              <Text className="text-sm text-muted leading-relaxed">
                登入帳戶可以查看訂單狀態、接收推播通知，以及管理您的個人資訊。
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
