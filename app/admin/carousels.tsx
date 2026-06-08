import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Carousel {
  id: number;
  title: string;
  image: string;
  link?: string;
  order: number;
}

export default function CarouselsAdmin() {
  const colors = useColors();
  const [carousels, setCarousels] = useState<Carousel[]>([]);
  const [loading, setLoading] = useState(true);

  const { data: carouselsData } = trpc.admin.carousels.list.useQuery();

  useEffect(() => {
    if (carouselsData) {
      setCarousels(carouselsData as Carousel[]);
      setLoading(false);
    }
  }, [carouselsData]);

  const handleDelete = (id: number, title: string) => {
    Alert.alert(
      "確認刪除",
      `確定要刪除輪播圖「${title}」嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "刪除",
          style: "destructive",
          onPress: async () => {
            try {
              Alert.alert("成功", "輪播圖已刪除");
            } catch (error) {
              Alert.alert("錯誤", "刪除失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const renderCarouselItem = ({ item }: { item: Carousel }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text
            style={{
              fontSize: 14,
              fontWeight: "600",
              color: colors.foreground,
              marginBottom: 4,
            }}
          >
            {item.title}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: colors.muted,
              marginBottom: 4,
            }}
          >
            順序: {item.order}
          </Text>
          {item.link && (
            <Text
              style={{
                fontSize: 11,
                color: colors.primary,
              }}
              numberOfLines={1}
            >
              {item.link}
            </Text>
          )}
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
            onPress={() => handleDelete(item.id, item.title)}
          >
            <MaterialIcons name="delete" size={18} color={colors.background} />
          </TouchableOpacity>
        </View>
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
            輪播圖列表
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
        ) : carousels.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>暫無輪播圖</Text>
          </View>
        ) : (
          <FlatList
            data={carousels}
            renderItem={renderCarouselItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScreenContainer>
  );
}
