import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, Image, Dimensions, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import Svg, { Path } from "react-native-svg";

import { ScreenContainer } from "@/components/screen-container";
import { Carousel, type CarouselItem } from "@/components/carousel";
import { CategoryMenu, DEFAULT_CATEGORIES } from "@/components/category-menu";
import { useColors } from "@/hooks/use-colors";
import { useAuthSession } from "@/hooks/use-auth-session";
import { SOCIAL_MEDIA_LINKS } from "@/constants/const";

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
        {/* Logo centered */}
        <View className="items-center">
          <Image
            source={require("@/assets/images/logo-full.png")}
            style={{ width: 70, height: 70 }}
            resizeMode="contain"
          />
        </View>
        {/* Search Bar + Profile Icon in same row */}
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            onPress={() => router.push("/product-search")}
            className="flex-1 flex-row items-center bg-surface border border-border rounded-lg px-3 py-2"
          >
            <MaterialIcons name="search" size={20} color={colors.muted} />
            <Text className="flex-1 text-muted ml-2">搜尋商品...</Text>
            <MaterialIcons name="tune" size={20} color={colors.muted} />
          </TouchableOpacity>
          {/* Profile Button */}
          <TouchableOpacity
            onPress={handleProfilePress}
            className="p-2"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons name="account-circle" size={32} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1">
          <View className="bg-gradient-to-r from-primary to-secondary px-6 py-4 gap-2">
            <Text className="text-primary text-center text-xs italic font-bold">
              ⚡ 夢開始的地方 ⚡
            </Text>
          </View>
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

          <View className="px-6 py-8 gap-6">
            <View className="gap-3">
              <Text className="text-lg font-bold text-foreground">精選商品</Text>
              <View className="gap-3">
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

            <View className="bg-gray-50 px-6 py-8 mt-8 gap-8">
              <View>
                <View className="flex-row items-center mb-6">
                  <Text className="text-2xl font-bold text-foreground">為什麼選擇 </Text>
                  <Image
                    source={require("@/assets/images/simeng-text.png")}
                    style={{ width: 100, height: 28 }}
                    resizeMode="contain"
                  />
                  <Text className="text-2xl font-bold text-foreground">？</Text>
                </View>
                <View className="gap-4">
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="speed" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">積極效率</Text>
                      <Text className="text-sm text-muted">快速出貨、服務周到</Text>
                    </View>
                  </View>
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="payment" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">安心購物</Text>
                      <Text className="text-sm text-muted">貨源保證、安全交易</Text>
                    </View>
                  </View>
                  <View className="flex-row gap-4 items-start">
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="security" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground mb-1">預購保障</Text>
                      <Text className="text-sm text-muted">優惠價格、保證發貨</Text>
                    </View>
                  </View>
                </View>
              </View>

              <View className="border-t border-border pt-8">
                <Text className="text-2xl font-bold text-foreground mb-6">聯絡我們</Text>
                <View className="gap-4">
                  <TouchableOpacity className="flex-row gap-4 items-center" onPress={() => WebBrowser.openBrowserAsync("https://lin.ee/WAZ74tV")}>
                    <View className="w-12 h-12 bg-[#06C755] rounded-full items-center justify-center flex-shrink-0">
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="white">
                        <Path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
                      </Svg>
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">官方 LINE 客服</Text>
                      <Text className="text-sm text-primary">點擊加入好友諮詢</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row gap-4 items-center" onPress={() => WebBrowser.openBrowserAsync("mailto:simengco@gmail.com")}>
                    <View className="w-12 h-12 bg-primary rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="email" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">電子郵件</Text>
                      <Text className="text-sm text-primary">simengco@gmail.com</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row gap-4 items-center" onPress={() => WebBrowser.openBrowserAsync(SOCIAL_MEDIA_LINKS.instagram)}>
                    <View className="w-12 h-12 bg-gradient-to-br from-[#833AB4] to-[#FD1D1D] rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="photo-camera" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">Instagram</Text>
                      <Text className="text-sm text-primary">@simengco</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row gap-4 items-center" onPress={() => WebBrowser.openBrowserAsync(SOCIAL_MEDIA_LINKS.facebook)}>
                    <View className="w-12 h-12 bg-[#1877F2] rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="people" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">Facebook</Text>
                      <Text className="text-sm text-primary">SIMENG</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity className="flex-row gap-4 items-center" onPress={() => WebBrowser.openBrowserAsync(SOCIAL_MEDIA_LINKS.threads)}>
                    <View className="w-12 h-12 bg-foreground rounded-full items-center justify-center flex-shrink-0">
                      <MaterialIcons name="forum" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold text-foreground">Threads</Text>
                      <Text className="text-sm text-primary">@simengco</Text>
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
