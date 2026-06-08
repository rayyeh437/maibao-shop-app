import { ScrollView, Text, View, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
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

  const menuItems = [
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
  ];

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
            後台管理
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: colors.muted,
            }}
          >
            管理您的 SIMENG 賣場
          </Text>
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
