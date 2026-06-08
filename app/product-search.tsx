import React, { useState, useCallback } from "react";
import {
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Image,
  Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useQuery } from "@tanstack/react-query";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Product {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  price: number;
  originalPrice: number | null;
  image: string | null;
  stock: number;
  isFeatured: number;
}

interface Category {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
}

const SORT_OPTIONS = [
  { label: "最新", value: "newest" },
  { label: "價格低到高", value: "price-low" },
  { label: "價格高到低", value: "price-high" },
  { label: "推薦", value: "featured" },
];

const PRICE_RANGES = [
  { label: "全部", min: undefined, max: undefined },
  { label: "$0-$500", min: 0, max: 500 },
  { label: "$500-$1000", min: 500, max: 1000 },
  { label: "$1000-$2000", min: 1000, max: 2000 },
  { label: "$2000+", min: 2000, max: undefined },
];

export default function ProductSearchScreen() {
  const router = useRouter();
  const colors = useColors();
  const screenWidth = Dimensions.get("window").width;
  const columnCount = 2;
  const itemWidth = (screenWidth - 24) / columnCount - 8;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [selectedPriceRange, setSelectedPriceRange] = useState(0);
  const [selectedSort, setSelectedSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  // 獲取分類
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      return await trpc.products.categories.query();
    },
  });

  // 搜尋商品
  const { data, isLoading, refetch, isFetchingNextPage } = useQuery({
    queryKey: ["products-search", searchQuery, selectedCategory, selectedPriceRange, selectedSort, page],
    queryFn: async () => {
      const priceRange = PRICE_RANGES[selectedPriceRange];
      return await trpc.products.search.query({
        query: searchQuery,
        categoryId: selectedCategory,
        minPrice: priceRange.min,
        maxPrice: priceRange.max,
        sortBy: selectedSort as any,
        page,
        pageSize: 20,
      });
    },
  });

  // 當新數據到達時，合併到列表中
  React.useEffect(() => {
    if (data?.products) {
      if (page === 1) {
        setAllProducts(data.products);
      } else {
        setAllProducts((prev) => [...prev, ...data.products]);
      }
    }
  }, [data, page]);

  const handleSearch = useCallback(() => {
    setPage(1);
    setAllProducts([]);
    refetch();
  }, [refetch]);

  const handleCategorySelect = (categoryId: number | undefined) => {
    setSelectedCategory(categoryId);
    setPage(1);
    setAllProducts([]);
  };

  const handleLoadMore = useCallback(() => {
    if (data?.pagination && page < data.pagination.totalPages) {
      setPage((prev) => prev + 1);
    }
  }, [data?.pagination, page]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory(undefined);
    setSelectedPriceRange(0);
    setSelectedSort("newest");
    setPage(1);
    setAllProducts([]);
  };

  const renderProductCard = ({ item }: { item: Product }) => {
    const discount = item.originalPrice
      ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
      : 0;

    return (
      <TouchableOpacity
        onPress={() => router.push(`/product-detail/${item.id}`)}
        className="mb-4 bg-surface rounded-lg overflow-hidden border border-border"
        style={{ width: itemWidth }}
      >
        {/* Product Image */}
        <View className="bg-gray-200 relative" style={{ height: itemWidth }}>
          {item.image ? (
            <Image
              source={{ uri: item.image }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          ) : (
            <View className="flex-1 items-center justify-center bg-gray-300">
              <MaterialIcons name="image" size={32} color={colors.muted} />
            </View>
          )}

          {/* Discount Badge */}
          {discount > 0 && (
            <View className="absolute top-2 right-2 bg-error rounded px-2 py-1">
              <Text className="text-xs font-bold text-white">-{discount}%</Text>
            </View>
          )}

          {/* Stock Badge */}
          {item.stock === 0 && (
            <View className="absolute inset-0 bg-black/50 items-center justify-center">
              <Text className="text-white font-bold">缺貨</Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View className="p-3">
          <Text className="text-sm font-semibold text-foreground line-clamp-2 mb-2">
            {item.name}
          </Text>

          {/* Price */}
          <View className="flex-row items-baseline gap-2">
            <Text className="text-base font-bold text-primary">
              ${item.price.toFixed(0)}
            </Text>
            {item.originalPrice && item.originalPrice > item.price && (
              <Text className="text-xs text-muted line-through">
                ${item.originalPrice.toFixed(0)}
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <View className="flex-row items-center gap-2 mb-3">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground flex-1">
            商品搜尋
          </Text>
          <TouchableOpacity onPress={() => setShowFilters(!showFilters)} className="p-2">
            <MaterialIcons name="tune" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center bg-surface border border-border rounded-lg px-3">
            <MaterialIcons name="search" size={20} color={colors.muted} />
            <TextInput
              placeholder="搜尋商品..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              placeholderTextColor={colors.muted}
              className="flex-1 px-2 py-2 text-foreground"
              returnKeyType="search"
            />
          </View>
          <TouchableOpacity onPress={handleSearch} className="p-2">
            <MaterialIcons name="arrow-forward" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filters Panel */}
      {showFilters && (
        <ScrollView className="bg-surface border-b border-border px-4 py-4" horizontal={false}>
          {/* Categories */}
          <View className="mb-4">
            <Text className="text-sm font-bold text-foreground mb-2">分類</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
              <TouchableOpacity
                onPress={() => handleCategorySelect(undefined)}
                className={`px-3 py-2 rounded-full ${
                  selectedCategory === undefined
                    ? "bg-primary"
                    : "bg-background border border-border"
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    selectedCategory === undefined ? "text-white" : "text-foreground"
                  }`}
                >
                  全部
                </Text>
              </TouchableOpacity>
              {categories?.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => handleCategorySelect(cat.id)}
                  className={`px-3 py-2 rounded-full ${
                    selectedCategory === cat.id
                      ? "bg-primary"
                      : "bg-background border border-border"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      selectedCategory === cat.id ? "text-white" : "text-foreground"
                    }`}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Price Range */}
          <View className="mb-4">
            <Text className="text-sm font-bold text-foreground mb-2">價格範圍</Text>
            <View className="flex-row flex-wrap gap-2">
              {PRICE_RANGES.map((range, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    setSelectedPriceRange(index);
                    setPage(1);
                    setAllProducts([]);
                  }}
                  className={`px-3 py-2 rounded-full ${
                    selectedPriceRange === index
                      ? "bg-primary"
                      : "bg-background border border-border"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      selectedPriceRange === index ? "text-white" : "text-foreground"
                    }`}
                  >
                    {range.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sort */}
          <View className="mb-4">
            <Text className="text-sm font-bold text-foreground mb-2">排序</Text>
            <View className="flex-row flex-wrap gap-2">
              {SORT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => {
                    setSelectedSort(option.value);
                    setPage(1);
                    setAllProducts([]);
                  }}
                  className={`px-3 py-2 rounded-full ${
                    selectedSort === option.value
                      ? "bg-primary"
                      : "bg-background border border-border"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      selectedSort === option.value ? "text-white" : "text-foreground"
                    }`}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Reset Button */}
          <TouchableOpacity
            onPress={handleResetFilters}
            className="bg-error/10 rounded-lg py-2 items-center"
          >
            <Text className="text-sm font-semibold text-error">重置篩選</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Products Grid */}
      {isLoading && allProducts.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : allProducts.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6 gap-4">
          <MaterialIcons name="shopping-bag" size={48} color={colors.muted} />
          <Text className="text-lg font-bold text-foreground">
            沒有找到商品
          </Text>
          <Text className="text-sm text-muted text-center">
            試試調整搜尋條件或篩選選項
          </Text>
        </View>
      ) : (
        <FlatList
          data={allProducts}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderProductCard}
          numColumns={columnCount}
          columnWrapperStyle={{ justifyContent: "space-between", paddingHorizontal: 12 }}
          contentContainerStyle={{ paddingVertical: 12 }}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : data?.pagination && page < data.pagination.totalPages ? (
              <TouchableOpacity
                onPress={handleLoadMore}
                className="mx-4 mb-4 bg-primary/10 rounded-lg py-3 items-center"
              >
                <Text className="text-sm font-semibold text-primary">
                  載入更多
                </Text>
              </TouchableOpacity>
            ) : allProducts.length > 0 ? (
              <View className="py-4 items-center">
                <Text className="text-sm text-muted">
                  已顯示全部商品
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </ScreenContainer>
  );
}
