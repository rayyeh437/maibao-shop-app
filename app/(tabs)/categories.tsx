import { ScrollView, Text, View, TouchableOpacity, FlatList } from "react-native";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import { CategoryMenu, DEFAULT_CATEGORIES } from "@/components/category-menu";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

/**
 * Categories Screen - 商品分類頁面
 *
 * 顯示不同分類的商品列表
 */

interface Product {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  image?: string;
  rating?: number;
  badge?: string;
}

const MOCK_PRODUCTS: Product[] = [
  { id: "1", title: "商品 A", price: 299, originalPrice: 399, rating: 4.5, badge: "新品" },
  { id: "2", title: "商品 B", price: 399, rating: 4.2 },
  { id: "3", title: "商品 C", price: 199, originalPrice: 299, rating: 4.8, badge: "優惠" },
  { id: "4", title: "商品 D", price: 499, rating: 4.0 },
  { id: "5", title: "商品 E", price: 599, rating: 4.6 },
  { id: "6", title: "商品 F", price: 249, originalPrice: 349, rating: 4.3, badge: "限時" },
];

export default function CategoriesScreen() {
  const colors = useColors();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    // TODO: 根據分類載入不同商品
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-surface border-b border-border px-6 py-4">
        <Text className="text-2xl font-bold text-foreground">商品分類</Text>
      </View>

      {/* Category Menu */}
      <CategoryMenu
        categories={DEFAULT_CATEGORIES}
        selectedCategory={selectedCategory}
        onCategorySelect={handleCategorySelect}
      />

      {/* Products Grid */}
      <FlatList
        data={MOCK_PRODUCTS}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={({ item }) => (
          <TouchableOpacity className="flex-1 m-2 bg-surface rounded-lg overflow-hidden border border-border">
            {/* Product Image */}
            <View className="w-full aspect-square bg-border items-center justify-center relative">
              <MaterialIcons name="image" size={40} color={colors.muted} />
              {item.badge && (
                <View className="absolute top-2 right-2 bg-primary px-2 py-1 rounded">
                  <Text className="text-white text-xs font-bold">{item.badge}</Text>
                </View>
              )}
            </View>

            {/* Product Info */}
            <View className="p-3 gap-2">
              <Text className="text-sm font-semibold text-foreground line-clamp-2">
                {item.title}
              </Text>

              {/* Rating */}
              {item.rating && (
                <View className="flex-row items-center gap-1">
                  <MaterialIcons name="star" size={12} color="#FFA500" />
                  <Text className="text-xs text-muted">{item.rating}</Text>
                </View>
              )}

              {/* Price */}
              <View className="flex-row items-center gap-2">
                <Text className="text-base font-bold text-primary">NT${item.price}</Text>
                {item.originalPrice && (
                  <Text className="text-xs text-muted line-through">
                    NT${item.originalPrice}
                  </Text>
                )}
              </View>

              {/* Add to Cart Button */}
              <TouchableOpacity className="bg-primary rounded-lg py-2 items-center mt-2">
                <Text className="text-white text-xs font-semibold">加入購物車</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </ScreenContainer>
  );
}
