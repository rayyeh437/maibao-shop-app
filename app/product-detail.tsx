import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Image, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as WebBrowser from "expo-web-browser";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { SHARE_OPTIONS, type ShareableProduct } from "@/lib/social-share";

// 商品數據
const PRODUCTS_DATA: Record<string, any> = {
  "1": {
    id: "1",
    name: "限定版精靈寶可夢卡牌盒",
    category: "預購商品",
    price: 1299,
    rating: 4.8,
    reviews: 156,
    description:
      "這是一個限定版的精靈寶可夢卡牌收藏盒，包含獨家卡牌和精美包裝。適合收藏家和寶可夢愛好者。",
    details: [
      "包含 10 張獨家卡牌",
      "精美禮盒包裝",
      "官方授權產品",
      "限量 500 套",
      "預計 2026 年 7 月到貨",
    ],
    shopUrl: "https://myship.7-11.com.tw/general/detail/GM2511178467088",
    relatedProducts: ["2", "3"],
  },
  "2": {
    id: "2",
    name: "特別版寶可夢公仔套組",
    category: "收藏品",
    price: 899,
    rating: 4.6,
    reviews: 89,
    description:
      "精緻的寶可夢公仔套組，包含 6 個不同角色的公仔。每個公仔都經過精心設計和製作。",
    details: [
      "包含 6 個公仔",
      "高品質塑膠材質",
      "適合展示和收藏",
      "官方正版授權",
      "現貨供應",
    ],
    shopUrl: "https://myship.7-11.com.tw/general/detail/GM2511178467088",
    relatedProducts: ["1", "3"],
  },
  "3": {
    id: "3",
    name: "寶可夢卡牌收藏冊",
    category: "周邊商品",
    price: 599,
    rating: 4.7,
    reviews: 234,
    description:
      "高質量的寶可夢卡牌收藏冊，可容納 200 張卡牌。採用防水防塵設計。",
    details: [
      "容量 200 張卡牌",
      "防水防塵設計",
      "精美封面設計",
      "多色可選",
      "現貨供應",
    ],
    shopUrl: "https://myship.7-11.com.tw/general/detail/GM2511178467088",
    relatedProducts: ["1", "2"],
  },
};

