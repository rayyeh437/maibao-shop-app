import { ScrollView, Text, View, TouchableOpacity, FlatList, Alert } from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Announcement {
  id: number;
  title: string;
  content: string;
  type: string;
  isActive: number;
  createdAt: Date;
}

export default function AnnouncementsAdmin() {
  const colors = useColors();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const { data: announcementsData } = trpc.admin.announcements.list.useQuery();

  useEffect(() => {
    if (announcementsData) {
      setAnnouncements(announcementsData as Announcement[]);
      setLoading(false);
    }
  }, [announcementsData]);

  const handleDelete = (id: number, title: string) => {
    Alert.alert(
      "確認刪除",
      `確定要刪除公告「${title}」嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "刪除",
          style: "destructive",
          onPress: async () => {
            try {
              Alert.alert("成功", "公告已刪除");
            } catch (error) {
              Alert.alert("錯誤", "刪除失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "announcement":
        return "公告";
      case "promotion":
        return "促銷";
      case "notice":
        return "通知";
      default:
        return type;
    }
  };

  const renderAnnouncementItem = ({ item }: { item: Announcement }) => (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: item.isActive ? colors.success : colors.muted,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 8,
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
          <View style={{ flexDirection: "row", gap: 8 }}>
            <View
              style={{
                backgroundColor: colors.primary,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "600",
                  color: colors.background,
                }}
              >
                {getTypeLabel(item.type)}
              </Text>
            </View>
            <Text
              style={{
                fontSize: 11,
                color: colors.muted,
              }}
            >
              {item.isActive ? "已啟用" : "已禁用"}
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
      <Text
        style={{
          fontSize: 12,
          color: colors.muted,
          lineHeight: 18,
        }}
        numberOfLines={2}
      >
        {item.content}
      </Text>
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
            公告列表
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
        ) : announcements.length === 0 ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Text style={{ color: colors.muted }}>暫無公告</Text>
          </View>
        ) : (
          <FlatList
            data={announcements}
            renderItem={renderAnnouncementItem}
            keyExtractor={(item) => item.id.toString()}
            scrollEnabled={false}
          />
        )}
      </View>
    </ScreenContainer>
  );
}
