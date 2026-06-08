import React, { useState, useCallback } from "react";
import { ScrollView, Text, View, TouchableOpacity, RefreshControl, ActivityIndicator, FlatList } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useQuery } from "@tanstack/react-query";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: number;
  productName: string | null;
  productImage: string | null;
}

interface Order {
  id: number;
  userId: number;
  orderNumber: string;
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: string | null;
  shippingAddress: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItem[];
}

const getStatusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    pending: "待確認",
    confirmed: "已確認",
    shipped: "已出貨",
    delivered: "已完成",
    cancelled: "已取消",
  };
  return labels[status];
};

const getStatusColor = (status: OrderStatus, colors: any): string => {
  const colorMap: Record<OrderStatus, string> = {
    pending: colors.warning,
    confirmed: colors.primary,
    shipped: colors.primary,
    delivered: colors.success,
    cancelled: colors.error,
  };
  return colorMap[status];
};

function LoginPromptComponent() {
  const router = useRouter();
  const colors = useColors();
  return (
    <ScreenContainer className="p-6 items-center justify-center">
      <View className="gap-4 items-center">
        <MaterialIcons name="lock-outline" size={48} color={colors.muted} />
        <Text className="text-lg font-semibold text-foreground">請先登入</Text>
        <Text className="text-sm text-muted text-center">
          登入帳戶後即可查看您的訂單
        </Text>
        <TouchableOpacity
          onPress={() => router.push("/login")}
          className="bg-primary rounded-lg px-8 py-3 mt-4"
        >
          <Text className="text-white font-bold text-center">前往登入</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

function OrderCard({ order, colors }: { order: Order; colors: any }) {
  const statusColor = getStatusColor(order.status, colors);
  const statusLabel = getStatusLabel(order.status);
  const totalPrice = order.totalAmount / 100; // 轉換為元

  return (
    <View className="mx-4 mb-3 bg-surface rounded-lg p-4 border border-border">
      {/* Order Header */}
      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-sm font-semibold text-muted">
          {order.orderNumber}
        </Text>
        <View
          style={{ backgroundColor: statusColor }}
          className="px-2 py-1 rounded"
        >
          <Text className="text-xs font-bold text-white">
            {statusLabel}
          </Text>
        </View>
      </View>

      {/* Order Items */}
      <View className="mb-3 gap-2">
        {order.items.map((item) => (
          <View key={item.id} className="flex-row items-center justify-between">
            <Text className="text-sm text-foreground flex-1">
              {item.productName || "未知商品"}
            </Text>
            <Text className="text-sm text-muted">
              x{item.quantity}
            </Text>
            <Text className="text-sm font-semibold text-foreground ml-2">
              ${(item.price / 100).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>

      {/* Order Footer */}
      <View className="pt-3 border-t border-border flex-row items-center justify-between">
        <View>
          <Text className="text-xs text-muted">
            訂單日期：{new Date(order.createdAt).toLocaleDateString("zh-TW")}
          </Text>
          <Text className="text-sm font-bold text-foreground mt-1">
            總金額：${totalPrice.toFixed(2)}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={colors.muted} />
      </View>
    </View>
  );
}

export default function OrdersScreen() {
  const colors = useColors();
  const { user, isAuthenticated, loading } = useAuth();
  const [page, setPage] = useState(1);
  const [allOrders, setAllOrders] = useState<Order[]>([]);

  // 獲取訂單列表
  const { data, isLoading, refetch, isFetchingNextPage } = useQuery({
    queryKey: ["orders", page],
    queryFn: async () => {
      return await trpc.orders.list.query({
        page,
        pageSize: 10,
      });
    },
    enabled: isAuthenticated && !loading,
  });

  // 當新數據到達時，合併到列表中
  React.useEffect(() => {
    if (data?.orders) {
      if (page === 1) {
        setAllOrders(data.orders);
      } else {
        setAllOrders((prev) => [...prev, ...data.orders]);
      }
    }
  }, [data, page]);

  const handleRefresh = useCallback(() => {
    setPage(1);
    setAllOrders([]);
    refetch();
  }, [refetch]);

  const handleLoadMore = useCallback(() => {
    if (data?.pagination && page < data.pagination.totalPages) {
      setPage((prev) => prev + 1);
    }
  }, [data?.pagination, page]);

  if (loading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  if (!isAuthenticated || !user) {
    return <LoginPromptComponent />;
  }

  if (isLoading && allOrders.length === 0) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  const hasMorePages = data?.pagination && page < data.pagination.totalPages;

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border">
        <Text className="text-lg font-bold text-foreground">我的訂單</Text>
      </View>

      {allOrders.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6 gap-4">
          <MaterialIcons name="shopping-bag" size={48} color={colors.muted} />
          <Text className="text-lg font-bold text-foreground">
            還沒有訂單
          </Text>
          <Text className="text-sm text-muted text-center">
            開始購物，建立您的第一個訂單
          </Text>
        </View>
      ) : (
        <FlatList
          data={allOrders}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <OrderCard order={item} colors={colors} />
          )}
          contentContainerStyle={{ paddingVertical: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading && page === 1}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            ) : hasMorePages ? (
              <TouchableOpacity
                onPress={handleLoadMore}
                className="mx-4 mb-4 bg-primary/10 rounded-lg py-3 items-center"
              >
                <Text className="text-sm font-semibold text-primary">
                  載入更多
                </Text>
              </TouchableOpacity>
            ) : allOrders.length > 0 ? (
              <View className="py-4 items-center">
                <Text className="text-sm text-muted">
                  已顯示全部訂單
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </ScreenContainer>
  );
}
