import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

interface WishlistItem {
  id: string;
  name: string;
  price: number;
  category: string;
  image?: string;
  addedDate: string;
  originalPrice?: number;
  priceDropNotified?: boolean;
}

const WISHLIST_STORAGE_KEY = "simeng_wishlist";
const PRICE_HISTORY_KEY = "simeng_price_history";

export default function WishlistScreen() {
  const router = useRouter();
  const colors = useColors();
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化願望清單 - 從本地存儲讀取
  useEffect(() => {
    loadWishlistFromStorage();
  }, []);

  // 保存願望清單到本地存儲
  const saveWishlistToStorage = async (items: WishlistItem[]) => {
    try {
      await AsyncStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("保存願望清單失敗:", error);
    }
  };

  // 從本地存儲讀取願望清單
  const loadWishlistFromStorage = async () => {
    try {
      const stored = await AsyncStorage.getItem(WISHLIST_STORAGE_KEY);
      if (stored) {
        setWishlistItems(JSON.parse(stored));
      } else {
        // 如果沒有存儲的數據，使用默認數據
        const defaultItems: WishlistItem[] = [
          {
            id: "1",
            name: "限定版精靈寶可夢卡牌盒",
            price: 1299,
            category: "預購商品",
            addedDate: "2026-06-05",
            originalPrice: 1299,
          },
          {
            id: "2",
            name: "特別版寶可夢公仔套組",
            price: 899,
            category: "收藏品",
            addedDate: "2026-06-03",
            originalPrice: 899,
          },
          {
            id: "3",
            name: "寶可夢周邊商品套組",
            price: 599,
            category: "周邊商品",
            addedDate: "2026-06-01",
            originalPrice: 599,
          },
        ];
        setWishlistItems(defaultItems);
        await saveWishlistToStorage(defaultItems);
      }
    } catch (error) {
      console.error("讀取願望清單失敗:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // 檢查商品價格變動
  const checkPriceChanges = async () => {
    try {
      const priceHistory = await AsyncStorage.getItem(PRICE_HISTORY_KEY);
      const history = priceHistory ? JSON.parse(priceHistory) : {};

      const updatedItems = wishlistItems.map((item) => {
        const previousPrice = history[item.id];
        if (previousPrice && previousPrice > item.price && !item.priceDropNotified) {
          // 價格下降，發送通知
          Alert.alert(
            "💰 價格下降提醒",
            `${item.name}\n原價: NT$${previousPrice}\n現價: NT$${item.price}\n省下: NT$${previousPrice - item.price}`,
            [
              {
                text: "查看商品",
                onPress: () => {},
                style: "default",
              },
              {
                text: "加入購物車",
                onPress: () => handleAddToCart(item),
                style: "default",
              },
            ]
          );
          return { ...item, priceDropNotified: true };
        }
        return item;
      });

      // 更新價格歷史
      const newHistory: Record<string, number> = {};
      updatedItems.forEach((item) => {
        newHistory[item.id] = item.price;
      });
      await AsyncStorage.setItem(PRICE_HISTORY_KEY, JSON.stringify(newHistory));

      setWishlistItems(updatedItems);
      await saveWishlistToStorage(updatedItems);
    } catch (error) {
      console.error("檢查價格變動失敗:", error);
    }
  };

  const isEmpty = wishlistItems.length === 0;

  const handleRemoveItem = (id: string) => {
    const updatedItems = wishlistItems.filter((item) => item.id !== id);
    setWishlistItems(updatedItems);
    saveWishlistToStorage(updatedItems);
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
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

  // 切換商品選擇
  const toggleItemSelection = (id: string) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  // 全選
  const handleSelectAll = () => {
    if (selectedItems.size === wishlistItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(wishlistItems.map((item) => item.id)));
    }
  };

  // 批量加入購物車
  const handleBulkAddToCart = async () => {
    if (selectedItems.size === 0) {
      Alert.alert("提示", "請先選擇要加入購物車的商品");
      return;
    }

    const selectedWishlistItems = wishlistItems.filter((item) => selectedItems.has(item.id));
    const totalPrice = selectedWishlistItems.reduce((sum, item) => sum + item.price, 0);
    const itemNames = selectedWishlistItems.map((item) => item.name).join("\n");

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      "批量加入購物車",
      `已選擇 ${selectedItems.size} 件商品\n總金額: NT$${totalPrice}\n\n${itemNames}`,
      [
        {
          text: "取消",
          onPress: () => {},
          style: "cancel",
        },
        {
          text: "確認加入",
          onPress: () => {
            setSelectedItems(new Set());
            setIsSelectMode(false);
            Alert.alert("成功", "已將選定的商品加入預購購物車");
          },
          style: "default",
        },
      ]
    );
  };

  const renderWishlistItem = ({ item }: { item: WishlistItem }) => {
    const isSelected = selectedItems.has(item.id);
    const priceDropped =
      item.originalPrice && item.originalPrice > item.price
        ? item.originalPrice - item.price
        : 0;

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => {
          if (!isSelectMode) {
            router.push({ pathname: "/product-detail", params: { productId: item.id } });
          }
        }}
        className="bg-surface rounded-lg p-4 border border-border gap-3 mb-3"
      >
        {/* Product Header */}
        <View className="flex-row gap-3">
          {/* Checkbox (in select mode) */}
          {isSelectMode && (
            <TouchableOpacity
              onPress={() => toggleItemSelection(item.id)}
              className="w-6 h-6 rounded border-2 items-center justify-center"
              style={{
                borderColor: colors.primary,
                backgroundColor: isSelected ? colors.primary : "transparent",
              }}
            >
              {isSelected && (
                <MaterialIcons name="check" size={16} color="white" />
              )}
            </TouchableOpacity>
          )}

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
            <View className="flex-row gap-2 items-center mt-2">
              <Text className="text-sm text-primary font-bold">NT${item.price}</Text>
              {priceDropped > 0 && (
                <View className="bg-error px-2 py-1 rounded">
                  <Text className="text-xs text-white font-semibold">
                    ↓ NT${priceDropped}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Remove Button */}
          {!isSelectMode && (
            <TouchableOpacity
              onPress={() => handleRemoveItem(item.id)}
              className="p-2"
            >
              <MaterialIcons name="close" size={20} color={colors.error} />
            </TouchableOpacity>
          )}
        </View>

        {/* Added Date */}
        <View className="flex-row items-center gap-1 text-xs">
          <MaterialIcons name="calendar-today" size={12} color={colors.muted} />
          <Text className="text-xs text-muted">
            加入於 {new Date(item.addedDate).toLocaleDateString("zh-TW")}
          </Text>
        </View>

        {/* Action Buttons (only in normal mode) */}
        {!isSelectMode && (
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
        )}
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer className="p-6 items-center justify-center">
        <MaterialIcons name="hourglass-empty" size={48} color={colors.primary} />
        <Text className="text-lg font-semibold text-foreground mt-4">
          載入中...
        </Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <View className="gap-1 flex-row items-center justify-between">
          <View className="gap-1">
            <Text className="text-xl font-bold text-foreground">願望清單</Text>
            <Text className="text-xs text-muted">
              {isEmpty ? "0" : wishlistItems.length} 項商品
            </Text>
          </View>
          {!isEmpty && (
            <TouchableOpacity
              onPress={() => {
                setIsSelectMode(!isSelectMode);
                if (isSelectMode) {
                  setSelectedItems(new Set());
                }
              }}
              className="px-3 py-2 rounded-lg"
              style={{
                backgroundColor: isSelectMode ? colors.primary : colors.surface,
              }}
            >
              <Text
                className="text-sm font-semibold"
                style={{
                  color: isSelectMode ? "white" : colors.foreground,
                }}
              >
                {isSelectMode ? "取消" : "編輯"}
              </Text>
            </TouchableOpacity>
          )}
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
        <View className="flex-1">
          <FlatList
            data={wishlistItems}
            renderItem={renderWishlistItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            scrollEnabled={true}
          />

          {/* Batch Action Bar */}
          {isSelectMode && (
            <View className="bg-surface border-t border-border px-4 py-3 gap-2">
              <View className="flex-row gap-2 items-center mb-2">
                <TouchableOpacity
                  onPress={handleSelectAll}
                  className="flex-row items-center gap-2 flex-1"
                >
                  <View
                    className="w-6 h-6 rounded border-2 items-center justify-center"
                    style={{
                      borderColor: colors.primary,
                      backgroundColor:
                        selectedItems.size === wishlistItems.length
                          ? colors.primary
                          : "transparent",
                    }}
                  >
                    {selectedItems.size === wishlistItems.length && (
                      <MaterialIcons name="check" size={16} color="white" />
                    )}
                  </View>
                  <Text className="text-sm font-semibold text-foreground">
                    全選 ({selectedItems.size}/{wishlistItems.length})
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleBulkAddToCart}
                disabled={selectedItems.size === 0}
                className="bg-primary rounded-lg py-3 items-center"
                style={{
                  opacity: selectedItems.size === 0 ? 0.5 : 1,
                }}
              >
                <Text className="text-white font-semibold">
                  批量加入購物車 ({selectedItems.size})
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </ScreenContainer>
  );
}
