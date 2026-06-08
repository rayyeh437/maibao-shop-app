import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, Image, Dimensions, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { Carousel, type CarouselItem } from "@/components/carousel";
import { CategoryMenu, DEFAULT_CATEGORIES } from "@/components/category-menu";
import { useColors } from "@/hooks/use-colors";
import { useAuthSession } from "@/hooks/use-auth-session";

// 輪播圖片數據 - 寶可夢 30 週年慶典商品
const CAROUSEL_ITEMS: CarouselItem[] = [
  {
    id: "1",
    imageUrl: require("@/assets/images/carousel-1.jpg"),
    title: "寶可夢卡牌盒",
  },
  {
    id: "2",
    imageUrl: require("@/assets/images/carousel-2.jpg"),
    title: "寶可夢收藏盒",
  },
  {
    id: "3",
    imageUrl: require("@/assets/images/carousel-3.webp"),
    title: "寶可夢卡牌",
  },
];

export default function HomeScreen() {
  const router = useRouter();
  const colors = useColors();
  const { session, loading, isAuthenticated } = useAuthSession();
  const [selectedCategory, setSelectedCategory] = useState("all");
  
  // 檢查登入狀態 - 只在 loading 完成後檢查
  useEffect(() => {
    console.log("[HomeScreen] useEffect triggered, loading:", loading, "isAuthenticated:", isAuthenticated);
    
    // 只在 loading 完成後才進行重定向
    if (!loading && !isAuthenticated) {
      console.log("[HomeScreen] Not authenticated, redirecting to login");
      router.replace("/login");
    }
  }, [loading, isAuthenticated, router]);

  // 根據螢幕尺寸計算輪播高度
  const screenWidth = Dimensions.get("window").width;
  const screenHeight = Dimensions.get("window").height;
  // 輪播高度 = 螢幕寬度 * 0.6，確保圖片完整顯示且不超過螢幕高度的 40%
  const carouselHeight = Math.min(screenWidth * 0.6, screenHeight * 0.4);

  const handleCarouselPress = () => {
    // 輪播圖片點擊時的操作
  };

  const handleProfilePress = () => {
    router.push("/profile");
  };

  const handleBuyProduct = async (productName: string) => {
    // 導向賣貨便賣場
    // 可以依據商品類別設定不同的賣場 URL
    const shopUrl = "https://myship.7-11.com.tw/general/detail/GM2511178467088";
    await WebBrowser.openBrowserAsync(shopUrl);
  };

  const handleAddToCart = async (productName: string) => {
    // 觸發觸覺反饋
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // 顯示加入購物車提示
    Alert.alert(
      "已加入預購購物車",
      `${productName} 已成功加入預購購物車`,
      [
        {
          text: "繼續購物",
          onPress: () => {},
          style: "default",
        },
        {
          text: "查看購物車",
          onPress: () => router.push("/(tabs)/cart"),
          style: "default",
        },
      ]
    );
  };

  // 如果正在加載會話，顯示加載指示器
  if (loading) {
    console.log("[HomeScreen] Still loading, showing spinner");
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  // 如果未登入，不顯示內容（會重定向）
  if (!isAuthenticated) {
    console.log("[HomeScreen] Not authenticated, showing spinner before redirect");
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  // 已登入，顯示首頁內容
  console.log("[HomeScreen] Authenticated, showing home content");

  return (
    <ScreenContainer className="p-0">
      {/* Header with Logo */}
      <View className="bg-white px-4 py-3 border-b border-border gap-3">
        <View className="flex-row items-center justify-between">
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
        {/* Search Bar */}
        <TouchableOpacity
          onPress={() => router.push("/product-search")}
          className="flex-row items-center bg-surface border border-border rounded-lg px-3 py-2"
        >
          <MaterialIcons name="search" size={20} color={colors.muted} />
          <Text className="flex-1 text-muted ml-2">搜尋商品...</Text>
          <MaterialIcons name="tune" size={20} color={colors.muted} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          {/* Brand Tagline Section */}
          <View className="bg-gradient-to-r from-primary to-secondary px-6 py-4 gap-2">
            <Text className="text-primary text-center text-xs italic font-bold">
              ⚡ 夢開始的地方 ⚡
            </Text>
          </View>

          {/* Carousel Section */}
          <View className="bg-background py-2">
            <Carousel
              items={CAROUSEL_ITEMS}
              autoPlay={true}
              autoPlayInterval={5000}
              height={carouselHeight}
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
            {/* Featured Products Section with Wishlist */}
            <View className="gap-3">
              <Text className="text-lg font-bold text-foreground">精選商品</Text>
              <View className="gap-3">
                {/* Product Card 1 - Preorder */}
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/product-detail",
                      params: { productId: "1" },
                    })
                  }
                  className="bg-surface rounded-lg p-4 border border-border gap-3"
                >
                  <View className="flex-row gap-3">
                    <View className="w-20 h-20 bg-background rounded-lg items-center justify-center">
                      <MaterialIcons name="shopping-bag" size={40} color={colors.muted} />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground text-sm">限定版精靈寶可夢卡牌盒</Text>
                      <Text className="text-xs text-muted mt-1">預購商品</Text>
                      <Text className="text-sm text-primary font-bold mt-2">NT$1,299</Text>
                    </View>
                    <TouchableOpacity className="p-2">
                      <MaterialIcons name="favorite-border" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleAddToCart("限定版精靈寶可夢卡牌盒")}
                    className="bg-primary rounded-lg py-2 items-center"
                  >
                    <Text className="text-white font-semibold text-sm">加入預購購物車</Text>
                  </TouchableOpacity>
                </TouchableOpacity>

                {/* Product Card 2 - Regular Product */}
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/product-detail",
                      params: { productId: "2" },
                    })
                  }
                  className="bg-surface rounded-lg p-4 border border-border gap-3"
                >
                  <View className="flex-row gap-3">
                    <View className="w-20 h-20 bg-background rounded-lg items-center justify-center">
                      <MaterialIcons name="shopping-bag" size={40} color={colors.muted} />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground text-sm">特別版寶可夢公仔套組</Text>
                      <Text className="text-xs text-muted mt-1">收藏品</Text>
                      <Text className="text-sm text-primary font-bold mt-2">NT$899</Text>
                    </View>
                    <TouchableOpacity className="p-2">
                      <MaterialIcons name="favorite" size={24} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleBuyProduct("特別版寶可夢公仔套組")}
                    className="bg-primary rounded-lg py-2 items-center"
                  >
                    <Text className="text-white font-semibold text-sm">前往購買</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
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
