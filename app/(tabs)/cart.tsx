import React from "react";
import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

export default function CartScreen() {
  const colors = useColors();

  // TODO: 從狀態管理或後端載入購物車數據
  interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
    image?: string;
  }
  const cartItems: CartItem[] = [
    // {
    //   id: "1",
    //   name: "商品名稱",
    //   price: 299,
    //   quantity: 1,
    //   image: "https://...",
    // },
  ];

  const isEmpty = cartItems.length === 0;
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <Text className="text-xl font-bold text-foreground">購物車</Text>
      </View>

      {isEmpty ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <MaterialIcons name="shopping-cart" size={64} color={colors.muted} />
            <Text className="text-lg font-semibold text-foreground text-center">
              購物車是空的
            </Text>
            <Text className="text-sm text-muted text-center">
              探索我們的商品並新增到購物車
            </Text>
          </View>
        </ScrollView>
      ) : (
        <>
          <ScrollView className="flex-1">
            <View className="px-4 py-4 gap-3">
              {cartItems.map((item: CartItem) => (
                <View
                  key={item.id}
                  className="flex-row gap-3 bg-surface rounded-lg p-3 border border-border"
                >
                  {/* Product Image */}
                  <View className="w-16 h-16 bg-background rounded-lg" />

                  {/* Product Info */}
                  <View className="flex-1 justify-between">
                    <View>
                      <Text className="font-semibold text-foreground">{item.name}</Text>
                      <Text className="text-sm text-primary font-bold mt-1">
                        NT${item.price}
                      </Text>
                    </View>

                    {/* Quantity Controls */}
                    <View className="flex-row items-center gap-2">
                      <TouchableOpacity className="w-6 h-6 items-center justify-center border border-border rounded">
                        <Text className="text-sm">−</Text>
                      </TouchableOpacity>
                      <Text className="w-6 text-center text-sm">{item.quantity}</Text>
                      <TouchableOpacity className="w-6 h-6 items-center justify-center border border-border rounded">
                        <Text className="text-sm">+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Remove Button */}
                  <TouchableOpacity className="p-2">
                    <MaterialIcons name="close" size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </ScrollView>

          {/* Checkout Section */}
          <View className="bg-white border-t border-border px-4 py-4 gap-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-lg font-semibold text-foreground">小計</Text>
              <Text className="text-lg font-bold text-primary">NT${total.toFixed(0)}</Text>
            </View>
            <TouchableOpacity className="bg-primary rounded-lg py-3 items-center">
              <Text className="text-white font-bold text-base">結帳</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
