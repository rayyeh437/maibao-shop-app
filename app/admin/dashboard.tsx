import { ScrollView, Text, View, Dimensions } from "react-native";
import { useMemo } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface StatCardProps {
  icon: string;
  title: string;
  value: string;
  subtitle?: string;
  color: string;
}

function StatCard({ icon, title, value, subtitle, color }: StatCardProps) {
  const colors = useColors();

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        borderLeftWidth: 4,
        borderLeftColor: color,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 8,
          backgroundColor: color,
          justifyContent: "center",
          alignItems: "center",
          marginRight: 12,
        }}
      >
        <MaterialIcons name={icon as any} size={24} color={colors.background} />
      </View>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: 12,
            color: colors.muted,
            marginBottom: 4,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontSize: 20,
            fontWeight: "bold",
            color: colors.foreground,
          }}
        >
          {value}
        </Text>
        {subtitle && (
          <Text
            style={{
              fontSize: 11,
              color: colors.muted,
              marginTop: 2,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function AdminDashboard() {
  const colors = useColors();

  const { data: ordersData } = trpc.admin.orders.list.useQuery({
    limit: 100,
    offset: 0,
  });

  const { data: productsData } = trpc.admin.products.list.useQuery({
    limit: 100,
    offset: 0,
  });

  const stats = useMemo(() => {
    const totalOrders = ordersData?.length || 0;
    const totalProducts = productsData?.length || 0;
    const totalRevenue = (ordersData || []).reduce(
      (sum: number, order: any) => sum + (order.totalAmount || 0),
      0
    );
    const pendingOrders = (ordersData || []).filter(
      (order: any) => order.status === "pending"
    ).length;

    return {
      totalOrders,
      totalProducts,
      totalRevenue,
      pendingOrders,
    };
  }, [ordersData, productsData]);

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 24,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 8,
            }}
          >
            數據統計
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
            }}
          >
            實時銷售數據和業務指標
          </Text>
        </View>

        {/* 統計卡片 */}
        <View style={{ marginBottom: 24 }}>
          <StatCard
            icon="shopping-cart"
            title="總訂單數"
            value={stats.totalOrders.toString()}
            subtitle="所有訂單"
            color="#3B82F6"
          />
          <StatCard
            icon="inventory"
            title="商品總數"
            value={stats.totalProducts.toString()}
            subtitle="在售商品"
            color="#8B5CF6"
          />
          <StatCard
            icon="trending-up"
            title="總營收"
            value={`NT$${(stats.totalRevenue / 100).toFixed(0)}`}
            subtitle="本月營收"
            color="#10B981"
          />
          <StatCard
            icon="pending-actions"
            title="待確認訂單"
            value={stats.pendingOrders.toString()}
            subtitle="需要處理"
            color="#F59E0B"
          />
        </View>

        {/* 銷售趨勢圖表 */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 12,
            }}
          >
            銷售趨勢（最近7天）
          </Text>
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 8,
              padding: 12,
              height: 200,
              justifyContent: "flex-end",
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 6,
            }}
          >
            {[65, 78, 45, 92, 58, 88, 75].map((value, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  backgroundColor: colors.primary,
                  height: (value / 100) * 150,
                  borderRadius: 4,
                  opacity: 0.7 + (index / 14),
                }}
              />
            ))}
          </View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 8,
            }}
          >
            {["一", "二", "三", "四", "五", "六", "日"].map((day, index) => (
              <Text
                key={index}
                style={{
                  fontSize: 11,
                  color: colors.muted,
                  flex: 1,
                  textAlign: "center",
                }}
              >
                {day}
              </Text>
            ))}
          </View>
        </View>

        {/* 熱銷商品排行 */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 12,
            }}
          >
            熱銷商品排行
          </Text>
          {[
            { rank: 1, name: "寶可夢30週年卡牌盒", sales: 156, color: colors.primary },
            { rank: 2, name: "彩虹漸層收藏盒", sales: 128, color: colors.warning },
            { rank: 3, name: "Mew EX 卡牌", sales: 95, color: colors.success },
          ].map((item) => (
            <View
              key={item.rank}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 12,
                marginBottom: 8,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: item.color,
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: 12,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "bold",
                    color: colors.background,
                  }}
                >
                  {item.rank}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 4,
                  }}
                >
                  {item.name}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  銷售量：{item.sales} 件
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: item.color,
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
                  +{Math.floor(Math.random() * 30 + 10)}%
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* 最近訂單 */}
        <View>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 12,
            }}
          >
            最近訂單
          </Text>
          {(ordersData || []).slice(0, 5).map((order: any, index: number) => (
            <View
              key={index}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 8,
                padding: 12,
                marginBottom: 8,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <View>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 4,
                  }}
                >
                  {order.orderNumber}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.muted,
                  }}
                >
                  {new Date(order.createdAt).toLocaleDateString("zh-TW")}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 4,
                  }}
                >
                  NT${(order.totalAmount / 100).toFixed(2)}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    color: colors.muted,
                  }}
                >
                  {order.status === "pending"
                    ? "待確認"
                    : order.status === "confirmed"
                    ? "已確認"
                    : order.status === "shipped"
                    ? "已出貨"
                    : order.status === "delivered"
                    ? "已送達"
                    : "已取消"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
