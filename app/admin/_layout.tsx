import { Stack } from "expo-router";
import { useColors } from "@/hooks/use-colors";

export default function AdminLayout() {
  const colors = useColors();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.background,
        headerTitleStyle: {
          fontWeight: "bold",
          color: colors.background,
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "後台管理",
        }}
      />
      <Stack.Screen
        name="categories"
        options={{
          title: "分類管理",
        }}
      />
      <Stack.Screen
        name="products"
        options={{
          title: "商品管理",
        }}
      />
      <Stack.Screen
        name="orders"
        options={{
          title: "訂單管理",
        }}
      />
      <Stack.Screen
        name="carousels"
        options={{
          title: "輪播圖管理",
        }}
      />
      <Stack.Screen
        name="announcements"
        options={{
          title: "公告管理",
        }}
      />
      <Stack.Screen
        name="product-form"
        options={{
          title: "商品表單",
        }}
      />
      <Stack.Screen
        name="dashboard"
        options={{
          title: "數據統計",
        }}
      />
    </Stack>
  );
}
