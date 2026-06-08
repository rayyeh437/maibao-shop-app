import { ScrollView, Text, View, TouchableOpacity, FlatList, RefreshControl, ActivityIndicator } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";

/**
 * Orders Screen
 *
 * 顯示使用者的訂單列表與訂單詳情
 */

type OrderStatus = "pending" | "shipped" | "delivered" | "cancelled";

interface Order {
  id: string;
  orderNumber: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  trackingNumber?: string;
}

const MOCK_ORDERS: Order[] = [
  {
    id: "1",
    orderNumber: "ORD-20260608-001",
    items: [{ name: "商品 A", quantity: 1, price: 299 }],
    totalAmount: 299,
    status: "shipped",
    createdAt: "2026-06-08",
    trackingNumber: "123456789",
  },
  {
    id: "2",
    orderNumber: "ORD-20260607-001",
    items: [{ name: "商品 B", quantity: 2, price: 150 }],
    totalAmount: 300,
    status: "delivered",
    createdAt: "2026-06-07",
  },
];

const getStatusLabel = (status: OrderStatus): string => {
  const labels: Record<OrderStatus, string> = {
    pending: "待出貨",
    shipped: "已出貨",
    delivered: "已完成",
    cancelled: "已取消",
  };
  return labels[status];
};

const getStatusColor = (status: OrderStatus, colors: any): string => {
  const colorMap: Record<OrderStatus, string> = {
    pending: colors.warning,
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
          className="bg-primary px-6 py-3 rounded-lg mt-4"
        >
          <Text className="text-white font-semibold">前往登入</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

export default function OrdersScreen() {
  const colors = useColors();
  const { user, isAuthenticated, loading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "all">("all");

  const onRefresh = () => {
    setRefreshing(true);
    // TODO: 實現訂單查詢 API
    setTimeout(() => setRefreshing(false), 1000);
  };

  const filteredOrders =
    selectedStatus === "all"
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((order) => order.status === selectedStatus);

  // Show loading indicator while checking authentication
  if (loading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return <LoginPromptComponent />;
  }

  return (
    <ScreenContainer className="p-0">
      <View className="flex-1">
        {/* Header */}
        <View className="bg-surface border-b border-border px-6 py-4">
          <Text className="text-2xl font-bold text-foreground">我的訂單</Text>
        </View>

        {/* Status Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="bg-background border-b border-border"
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}
        >
          {(["all", "pending", "shipped", "delivered", "cancelled"] as const).map(
            (status) => (
              <TouchableOpacity
                key={status}
                onPress={() => setSelectedStatus(status)}
                className={`px-4 py-2 rounded-full border ${
                  selectedStatus === status
                    ? "bg-primary border-primary"
                    : "bg-surface border-border"
                }`}
              >
                <Text
                  className={`font-semibold text-sm ${
                    selectedStatus === status ? "text-white" : "text-foreground"
                  }`}
                >
                  {status === "all" ? "全部" : getStatusLabel(status as OrderStatus)}
                </Text>
              </TouchableOpacity>
            )
          )}
        </ScrollView>

        {/* Orders List */}
        {filteredOrders.length > 0 ? (
          <FlatList
            data={filteredOrders}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity className="bg-surface border-b border-border p-4 gap-3 active:opacity-70">
                {/* Order Header */}
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 gap-1">
                    <Text className="text-sm font-semibold text-muted">
                      訂單號: {item.orderNumber}
                    </Text>
                    <Text className="text-xs text-muted">{item.createdAt}</Text>
                  </View>
                  <View
                    style={{ backgroundColor: getStatusColor(item.status, colors) + "20" }}
                    className="px-3 py-1 rounded-full"
                  >
                    <Text
                      style={{ color: getStatusColor(item.status, colors) }}
                      className="text-xs font-semibold"
                    >
                      {getStatusLabel(item.status)}
                    </Text>
                  </View>
                </View>

                {/* Items Summary */}
                <View className="gap-2">
                  {item.items.map((product, idx) => (
                    <Text key={idx} className="text-sm text-foreground">
                      {product.name} × {product.quantity}
                    </Text>
                  ))}
                </View>

                {/* Tracking Info */}
                {item.trackingNumber && (
                  <View className="flex-row items-center gap-2 pt-2 border-t border-border">
                    <MaterialIcons name="local-shipping" size={16} color={colors.muted} />
                    <Text className="text-xs text-muted">
                      追蹤號: {item.trackingNumber}
                    </Text>
                  </View>
                )}

                {/* Total Amount */}
                <View className="flex-row justify-between items-center pt-2">
                  <Text className="text-sm text-muted">合計金額</Text>
                  <Text className="text-lg font-bold text-primary">
                    NT${item.totalAmount}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            }
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-4 px-6">
            <MaterialIcons name="inbox" size={48} color={colors.muted} />
            <Text className="text-lg font-semibold text-foreground">沒有訂單</Text>
            <Text className="text-sm text-muted text-center">
              您還沒有任何訂單，立即前往購物吧！
            </Text>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
