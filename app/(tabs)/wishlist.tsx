import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image?: string;
  addedDate: string;
}

export default function WishlistScreen() {
  const router = useRouter();
  const colors = useColors();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([
    {
      id: "1",
      name: "限定版精靈寶可夢卡牌盒",
      price: 1299,
      category: "預購商品",
      addedDate: "2026-06-05",
    },
    {
      id: "2",
      name: "特別版寶可夢公仔套組",
      price: 899,
      category: "收藏品",
      addedDate: "2026-06-03",
    },
    {
      id: "3",
      name: "寶可夢周邊商品套組",
      price: 599,
      category: "周邊商品",
      addedDate: "2026-06-01",
    },
  ]);

  const isEmpty = wishlistItems.length === 0;

  const handleRemoveItem = (id: string) => {
    setWishlistItems(wishlistItems.filter((item) => item.id !== id));
  };

  const handleAddToCart = async (item: WishlistItem) => {
    // 觸發觸覺反饋
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // 顯示加入購物車提示
    Alert.alert(
      "已加入預購購物車",
      `${item.name} 已成功加入預購購物車`,
      [
        {
          text: "繼續造物",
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

  const renderWishlistItem = ({ item }: { item: WishlistItem }) => (
    <View className="bg-surface rounded-lg p-4 border border-border gap-3 mb-3">
      {/* Product Header */}
      <View className="flex-row gap-3">
        {/* Product Image */}
        <View className="w-20 h-20 bg-background rounded-lg items-center justify-center">
          <MaterialIcons name="shopping-bag" size={40} color={colors.muted} />
        </View>

        {/* Product Info */}
        <View className="flex-1">
          <Text className="font-semibold text-foreground text-sm" numberOfLines={2}>
            {item.name}
          </Text>
          <Text className="text-xs text-muted mt-1">{item.category}</Text>
          <Text className="text-sm text-primary font-bold mt-2">
            NT${item.price}
          </Text>
        </View>

        {/* Remove Button */}
        <TouchableOpacity
          onPress={() => handleRemoveItem(item.id)}
          className="p-2"
        >
          <MaterialIcons name="close" size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      {/* Added Date */}
      <View className="flex-row items-center gap-1 text-xs">
        <MaterialIcons name="calendar-today" size={12} color={colors.muted} />
        <Text className="text-xs text-muted">
          加入於 {new Date(item.addedDate).toLocaleDateString("zh-TW")}
        </Text>
      </View>

      {/* Action Buttons */}
      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={() => handleAddToCart(item)}
          className="flex-1 bg-primary rounded-lg py-2 items-center"
        >
          <Text className="text-white font-semibold text-sm">
            加入預購購物車
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <View className="gap-1">
          <Text className="text-xl font-bold text-foreground">願望清單</Text>
          <Text className="text-xs text-muted">
            {isEmpty ? "0" : wishlistItems.length} 項商品
          </Text>
        </View>
      </View>

      {isEmpty ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <MaterialIcons name="favorite-border" size={64} color={colors.muted} />
            <Text className="text-lg font-semibold text-foreground text-center">
              願望清單是空的
            </Text>
            <Text className="text-sm text-muted text-center">
              將喜歡的商品新增到願望清單，隨時查看和預購
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/")}
              className="bg-primary rounded-lg px-6 py-3 mt-4"
            >
              <Text className="text-white font-bold">探索商品</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={wishlistItems}
          renderItem={renderWishlistItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          scrollEnabled={true}
        />
      )}
    </ScreenContainer>
  );
}
