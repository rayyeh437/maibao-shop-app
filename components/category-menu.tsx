import React from "react";
import { View, ScrollView, TouchableOpacity, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

export interface Category {
  id: string;
  name: string;
  icon: string;
  color?: string;
}

interface CategoryMenuProps {
  categories: Category[];
  selectedCategory?: string;
  onCategorySelect?: (categoryId: string) => void;
}

// 預設商品分類
export const DEFAULT_CATEGORIES: Category[] = [
  { id: "all", name: "全部商品", icon: "apps" },
  { id: "new", name: "新品上市", icon: "new-releases" },
  { id: "hot", name: "熱銷排行", icon: "local-fire-department" },
  { id: "sale", name: "限時優惠", icon: "local-offer" },
  { id: "featured", name: "精選推薦", icon: "star" },
  { id: "preorder", name: "預購商品", icon: "schedule" },
  { id: "accessories", name: "周邊商品", icon: "shopping-bag" },
  { id: "collectibles", name: "收藏品", icon: "collections" },
  { id: "apparel", name: "服飾", icon: "checkroom" },
];

/**
 * Category Menu Component - 商品分類選單
 *
 * 水平滑動的分類選單，支援選擇與篩選
 */
export function CategoryMenu({
  categories = DEFAULT_CATEGORIES,
  selectedCategory = "all",
  onCategorySelect,
}: CategoryMenuProps) {
  const colors = useColors();

  return (
    <View className="bg-background border-b border-border">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 8 }}
      >
        {categories.map((category) => {
          const isSelected = selectedCategory === category.id;

          return (
            <TouchableOpacity
              key={category.id}
              onPress={() => onCategorySelect?.(category.id)}
              className={`px-4 py-2 rounded-full border flex-row items-center gap-2 ${
                isSelected
                  ? "bg-primary border-primary"
                  : "bg-surface border-border"
              }`}
            >
              <MaterialIcons
                name={category.icon as any}
                size={16}
                color={isSelected ? "white" : colors.primary}
              />
              <Text
                className={`font-semibold text-sm ${
                  isSelected ? "text-white" : "text-foreground"
                }`}
              >
                {category.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
