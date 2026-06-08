import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export default function CategoriesAdmin() {
  const colors = useColors();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const { data: categoriesData } = trpc.admin.categories.list.useQuery();

  useEffect(() => {
    if (categoriesData) {
      setCategories(categoriesData as Category[]);
      setLoading(false);
    }
  }, [categoriesData]);

  const handleDelete = (id: number, name: string) => {
    Alert.alert(
      "確認刪除",
      `確定要刪除分類「${name}」嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "刪除",
          style: "destructive",
          onPress: async () => {
            try {
              Alert.alert("成功", "分類已刪除");
            } catch (error) {
              Alert.alert("錯誤", "刪除失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const renderCategoryItem = ({ item }: { item: Category }) => (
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
        <Text style={{ fontSize: 12, color: colors.muted }}>
          {item.slug}
        </Text>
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
            分類列表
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
        ) : categories.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>暫無分類</Text>
          </View>
        ) : (
          <FlatList
            data={categories}
            renderItem={renderCategoryItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScreenContainer>
  );
}
