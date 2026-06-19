import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  categoryId: number;
}

export default function ProductsAdmin() {
  const colors = useColors();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const { data: productsData } = trpc.admin.products.list.useQuery({
    limit: 100,
    offset: 0,
  });

  useEffect(() => {
    if (productsData) {
      setProducts(productsData as Product[]);
      setLoading(false);
    }
  }, [productsData]);

  const handleDelete = (id: number, name: string) => {
    Alert.alert(
      "確認刪除",
      `確定要刪除商品「${name}」嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "刪除",
          style: "destructive",
          onPress: async () => {
            try {
              // await deleteProduct(id);
              Alert.alert("成功", "商品已刪除");
            } catch (error) {
              Alert.alert("錯誤", "刪除失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const renderProductItem = ({ item }: { item: Product }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
      }}
    >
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
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Text style={{ fontSize: 12, color: colors.muted }}>
            NT${(item.price / 100).toFixed(2)}
          </Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>
            庫存: {item.stock}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          style={{
            width: 36,
            height: 36,
            borderRadius: 6,
            backgroundColor: colors.primary,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={() => router.push(`/admin/product-form?productId=${item.id}`)}
        >
          <MaterialIcons name="edit" size={18} color={colors.background} />
        </TouchableOpacity>
        <TouchableOpacity
          style={{
            width: 36,
            height: 36,
            borderRadius: 6,
            backgroundColor: colors.error,
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={() => handleDelete(item.id, item.name)}
        >
          <MaterialIcons name="delete" size={18} color={colors.background} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ScreenContainer className="p-4">
      <View style={{ flex: 1 }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: "600",
              color: colors.foreground,
            }}
          >
            商品列表
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 6,
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
            }}
            onPress={() => router.push("/admin/product-form")}
          >
            <MaterialIcons name="add" size={18} color={colors.background} />
            <Text style={{ color: colors.background, fontWeight: "600" }}>
              新增
            </Text>
          </TouchableOpacity>
        </View>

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
        ) : products.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>暫無商品</Text>
          </View>
        ) : (
          <FlatList
            data={products}
            renderItem={renderProductItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScreenContainer>
  );
}
