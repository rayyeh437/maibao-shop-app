import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { Carousel, type CarouselItem } from "@/components/carousel";
import { CategoryMenu, DEFAULT_CATEGORIES } from "@/components/category-menu";
import { useColors } from "@/hooks/use-colors";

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
  const colors = useColors();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const handleCarouselPress = () => {
    // 輪播圖片點擊時的操作
  };

  const handleProfilePress = () => {
    // TODO: 導向會員中心頁面
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header with Logo */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-border">
        <Image
          source={require("@/assets/images/icon.png")}
          style={{ width: 80, height: 80 }}
          resizeMode="contain"
        />
        {/* Profile Button */}
        <TouchableOpacity
          onPress={handleProfilePress}
          className="p-2"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialIcons name="account-circle" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          {/* Brand Tagline Section */}
          <View className="bg-gradient-to-r from-primary to-secondary px-6 py-3">
            <Text className="text-white text-center font-semibold text-sm">
              ⚡ 快速出貨 • 安心購物 • 貨到付款 ⚡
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
            <View className="gap-3">
              <Text className="text-2xl font-bold text-foreground">
                為什麼選擇 SIMENG？
              </Text>
              <View className="gap-3">
                {/* Feature 1 */}
                <View className="flex-row gap-4 items-start">
                  <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                    <MaterialIcons name="local-shipping" size={24} color="white" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground mb-1">
                      貨到付款
                    </Text>
                    <Text className="text-sm text-muted">
                      收到商品後再付款，安心又放心
                    </Text>
                  </View>
                </View>

                {/* Feature 2 */}
                <View className="flex-row gap-4 items-start">
                  <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                    <MaterialIcons name="local-fire-department" size={24} color="white" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground mb-1">
                      快速出貨
                    </Text>
                    <Text className="text-sm text-muted">
                      訂單快速處理，最快當日出貨
                    </Text>
                  </View>
                </View>

                {/* Feature 3 */}
                <View className="flex-row gap-4 items-start">
                  <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                    <MaterialIcons name="verified" size={24} color="white" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-foreground mb-1">
                      品質保證
                    </Text>
                    <Text className="text-sm text-muted">
                      精選商品，品質有保障
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Footer Section - Why Choose Us & Contact */}
            <View className="bg-gray-50 px-6 py-8 mt-8 gap-8">
              {/* Why Choose Us */}
              <View>
                <Text className="text-2xl font-bold text-foreground mb-6">為什麼選擇 SIMENG？</Text>
                <View className="gap-4">
                  {/* Reason 1 */}
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="speed" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">快速出貨</Text>
                      <Text className="text-sm text-muted">訂單快速處理，最快當日出貨</Text>
                    </View>
                  </View>

                  {/* Reason 2 */}
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="security" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">安心購物</Text>
                      <Text className="text-sm text-muted">安全的支付方式，保護您的隱私</Text>
                    </View>
                  </View>

                  {/* Reason 3 */}
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="payment" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">貨到付款</Text>
                      <Text className="text-sm text-muted">收到商品後再付款，安心又放心</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Contact Us */}
              <View className="border-t border-border pt-8">
                <Text className="text-2xl font-bold text-foreground mb-6">聯絡我們</Text>
                <View className="gap-4">
                  {/* Phone */}
                  <TouchableOpacity className="flex-row gap-4 items-center">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="phone" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">電話</Text>
                      <Text className="text-sm text-primary">請來電洽詢</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Email */}
                  <TouchableOpacity className="flex-row gap-4 items-center">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="email" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">電子郵件</Text>
                      <Text className="text-sm text-primary">請寄信洽詢</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Social Media */}
                  <TouchableOpacity className="flex-row gap-4 items-center">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="share" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">社群媒體</Text>
                      <Text className="text-sm text-primary">Facebook、Instagram、LINE</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
