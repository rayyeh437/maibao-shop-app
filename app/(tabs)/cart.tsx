import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, Alert } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "expo-router";
import { getApiBaseUrl } from "@/constants/oauth";

interface PreorderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  expectedDate: string;
  image?: string;
}

export default function CartScreen() {
  const colors = useColors();
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [cartItems, setCartItems] = useState<PreorderItem[]>([
    {
      id: "1",
      name: "限定版精靈寶可夢卡牌盒",
      price: 1299,
      quantity: 1,
      expectedDate: "2026-07-15",
    },
    {
      id: "2",
      name: "特別版寶可夢公仔套組",
      price: 899,
      quantity: 2,
      expectedDate: "2026-08-20",
    },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const isEmpty = cartItems.length === 0;
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = 100;
  const transferAmount = Math.max(total - discount, 0);

  const handleQuantityChange = (id: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setCartItems(
      cartItems.map((item) =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems(cartItems.filter((item) => item.id !== id));
  };

  const handleCheckout = () => {
    // 檢查是否已登入
    if (!isAuthenticated || !user) {
      Alert.alert("請先登入", "請先登入帳戶才能購買預購商品", [
        { text: "取消", style: "cancel" },
        { text: "前往登入", onPress: () => router.push("/login" as any) },
      ]);
      return;
    }

    // 檢查是否已填寫真實姓名和手機
    const missingFields: string[] = [];
    if (!user.realName) missingFields.push("真實姓名");
    if (!user.mobile) missingFields.push("手機號碼");

    if (missingFields.length > 0) {
      Alert.alert(
        "請完善個人資料",
        `購買預購商品需要填寫${missingFields.join("和")}，請先前往個人資料頁面填寫。`,
        [
          { text: "取消", style: "cancel" },
          { text: "前往填寫", onPress: () => router.push("/edit-profile" as any) },
        ]
      );
      return;
    }

    Alert.alert(
      "確認預購",
      `確認預購 ${cartItems.length} 項商品？\n\n商品總金額：NT$${total.toLocaleString()}\n賣貨便折扣：-NT$${discount}\n需匯款總金額：NT$${transferAmount.toLocaleString()}`,
      [
        { text: "取消", onPress: () => {} },
        {
          text: "確認預購",
          onPress: () => handleCreateOrder(),
        },
      ]
    );
  };

  const handleCreateOrder = async () => {
    setSubmitting(true);
    try {
      const apiUrl = getApiBaseUrl();
      const response = await fetch(apiUrl + "/api/orders/create-preorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user!.id,
          items: cartItems.map((item) => ({
            productId: parseInt(item.id),
            name: item.name,
            price: item.price * 100, // 轉換為分
            quantity: item.quantity,
          })),
          totalAmount: total * 100,
          transferAmount: transferAmount * 100,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "建立訂單失敗");
      }

      setCartItems([]);

      // Navigate to payment confirmation page
      router.push({
        pathname: "/preorder-payment" as any,
        params: {
          orderId: data.orderId?.toString() || "",
          transferAmount: transferAmount.toString(),
          orderNumber: data.orderNumber || "",
        },
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "建立訂單失敗";
      Alert.alert("錯誤", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <View className="gap-1">
          <Text className="text-xl font-bold text-foreground">預購購物車</Text>
          <Text className="text-xs text-muted">
            預購商品將在到貨時通知您並安排配送
          </Text>
        </View>
      </View>

      {isEmpty ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <MaterialIcons name="shopping-cart" size={64} color={colors.muted} />
            <Text className="text-lg font-semibold text-foreground text-center">
              預購購物車是空的
            </Text>
            <Text className="text-sm text-muted text-center">
              瀏覽預購商品並新增到購物車
            </Text>
            <TouchableOpacity className="bg-primary rounded-lg px-6 py-3 mt-4">
              <Text className="text-white font-bold">前往預購商品</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <>
          <ScrollView className="flex-1">
            <View className="px-4 py-4 gap-3">
              {cartItems.map((item) => (
                <View
                  key={item.id}
                  className="bg-surface rounded-lg p-4 border border-border gap-3"
                >
                  {/* Product Header */}
                  <View className="flex-row gap-3">
                    <View className="w-16 h-16 bg-background rounded-lg items-center justify-center">
                      <MaterialIcons name="shopping-bag" size={32} color={colors.muted} />
                    </View>
                    <View className="flex-1 justify-between">
                      <View>
                        <Text className="font-semibold text-foreground text-sm">
                          {item.name}
                        </Text>
                        <Text className="text-sm text-primary font-bold mt-1">
                          NT${item.price.toLocaleString()}
                        </Text>
                      </View>

                      {/* Remove Button */}
                      <TouchableOpacity
                        onPress={() => handleRemoveItem(item.id)}
                        className="self-start"
                      >
                        <MaterialIcons name="close" size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Expected Date */}
                  <View className="flex-row items-center gap-2 bg-blue-50 rounded px-3 py-2">
                    <MaterialIcons name="event" size={16} color={colors.primary} />
                    <Text className="text-xs text-blue-700">
                      預計到貨：{new Date(item.expectedDate).toLocaleDateString("zh-TW")}
                    </Text>
                  </View>

                  {/* Quantity Controls */}
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs text-muted">數量：</Text>
                    <TouchableOpacity
                      onPress={() => handleQuantityChange(item.id, item.quantity - 1)}
                      className="w-6 h-6 items-center justify-center border border-border rounded"
                    >
                      <Text className="text-sm font-bold">−</Text>
                    </TouchableOpacity>
                    <Text className="w-8 text-center text-sm font-semibold">
                      {item.quantity}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleQuantityChange(item.id, item.quantity + 1)}
                      className="w-6 h-6 items-center justify-center border border-border rounded"
                    >
                      <Text className="text-sm font-bold">+</Text>
                    </TouchableOpacity>
                    <Text className="text-sm text-muted ml-auto">
                      小計：NT${(item.price * item.quantity).toLocaleString()}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View className="bg-white border-t border-border px-4 py-4 gap-3">
            <View className="gap-2">
              <View className="flex-row justify-between items-center">
                <Text className="text-sm text-muted">商品數量</Text>
                <Text className="text-sm font-semibold text-foreground">
                  {cartItems.reduce((sum, item) => sum + item.quantity, 0)} 件
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-sm text-muted">商品總金額</Text>
                <Text className="text-sm text-foreground">
                  NT${total.toLocaleString()}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-sm text-muted">賣貨便折扣</Text>
                <Text className="text-sm text-success font-semibold">
                  -NT${discount}
                </Text>
              </View>
              <View className="h-px bg-border my-1" />
              <View className="flex-row justify-between items-center">
                <Text className="text-base font-bold text-foreground">需匯款總金額</Text>
                <Text className="text-xl font-bold text-primary">
                  NT${transferAmount.toLocaleString()}
                </Text>
              </View>
            </View>

            {/* Discount Note */}
            <View className="bg-warning/10 rounded-lg px-3 py-2">
              <Text className="text-xs text-warning leading-4">
                ※ 扣除的 NT$100 將在預購商品到貨後，提供賣貨便 100 元賣場下單。
              </Text>
            </View>

            {/* Checkout Button */}
            <TouchableOpacity
              onPress={handleCheckout}
              disabled={submitting}
              className="bg-primary rounded-lg py-3 items-center"
              style={{ opacity: submitting ? 0.6 : 1 }}
            >
              <Text className="text-white font-bold text-base">
                {submitting ? "處理中..." : "確認預購"}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
