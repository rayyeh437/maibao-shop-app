import {
  ScrollView,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from "react-native";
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

const ANNOUNCEMENT_TYPES = [
  { value: "announcement", label: "公告" },
  { value: "promotion", label: "促銷" },
  { value: "notice", label: "通知" },
];

export default function AnnouncementsAdmin() {
  const colors = useColors();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    type: "announcement",
    isActive: true,
  });

  const { data: announcementsData } = trpc.admin.announcements.list.useQuery();
  const createMutation = trpc.admin.announcements.create.useMutation();
  const updateMutation = trpc.admin.announcements.update.useMutation();
  const deleteMutation = trpc.admin.announcements.delete.useMutation();

  useEffect(() => {
    if (announcementsData) {
      setAnnouncements(announcementsData as Announcement[]);
      setLoading(false);
    }
  }, [announcementsData]);

  const handleOpenModal = (announcement?: Announcement) => {
    if (announcement) {
      setEditingId(announcement.id);
      setFormData({
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
        isActive: announcement.isActive === 1,
      });
    } else {
      setEditingId(null);
      setFormData({
        title: "",
        content: "",
        type: "announcement",
        isActive: true,
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      title: "",
      content: "",
      type: "announcement",
      isActive: true,
    });
  };

  const handleSave = async () => {
    if (!formData.title || !formData.content) {
      Alert.alert("錯誤", "請填寫標題和內容");
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          title: formData.title,
          content: formData.content,
          type: formData.type as "announcement" | "promotion" | "notice",
        });
        Alert.alert("成功", "公告已更新");
      } else {
        await createMutation.mutateAsync({
          title: formData.title,
          content: formData.content,
          type: formData.type as "announcement" | "promotion" | "notice",
        });
        Alert.alert("成功", "公告已新增");
      }
      handleCloseModal();
      // Refetch announcements
      window.location.reload();
    } catch (error) {
      Alert.alert("錯誤", "保存失敗，請重試");
    }
  };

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
              await deleteMutation.mutateAsync({ id });
              Alert.alert("成功", "公告已刪除");
              // Refetch announcements
              window.location.reload();
            } catch (error) {
              Alert.alert("錯誤", "刪除失敗，請重試");
            }
          },
        },
      ]
    );
  };

  const getTypeLabel = (type: string) => {
    const found = ANNOUNCEMENT_TYPES.find((t) => t.value === type);
    return found ? found.label : type;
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
            onPress={() => handleOpenModal(item)}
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
            onPress={() => handleOpenModal()}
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

      {/* Add/Edit Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0, 0, 0, 0.5)",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                backgroundColor: colors.background,
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                padding: 16,
                maxHeight: "90%",
              }}
            >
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
                  {editingId ? "編輯公告" : "新增公告"}
                </Text>
                <TouchableOpacity onPress={handleCloseModal}>
                  <MaterialIcons name="close" size={24} color={colors.foreground} />
                </TouchableOpacity>
              </View>

              <ScrollView>
                <View style={{ gap: 16 }}>
                  {/* Title */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      標題 *
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        fontSize: 14,
                        color: colors.foreground,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                      placeholder="輸入公告標題"
                      placeholderTextColor={colors.muted}
                      value={formData.title}
                      onChangeText={(text) =>
                        setFormData({ ...formData, title: text })
                      }
                    />
                  </View>

                  {/* Content */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      內容 *
                    </Text>
                    <TextInput
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        fontSize: 14,
                        color: colors.foreground,
                        borderWidth: 1,
                        borderColor: colors.border,
                        minHeight: 120,
                        textAlignVertical: "top",
                      }}
                      placeholder="輸入公告內容"
                      placeholderTextColor={colors.muted}
                      value={formData.content}
                      onChangeText={(text) =>
                        setFormData({ ...formData, content: text })
                      }
                      multiline
                    />
                  </View>

                  {/* Type */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      類型
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      {ANNOUNCEMENT_TYPES.map((type) => (
                        <TouchableOpacity
                          key={type.value}
                          style={{
                            flex: 1,
                            backgroundColor:
                              formData.type === type.value
                                ? colors.primary
                                : colors.surface,
                            paddingVertical: 10,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor:
                              formData.type === type.value
                                ? colors.primary
                                : colors.border,
                            alignItems: "center",
                          }}
                          onPress={() =>
                            setFormData({ ...formData, type: type.value })
                          }
                        >
                          <Text
                            style={{
                              color:
                                formData.type === type.value
                                  ? colors.background
                                  : colors.foreground,
                              fontWeight: "600",
                            }}
                          >
                            {type.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Active Toggle */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      backgroundColor: colors.surface,
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                      }}
                    >
                      啟用
                    </Text>
                    <Switch
                      value={formData.isActive}
                      onValueChange={(value) =>
                        setFormData({ ...formData, isActive: value })
                      }
                      trackColor={{
                        false: colors.border,
                        true: colors.primary,
                      }}
                      thumbColor={colors.background}
                    />
                  </View>

                  {/* Buttons */}
                  <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: colors.border,
                        paddingVertical: 12,
                        borderRadius: 8,
                        alignItems: "center",
                      }}
                      onPress={handleCloseModal}
                    >
                      <Text
                        style={{
                          color: colors.foreground,
                          fontWeight: "600",
                        }}
                      >
                        取消
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        backgroundColor: colors.primary,
                        paddingVertical: 12,
                        borderRadius: 8,
                        alignItems: "center",
                      }}
                      onPress={handleSave}
                    >
                      <Text
                        style={{
                          color: colors.background,
                          fontWeight: "600",
                        }}
                      >
                        保存
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}
