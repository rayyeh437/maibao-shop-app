import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";

interface AdminMenuItemProps {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
  color: string;
}

function AdminMenuItem({ icon, title, description, onPress, color }: AdminMenuItemProps) {
  const colors = useColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        marginBottom: 12,
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: 12,
          padding: 16,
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
              fontSize: 16,
              fontWeight: "600",
              color: colors.foreground,
              marginBottom: 4,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: colors.muted,
            }}
          >
            {description}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={24} color={colors.muted} />
      </View>
    </TouchableOpacity>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const colors = useColors();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem("adminToken");
      const user = await AsyncStorage.getItem("adminUsername");
      if (!token) {
        router.replace("/admin-login");
      } else {
        setIsAuthenticated(true);
        setUsername(user || "");
      }
    } catch (error) {
      router.replace("/admin-login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem("adminToken");
    await AsyncStorage.removeItem("adminUsername");
    router.replace("/admin-login");
  };

  if (loading) {
    return (
      <ScreenContainer className="p-4">
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>載入中...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const menuItems = [
    {
      icon: "dashboard",
      title: "數據統計",
      description: "銷售統計和業務趨勢",
      onPress: () => router.push("/admin/dashboard"),
      color: "#EC4899",
    },
    {
      icon: "shopping-cart",
      title: "商品管理",
      description: "新增、編輯、刪除商品",
      onPress: () => router.push("/admin/products"),
      color: "#3B82F6",
    },
    {
      icon: "category",
      title: "分類管理",
      description: "管理商品分類",
      onPress: () => router.push("/admin/categories"),
      color: "#8B5CF6",
    },
    {
      icon: "receipt",
      title: "訂單管理",
      description: "查看和管理訂單",
      onPress: () => router.push("/admin/orders"),
      color: "#EC4899",
    },
    {
      icon: "image-carousel",
      title: "輪播圖管理",
      description: "編輯首頁輪播圖",
      onPress: () => router.push("/admin/carousels"),
      color: "#F59E0B",
    },
    {
      icon: "notifications",
      title: "公告管理",
      description: "發佈公告和促銷信息",
      onPress: () => router.push("/admin/announcements"),
      color: "#10B981",
    },
    {
      icon: "send",
      title: "推播通知",
      description: "發送推播通知給使用者",
      onPress: () => router.push("/admin/send-notification" as any),
      color: "#EF4444",
    },
    {
      icon: "card-giftcard",
      title: "獎勵配置",
      description: "設定分享和推薦獎勵",
      onPress: () => router.push("/admin/reward-config" as any),
      color: "#06B6D4",
    },
    {
      icon: "local-offer",
      title: "優惠券管理",
      description: "建立和管理優惠券",
      onPress: () => router.push("/admin/coupons" as any),
      color: "#EC4899",
    },
  ];

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <View>
            <Text
              style={{
                fontSize: 24,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 4,
              }}
            >
              後台管理
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.muted,
              }}
            >
              歡迎，{username}
            </Text>
          </View>
          <TouchableOpacity
            style={{
              backgroundColor: colors.error,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 6,
            }}
            onPress={handleLogout}
          >
            <Text style={{ color: colors.background, fontWeight: "600", fontSize: 12 }}>
              登出
            </Text>
          </TouchableOpacity>
        </View>

        <View>
          {menuItems.map((item, index) => (
            <AdminMenuItem
              key={index}
              icon={item.icon}
              title={item.title}
              description={item.description}
              onPress={item.onPress}
              color={item.color}
            />
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
