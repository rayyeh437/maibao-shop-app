import { ScrollView, Text, View, TouchableOpacity, FlatList, RefreshControl } from "react-native";
import { useState } from "react";
import { ScreenContainer } from "@/components/screen-container";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";

/**
 * Orders Screen
 *
 * 顯示使用者的訂單列表與訂單詳情、配送追蹤
 */

type OrderStatus = "pending" | "shipped" | "delivered" | "cancelled";

interface TrackingStep {
  status: "completed" | "current" | "pending";
  label: string;
  timestamp?: string;
  description?: string;
}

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
  trackingSteps?: TrackingStep[];
  estimatedDelivery?: string;
}

const MOCK_ORDERS: Order[] = [
  {
    id: "1",
    orderNumber: "ORD-20260608-001",
    items: [
      { name: "SIMENG 限定商品 A", quantity: 1, price: 299 },
      { name: "配件組合包", quantity: 1, price: 150 },
    ],
    totalAmount: 449,
    status: "shipped",
    createdAt: "2026-06-08",
    trackingNumber: "2024060800123456",
    estimatedDelivery: "2026-06-10",
    trackingSteps: [
      {
        status: "completed",
        label: "訂單已確認",
        timestamp: "2026-06-08 10:30",
        description: "您的訂單已確認",
      },
      {
        status: "completed",
        label: "已出貨",
        timestamp: "2026-06-08 14:45",
        description: "商品已從倉庫出貨",
      },
      {
        status: "current",
        label: "運送中",
        timestamp: "2026-06-09 08:15",
        description: "商品正在運送途中",
      },
      {
        status: "pending",
        label: "即將送達",
        description: "預計於 2026-06-10 送達",
      },
    ],
  },
  {
    id: "2",
    orderNumber: "ORD-20260607-001",
    items: [
      { name: "熱銷商品 B", quantity: 2, price: 150 },
    ],
    totalAmount: 300,
    status: "delivered",
    createdAt: "2026-06-07",
    trackingNumber: "2024060700098765",
    trackingSteps: [
      {
        status: "completed",
        label: "訂單已確認",
        timestamp: "2026-06-07 09:00",
      },
      {
        status: "completed",
        label: "已出貨",
        timestamp: "2026-06-07 15:30",
      },
      {
        status: "completed",
        label: "運送中",
        timestamp: "2026-06-08 10:00",
      },
      {
        status: "completed",
        label: "已送達",
        timestamp: "2026-06-08 18:45",
        description: "商品已送達並簽收",
      },
    ],
  },
  {
    id: "3",
    orderNumber: "ORD-20260605-001",
    items: [
      { name: "新品上市商品", quantity: 1, price: 599 },
    ],
    totalAmount: 599,
    status: "delivered",
    createdAt: "2026-06-05",
    trackingNumber: "2024060500054321",
    trackingSteps: [
      {
        status: "completed",
        label: "訂單已確認",
        timestamp: "2026-06-05 11:20",
      },
      {
        status: "completed",
        label: "已出貨",
        timestamp: "2026-06-05 16:00",
      },
      {
        status: "completed",
        label: "運送中",
        timestamp: "2026-06-06 09:30",
      },
      {
        status: "completed",
        label: "已送達",
        timestamp: "2026-06-06 17:00",
      },
    ],
  },
  {
    id: "4",
    orderNumber: "ORD-20260603-001",
    items: [
      { name: "促銷商品組合", quantity: 3, price: 99 },
    ],
    totalAmount: 297,
    status: "cancelled",
    createdAt: "2026-06-03",
    trackingSteps: [
      {
        status: "completed",
        label: "訂單已確認",
        timestamp: "2026-06-03 14:15",
      },
      {
        status: "completed",
        label: "訂單已取消",
        timestamp: "2026-06-03 16:30",
        description: "您已取消此訂單",
      },
    ],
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

const getStatusIcon = (status: OrderStatus) => {
  const iconMap: Record<OrderStatus, any> = {
    pending: "schedule",
    shipped: "local-shipping",
    delivered: "check-circle",
    cancelled: "cancel",
  };
  return iconMap[status];
};

export default function OrdersScreen() {
  const colors = useColors();
  const { user, isAuthenticated } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "all">("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const onRefresh = () => {
    setRefreshing(true);
    // TODO: 實現訂單查詢 API
    setTimeout(() => setRefreshing(false), 1000);
  };

  const filteredOrders =
    selectedStatus === "all"
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((order) => order.status === selectedStatus);

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="p-6 items-center justify-center">
        <View className="gap-4 items-center">
          <MaterialIcons name="lock-outline" size={48} color={colors.muted} />
          <Text className="text-lg font-semibold text-foreground">請先登入</Text>
          <Text className="text-sm text-muted text-center">
            登入帳戶後即可查看您的訂單
          </Text>
          <TouchableOpacity className="bg-primary px-6 py-3 rounded-lg mt-4">
            <Text className="text-white font-semibold">前往登入</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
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
              <View className="bg-surface border-b border-border">
                {/* Order Card */}
                <TouchableOpacity
                  onPress={() =>
                    setExpandedOrderId(expandedOrderId === item.id ? null : item.id)
                  }
                  className="p-4 gap-3 active:opacity-70"
                >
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
                      className="px-3 py-1 rounded-full flex-row items-center gap-1"
                    >
                      <MaterialIcons
                        name={getStatusIcon(item.status) as any}
                        size={14}
                        color={getStatusColor(item.status, colors)}
                      />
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
                    {item.items.slice(0, 2).map((product, idx) => (
                      <Text key={idx} className="text-sm text-foreground">
                        {product.name} × {product.quantity}
                      </Text>
                    ))}
                    {item.items.length > 2 && (
                      <Text className="text-xs text-muted">
                        + 還有 {item.items.length - 2} 件商品
                      </Text>
                    )}
                  </View>

                  {/* Total Amount */}
                  <View className="flex-row justify-between items-center pt-2 border-t border-border">
                    <Text className="text-sm text-muted">合計金額</Text>
                    <Text className="text-lg font-bold text-primary">
                      NT${item.totalAmount}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Expanded Tracking Details */}
                {expandedOrderId === item.id && item.trackingSteps && (
                  <View className="px-4 py-4 bg-gray-50 border-t border-border gap-4">
                    {/* Tracking Number */}
                    {item.trackingNumber && (
                      <View className="flex-row items-center gap-2">
                        <MaterialIcons name="local-shipping" size={18} color={colors.primary} />
                        <View className="flex-1">
                          <Text className="text-xs text-muted">追蹤號碼</Text>
                          <Text className="text-sm font-semibold text-foreground">
                            {item.trackingNumber}
                          </Text>
                        </View>
                      </View>
                    )}

                    {/* Estimated Delivery */}
                    {item.estimatedDelivery && item.status === "shipped" && (
                      <View className="flex-row items-center gap-2">
                        <MaterialIcons name="calendar-today" size={18} color={colors.primary} />
                        <View className="flex-1">
                          <Text className="text-xs text-muted">預計送達</Text>
                          <Text className="text-sm font-semibold text-foreground">
                            {item.estimatedDelivery}
                          </Text>
                        </View>
                      </View>
                    )}

                    {/* Tracking Timeline */}
                    <View className="gap-3 mt-2">
                      <Text className="text-sm font-semibold text-foreground">配送進度</Text>
                      {item.trackingSteps.map((step, idx) => (
                        <View key={idx} className="flex-row gap-3">
                          {/* Timeline Dot */}
                          <View className="items-center gap-1">
                            <View
                              className={`w-6 h-6 rounded-full items-center justify-center ${
                                step.status === "completed"
                                  ? "bg-success"
                                  : step.status === "current"
                                  ? "bg-primary"
                                  : "bg-border"
                              }`}
                            >
                              {step.status === "completed" && (
                                <MaterialIcons name="check" size={12} color="white" />
                              )}
                              {step.status === "current" && (
                                <MaterialIcons name="radio-button-checked" size={12} color="white" />
                              )}
                              {step.status === "pending" && (
                                <MaterialIcons name="radio-button-unchecked" size={12} color={colors.muted} />
                              )}
                            </View>
                            {idx < item.trackingSteps!.length - 1 && (
                              <View
                                className="w-0.5 h-8"
                                style={{
                                  backgroundColor:
                                    step.status === "completed" ? colors.success : colors.border,
                                }}
                              />
                            )}
                          </View>

                          {/* Step Info */}
                          <View className="flex-1 py-1">
                            <Text
                              className={`text-sm font-semibold ${
                                step.status === "pending"
                                  ? "text-muted"
                                  : "text-foreground"
                              }`}
                            >
                              {step.label}
                            </Text>
                            {step.timestamp && (
                              <Text className="text-xs text-muted mt-1">
                                {step.timestamp}
                              </Text>
                            )}
                            {step.description && (
                              <Text className="text-xs text-muted mt-1">
                                {step.description}
                              </Text>
                            )}
                          </View>
                        </View>
                      ))}
                    </View>

                    {/* Action Buttons */}
                    <View className="flex-row gap-2 mt-2">
                      {item.status === "shipped" && (
                        <TouchableOpacity className="flex-1 border border-primary rounded-lg py-2 items-center">
                          <Text className="text-sm font-semibold text-primary">
                            查看詳細追蹤
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity className="flex-1 border border-border rounded-lg py-2 items-center">
                        <Text className="text-sm font-semibold text-foreground">
                          聯絡客服
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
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
