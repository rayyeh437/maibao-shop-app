import { Text, View, TouchableOpacity, FlatList, Modal, Alert } from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { getApiBaseUrl } from "@/constants/oauth";

interface Order {
  id: number;
  orderNumber: string;
  totalAmount: number;
  transferAmount: number | null;
  status: string;
  paymentStatus: string | null;
  paymentMethod: string | null;
  bankLastFiveDigits: string | null;
  paymentTime: string | null;
  paymentSubmittedAt: string | null;
  paymentVerifiedAt: string | null;
  createdAt: Date;
}

const STATUS_OPTIONS = [
  { value: "pending", label: "待確認", color: "#F59E0B" },
  { value: "confirmed", label: "已確認", color: "#3B82F6" },
  { value: "shipped", label: "已出貨", color: "#8B5CF6" },
  { value: "delivered", label: "已送達", color: "#10B981" },
  { value: "cancelled", label: "已取消", color: "#EF4444" },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "awaiting_payment", label: "待匯款", color: "#F59E0B" },
  { value: "payment_submitted", label: "已回傳匯款資訊", color: "#3B82F6" },
  { value: "payment_verified", label: "已核准", color: "#10B981" },
  { value: "payment_rejected", label: "未通過", color: "#EF4444" },
];

export default function OrdersAdmin() {
  const colors = useColors();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending_payment">("all");

  const { data: ordersData, refetch } = trpc.admin.orders.list.useQuery({
    limit: 100,
    offset: 0,
  });

  useEffect(() => {
    if (ordersData) {
      setOrders(ordersData as Order[]);
      setLoading(false);
    }
  }, [ordersData]);

  const getPaymentStatusColor = (status: string | null) => {
    const option = PAYMENT_STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.color || colors.muted;
  };

  const getPaymentStatusLabel = (status: string | null) => {
    const option = PAYMENT_STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.label || "未知";
  };

  const getStatusColor = (status: string) => {
    const option = STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.color || colors.muted;
  };

  const getStatusLabel = (status: string) => {
    const option = STATUS_OPTIONS.find((opt) => opt.value === status);
    return option?.label || status;
  };

  const handleApprovePayment = (order: Order) => {
    Alert.alert(
      "核准匯款",
      `確定要核准訂單 ${order.orderNumber} 的匯款嗎？\n\n匯款帳號末五碼：${order.bankLastFiveDigits || "無"}\n匯款時間：${order.paymentTime || "無"}\n需匯款金額：NT$${order.transferAmount ? (order.transferAmount / 100).toLocaleString() : "未知"}`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "核准",
          onPress: async () => {
            try {
              const apiUrl = getApiBaseUrl();
              const response = await fetch(apiUrl + "/api/admin/orders/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, action: "approve" }),
              });
              if (!response.ok) throw new Error("Failed");

              setOrders(
                orders.map((o) =>
                  o.id === order.id
                    ? { ...o, paymentStatus: "payment_verified", status: "confirmed" }
                    : o
                )
              );
              setShowDetailModal(false);
              Alert.alert("成功", "訂單已核准，買家將看到訂單已正式成立。");
            } catch (error) {
              Alert.alert("錯誤", "操作失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const handleRejectPayment = (order: Order) => {
    Alert.alert(
      "駁回匯款",
      `確定要駁回訂單 ${order.orderNumber} 的匯款嗎？買家將需要重新匯款。`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "駁回",
          style: "destructive",
          onPress: async () => {
            try {
              const apiUrl = getApiBaseUrl();
              const response = await fetch(apiUrl + "/api/admin/orders/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, action: "reject" }),
              });
              if (!response.ok) throw new Error("Failed");

              setOrders(
                orders.map((o) =>
                  o.id === order.id
                    ? { ...o, paymentStatus: "payment_rejected" }
                    : o
                )
              );
              setShowDetailModal(false);
              Alert.alert("已駁回", "買家將收到匯款未通過的通知。");
            } catch (error) {
              Alert.alert("錯誤", "操作失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const handleUpdateStatus = (newStatus: string) => {
    if (!selectedOrder) return;

    Alert.alert(
      "確認更新",
      `確定要將訂單 ${selectedOrder.orderNumber} 的狀態更新為「${getStatusLabel(newStatus)}」嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "確認",
          onPress: async () => {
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
          },
        },
      ]
    );
  };

  const filteredOrders = filter === "pending_payment"
    ? orders.filter((o) => o.paymentStatus === "payment_submitted")
    : orders;

  const pendingPaymentCount = orders.filter(
    (o) => o.paymentStatus === "payment_submitted"
  ).length;

  const renderOrderItem = ({ item }: { item: Order }) => {
    const isPreorder = item.paymentMethod === "bank_transfer";
    const hasPendingPayment = item.paymentStatus === "payment_submitted";

    return (
      <TouchableOpacity
        style={{
          backgroundColor: colors.surface,
          borderRadius: 8,
          padding: 12,
          marginBottom: 12,
          borderLeftWidth: 4,
          borderLeftColor: hasPendingPayment
            ? "#3B82F6"
            : getStatusColor(item.status),
        }}
        onPress={() => {
          setSelectedOrder(item);
          if (isPreorder) {
            setShowDetailModal(true);
          } else {
            setShowStatusModal(true);
          }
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
          <View style={{ flexDirection: "row", gap: 4 }}>
            {isPreorder && (
              <View
                style={{
                  backgroundColor: getPaymentStatusColor(item.paymentStatus),
                  paddingHorizontal: 6,
                  paddingVertical: 3,
                  borderRadius: 4,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: "600", color: "#fff" }}>
                  {getPaymentStatusLabel(item.paymentStatus)}
                </Text>
              </View>
            )}
            <View
              style={{
                backgroundColor: getStatusColor(item.status),
                paddingHorizontal: 6,
                paddingVertical: 3,
                borderRadius: 4,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: "600", color: "#fff" }}>
                {getStatusLabel(item.status)}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
          <Text style={{ fontSize: 12, color: colors.muted }}>
            NT${(item.totalAmount / 100).toLocaleString()}
          </Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>
            {new Date(item.createdAt).toLocaleDateString("zh-TW")}
          </Text>
        </View>

        {/* Payment info preview for preorders */}
        {isPreorder && hasPendingPayment && (
          <View
            style={{
              backgroundColor: "#EFF6FF",
              borderRadius: 6,
              padding: 8,
              marginBottom: 8,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <MaterialIcons name="payment" size={14} color="#3B82F6" />
              <Text style={{ fontSize: 11, color: "#3B82F6", fontWeight: "600" }}>
                待核對匯款
              </Text>
            </View>
            {item.bankLastFiveDigits && (
              <Text style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>
                帳號末五碼：{item.bankLastFiveDigits}
              </Text>
            )}
            {item.paymentTime && (
              <Text style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>
                匯款時間：{item.paymentTime}
              </Text>
            )}
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <MaterialIcons
            name={isPreorder ? "fact-check" : "edit"}
            size={14}
            color={colors.primary}
          />
          <Text style={{ fontSize: 11, color: colors.primary, marginLeft: 4 }}>
            {isPreorder ? "點擊查看匯款詳情" : "點擊更新狀態"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer className="p-4">
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: colors.foreground,
            marginBottom: 12,
          }}
        >
          訂單列表
        </Text>

        {/* Filter Tabs */}
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
          <TouchableOpacity
            onPress={() => setFilter("all")}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: filter === "all" ? colors.primary : colors.surface,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: filter === "all" ? "#fff" : colors.muted,
              }}
            >
              全部 ({orders.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFilter("pending_payment")}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: filter === "pending_payment" ? "#3B82F6" : colors.surface,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "600",
                color: filter === "pending_payment" ? "#fff" : colors.muted,
              }}
            >
              待核對匯款
            </Text>
            {pendingPaymentCount > 0 && (
              <View
                style={{
                  backgroundColor: filter === "pending_payment" ? "#fff" : "#EF4444",
                  borderRadius: 8,
                  minWidth: 16,
                  height: 16,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "bold",
                    color: filter === "pending_payment" ? "#3B82F6" : "#fff",
                  }}
                >
                  {pendingPaymentCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <Text style={{ color: colors.muted }}>載入中...</Text>
          </View>
        ) : filteredOrders.length === 0 ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <Text style={{ color: colors.muted }}>
              {filter === "pending_payment" ? "沒有待核對的匯款" : "暫無訂單"}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredOrders}
            renderItem={renderOrderItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>

      {/* Payment Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDetailModal(false)}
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
              匯款核對
            </Text>

            {selectedOrder && (
              <View style={{ gap: 12 }}>
                {/* Order Info */}
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 8,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 12, color: colors.muted }}>訂單編號</Text>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.foreground }}>
                      {selectedOrder.orderNumber}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 12, color: colors.muted }}>商品總金額</Text>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: colors.foreground }}>
                      NT${(selectedOrder.totalAmount / 100).toLocaleString()}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ fontSize: 12, color: colors.muted }}>需匯款金額</Text>
                    <Text style={{ fontSize: 12, fontWeight: "bold", color: colors.primary }}>
                      NT${selectedOrder.transferAmount ? (selectedOrder.transferAmount / 100).toLocaleString() : "未知"}
                    </Text>
                  </View>
                </View>

                {/* Payment Info */}
                <View
                  style={{
                    backgroundColor: "#EFF6FF",
                    borderRadius: 8,
                    padding: 12,
                    gap: 6,
                    borderWidth: 1,
                    borderColor: "#BFDBFE",
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: "bold", color: "#1E40AF", marginBottom: 4 }}>
                    買家回傳資訊
                  </Text>
                  {selectedOrder.bankLastFiveDigits && (
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>匯款帳號末五碼</Text>
                      <Text style={{ fontSize: 14, fontWeight: "bold", color: "#1E40AF", letterSpacing: 2 }}>
                        {selectedOrder.bankLastFiveDigits}
                      </Text>
                    </View>
                  )}
                  {selectedOrder.paymentTime && (
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>匯款時間點</Text>
                      <Text style={{ fontSize: 12, fontWeight: "600", color: "#1E40AF" }}>
                        {selectedOrder.paymentTime}
                      </Text>
                    </View>
                  )}
                  {selectedOrder.paymentSubmittedAt && (
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 12, color: "#64748B" }}>回傳時間</Text>
                      <Text style={{ fontSize: 11, color: "#64748B" }}>
                        {new Date(selectedOrder.paymentSubmittedAt).toLocaleString("zh-TW")}
                      </Text>
                    </View>
                  )}
                  {!selectedOrder.bankLastFiveDigits && !selectedOrder.paymentTime && (
                    <Text style={{ fontSize: 12, color: "#64748B", fontStyle: "italic" }}>
                      買家尚未回傳匯款資訊
                    </Text>
                  )}
                </View>

                {/* Action Buttons */}
                {selectedOrder.paymentStatus === "payment_submitted" && (
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: "#EF4444",
                        borderRadius: 8,
                        paddingVertical: 12,
                        alignItems: "center",
                      }}
                      onPress={() => handleRejectPayment(selectedOrder)}
                    >
                      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>
                        駁回
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{
                        flex: 2,
                        backgroundColor: "#10B981",
                        borderRadius: 8,
                        paddingVertical: 12,
                        alignItems: "center",
                      }}
                      onPress={() => handleApprovePayment(selectedOrder)}
                    >
                      <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>
                        核准匯款
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {selectedOrder.paymentStatus === "payment_verified" && (
                  <View
                    style={{
                      backgroundColor: "#D1FAE5",
                      borderRadius: 8,
                      padding: 12,
                      alignItems: "center",
                      flexDirection: "row",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MaterialIcons name="check-circle" size={18} color="#10B981" />
                    <Text style={{ fontSize: 14, fontWeight: "600", color: "#10B981" }}>
                      已核准
                    </Text>
                  </View>
                )}

                {selectedOrder.paymentStatus === "awaiting_payment" && (
                  <View
                    style={{
                      backgroundColor: "#FEF3C7",
                      borderRadius: 8,
                      padding: 12,
                      alignItems: "center",
                    }}
                  >
                    <Text style={{ fontSize: 12, color: "#92400E" }}>
                      買家尚未完成匯款
                    </Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={{
                backgroundColor: colors.border,
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
                marginTop: 16,
              }}
              onPress={() => setShowDetailModal(false)}
            >
              <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}>
                關閉
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Status Update Modal (for non-preorder orders) */}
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
                <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 4 }}>
                  訂單編號
                </Text>
                <Text style={{ fontSize: 14, fontWeight: "600", color: colors.foreground }}>
                  {selectedOrder.orderNumber}
                </Text>
              </View>
            )}

            <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 8 }}>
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
              <Text style={{ color: colors.foreground, fontSize: 14, fontWeight: "600" }}>
                關閉
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
