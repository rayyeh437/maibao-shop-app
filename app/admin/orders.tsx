import { ScrollView, Text, View, TouchableOpacity, FlatList, Modal, Alert } from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Order {
  id: number;
  orderNumber: string;
  totalAmount: number;
  status: string;
  createdAt: Date;
}

const STATUS_OPTIONS = [
  { value: "pending", label: "待確認", color: "#F59E0B" },
  { value: "confirmed", label: "已確認", color: "#3B82F6" },
  { value: "shipped", label: "已出貨", color: "#8B5CF6" },
  { value: "delivered", label: "已送達", color: "#10B981" },
  { value: "cancelled", label: "已取消", color: "#EF4444" },
];

export default function OrdersAdmin() {
  const colors = useColors();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);

  const { data: ordersData } = trpc.admin.orders.list.useQuery({
    limit: 100,
    offset: 0,
  });

  useEffect(() => {
    if (ordersData) {
      setOrders(ordersData as Order[]);
      setLoading(false);
    }
  }, [ordersData]);

  const getStatusColor = (status: string) => {
    const option = STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.color || colors.muted;
  };

  const getStatusLabel = (status: string) => {
    const option = STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.label || status;
  };

  const handleUpdateStatus = (newStatus: string) => {
    if (!selectedOrder) return;

    Alert.alert(
      "確認更新",
      `確定要將訂單 ${selectedOrder.orderNumber} 的狀態更新為「${getStatusLabel(newStatus)}」嗎？`,
      [
        { text: "取消", onPress: () => {}, style: "cancel" },
        {
          text: "確認",
          onPress: async () => {
            try {
              // TODO: Call API to update order status
              // await trpc.admin.orders.updateStatus.mutate({
              //   orderId: selectedOrder.id,
              //   status: newStatus,
              // });

              // Update local state
              setOrders(
                orders.map((order) =>
                  order.id === selectedOrder.id
                    ? { ...order, status: newStatus }
                    : order
                )
              );

              Alert.alert("成功", "訂單狀態已更新");
              setShowStatusModal(false);
              setSelectedOrder(null);
            } catch (error) {
              Alert.alert("錯誤", "更新失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: getStatusColor(item.status),
      }}
      onPress={() => {
        setSelectedOrder(item);
        setShowStatusModal(true);
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Text
          style={{
            fontSize: 14,
            fontWeight: "600",
            color: colors.foreground,
          }}
        >
          {item.orderNumber}
        </Text>
        <View
          style={{
            backgroundColor: getStatusColor(item.status),
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 4,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "600",
              color: colors.background,
            }}
          >
            {getStatusLabel(item.status)}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
        <Text style={{ fontSize: 12, color: colors.muted }}>
          NT${(item.totalAmount / 100).toFixed(2)}
        </Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>
          {new Date(item.createdAt).toLocaleDateString("zh-TW")}
        </Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <MaterialIcons name="edit" size={14} color={colors.primary} />
        <Text style={{ fontSize: 11, color: colors.primary, marginLeft: 4 }}>
          點擊更新狀態
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenContainer className="p-4">
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: colors.foreground,
            marginBottom: 16,
          }}
        >
          訂單列表
        </Text>

        {loading ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>載入中...</Text>
          </View>
        ) : orders.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>暫無訂單</Text>
          </View>
        ) : (
          <FlatList
            data={orders}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>

      {/* 狀態更新模態框 */}
      <Modal
        visible={showStatusModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStatusModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          <View
            style={{
              backgroundColor: colors.background,
              borderRadius: 12,
              padding: 16,
              width: "100%",
              maxWidth: 400,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 16,
              }}
            >
              更新訂單狀態
            </Text>

            {selectedOrder && (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 16,
                  borderLeftWidth: 4,
                  borderLeftColor: colors.primary,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                    marginBottom: 4,
                  }}
                >
                  訂單編號
                </Text>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                  }}
                >
                  {selectedOrder.orderNumber}
                </Text>
              </View>
            )}

            <Text
              style={{
                fontSize: 12,
                color: colors.muted,
                marginBottom: 8,
              }}
            >
              選擇新狀態
            </Text>

            <View style={{ gap: 8, marginBottom: 16 }}>
              {STATUS_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 8,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    borderWidth: 2,
                    borderColor:
                      selectedOrder?.status === option.value
                        ? option.color
                        : colors.border,
                  }}
                  onPress={() => handleUpdateStatus(option.value)}
                >
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: option.color,
                      marginRight: 8,
                    }}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 14,
                      color: colors.foreground,
                      fontWeight: "500",
                    }}
                  >
                    {option.label}
                  </Text>
                  {selectedOrder?.status === option.value && (
                    <MaterialIcons name="check" size={20} color={option.color} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={{
                backgroundColor: colors.border,
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
              }}
              onPress={() => setShowStatusModal(false)}
            >
              <Text
                style={{
                  color: colors.foreground,
                  fontSize: 14,
                  fontWeight: "600",
                }}
              >
                關閉
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
