import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { Carousel, type CarouselItem } from "@/components/carousel";
import { Header } from "@/components/header";
import { CategoryMenu, DEFAULT_CATEGORIES } from "@/components/category-menu";

// 輪播圖片數據 - 可替換為您的實際圖片
const CAROUSEL_ITEMS: CarouselItem[] = [
  {
    id: "1",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=300&fit=crop",
    title: "新品上市",
  },
  {
    id: "2",
    imageUrl:
      "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&h=300&fit=crop",
    title: "特價優惠",
  },
  {
    id: "3",
    imageUrl:
      "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&h=300&fit=crop",
    title: "限時活動",
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const handleCarouselPress = () => {
    router.push("/(tabs)/shop" as any);
  };

  const handleSearch = (query: string) => {
    router.push(`/(tabs)/search?query=${encodeURIComponent(query)}` as any);
  };

  const handleProfilePress = () => {
    router.push("/(tabs)/profile" as any);
  };

  const handleCartPress = () => {
    // TODO: 導向購物車頁面
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <Header
        onSearch={handleSearch}
        onProfilePress={handleProfilePress}
        onCartPress={handleCartPress}
      />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          {/* Brand Tagline Section */}
          <View className="bg-gradient-to-r from-primary to-secondary px-6 py-3">
            <Text className="text-white text-center font-semibold text-sm">
              ⚡ 快速出貨 • 安心購物 • 貨到付款 ⚡
            </Text>
          </View>

          {/* Logo and Hero Section */}
          <View className="bg-white px-6 pt-8 pb-6 items-center gap-3">
            <Image
              source={require("@/assets/images/icon.png")}
              style={{ width: 120, height: 120 }}
              resizeMode="contain"
            />
            <Text className="text-lg text-foreground text-center font-semibold">
              夢開始的地方
            </Text>
          </View>

          {/* Carousel Section */}
          <View className="bg-background py-2">
            <Carousel
              items={CAROUSEL_ITEMS}
              autoPlay={true}
              autoPlayInterval={5000}
              height={200}
              onItemPress={handleCarouselPress}
            />
          </View>

          {/* Category Menu */}
          <CategoryMenu
            categories={DEFAULT_CATEGORIES}
            selectedCategory={selectedCategory}
            onCategorySelect={setSelectedCategory}
          />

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