export default function ProductDetailScreen() {
  const router = useRouter();
  const colors = useColors();
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const [isFavorited, setIsFavorited] = useState(false);

  const product = productId ? PRODUCTS_DATA[productId] : null;

  if (!product) {
    return (
      <ScreenContainer className="flex-1 items-center justify-center">
        <Text className="text-lg text-foreground">商品未找到</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          className="mt-4 px-4 py-2 bg-primary rounded-lg"
        >
          <Text className="text-white font-semibold">返回</Text>
        </TouchableOpacity>
      </ScreenContainer>
    );
  }

  const relatedProducts = product.relatedProducts
    .map((id: string) => PRODUCTS_DATA[id])
    .filter(Boolean);

  const handleBuyNow = async () => {
    await WebBrowser.openBrowserAsync(product.shopUrl);
  };

  const handleShare = async (shareOption: typeof SHARE_OPTIONS[0]) => {
    const shareableProduct: ShareableProduct = {
      id: product.id,
      name: product.name,
      price: product.price,
      description: product.description,
    };

    const url = shareOption.getUrl(shareableProduct);
    
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("分享失敗", `無法打開 ${shareOption.name}，請稍後再試。`);
    }
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-border">
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground flex-1 ml-4">
          商品詳情
        </Text>
        <TouchableOpacity
          onPress={() => setIsFavorited(!isFavorited)}
          className="p-2"
        >
          <MaterialIcons
            name={isFavorited ? "favorite" : "favorite-border"}
            size={24}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        {/* Product Image */}
        <View className="bg-background py-6 items-center">
          <View className="w-48 h-48 bg-surface rounded-lg items-center justify-center">
            <MaterialIcons name="shopping-bag" size={80} color={colors.muted} />
          </View>
        </View>

        {/* Product Info */}
        <View className="px-6 py-4 gap-3">
          {/* Category Badge */}
          <View className="flex-row items-center gap-2">
            <View className="bg-primary px-3 py-1 rounded-full">
              <Text className="text-white text-xs font-semibold">
                {product.category}
              </Text>
            </View>
          </View>

          {/* Product Name */}
          <Text className="text-2xl font-bold text-foreground">
            {product.name}
          </Text>

          {/* Rating */}
          <View className="flex-row items-center gap-2">
            <View className="flex-row items-center">
              {[...Array(5)].map((_, i) => (
                <MaterialIcons
                  key={i}
                  name={i < Math.floor(product.rating) ? "star" : "star-border"}
                  size={16}
                  color={colors.primary}
                />
              ))}
            </View>
            <Text className="text-sm text-muted">
              {product.rating} ({product.reviews} 評論)
            </Text>
          </View>

          {/* Price */}
          <Text className="text-3xl font-bold text-primary">
            NT${product.price.toLocaleString()}
          </Text>

          {/* Description */}
          <View className="mt-2">
            <Text className="text-sm font-semibold text-foreground mb-2">
              商品描述
            </Text>
            <Text className="text-sm text-muted leading-relaxed">
              {product.description}
            </Text>
          </View>

          {/* Details */}
          <View className="mt-4">
            <Text className="text-sm font-semibold text-foreground mb-2">
              商品特色
            </Text>
            {product.details.map((detail: string, index: number) => (
              <View key={index} className="flex-row items-start gap-2 mb-2">
                <MaterialIcons
                  name="check-circle"
                  size={16}
                  color={colors.primary}
                  style={{ marginTop: 2 }}
                />
                <Text className="text-sm text-muted flex-1">{detail}</Text>
              </View>
            ))}
          </View>

          {/* Action Buttons */}
          <View className="mt-6 gap-3">
            <TouchableOpacity
              onPress={handleBuyNow}
              className="bg-primary rounded-lg py-3 items-center"
            >
              <Text className="text-white font-bold text-base">前往購買</Text>
            </TouchableOpacity>
            <TouchableOpacity className="border border-primary rounded-lg py-3 items-center">
              <Text className="text-primary font-bold text-base">
                加入預購購物車
              </Text>
            </TouchableOpacity>
          </View>

          {/* Social Share Section */}
          <View className="mt-8 border-t border-border pt-6">
            <Text className="text-lg font-bold text-foreground mb-4">
              分享商品
            </Text>
            <View className="flex-row gap-3 justify-center">
              {SHARE_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => handleShare(option)}
                  className="flex-1 max-w-[30%] items-center gap-2 py-3 px-2 rounded-lg border border-border active:bg-surface"
                >
                  <View
                    className="w-12 h-12 rounded-full items-center justify-center"
                    style={{ backgroundColor: option.color }}
                  >
                    <MaterialIcons name={option.icon as any} size={24} color="white" />
                  </View>
                  <Text className="text-xs font-semibold text-foreground text-center">
                    {option.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <View className="mt-8 mb-4">
              <Text className="text-lg font-bold text-foreground mb-3">
                相關推薦商品
              </Text>
              {relatedProducts.map((relatedProduct: any) => (
                <TouchableOpacity
                  key={relatedProduct.id}
                  onPress={() =>
                    router.push({
                      pathname: "/product-detail",
                      params: { productId: relatedProduct.id },
                    })
                  }
                  className="bg-surface rounded-lg p-3 mb-3 flex-row gap-3 border border-border"
                >
                  <View className="w-16 h-16 bg-background rounded-lg items-center justify-center">
                    <MaterialIcons
                      name="shopping-bag"
                      size={32}
                      color={colors.muted}
                    />
                  </View>
                  <View className="flex-1 justify-center">
                    <Text className="text-sm font-semibold text-foreground">
                      {relatedProduct.name}
                    </Text>
                    <Text className="text-xs text-muted mt-1">
                      {relatedProduct.category}
                    </Text>
                    <Text className="text-sm font-bold text-primary mt-1">
                      NT${relatedProduct.price.toLocaleString()}
                    </Text>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color={colors.muted}
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
