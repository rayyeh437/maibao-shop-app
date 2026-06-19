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
} from "react-native";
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
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
  });

  const { data: categoriesData } = trpc.admin.categories.list.useQuery();
  const createMutation = trpc.admin.categories.create.useMutation();
  const updateMutation = trpc.admin.categories.update.useMutation();
  const deleteMutation = trpc.admin.categories.delete.useMutation();

  useEffect(() => {
    if (categoriesData) {
      setCategories(categoriesData as Category[]);
      setLoading(false);
    }
  }, [categoriesData]);

  const handleOpenModal = (category?: Category) => {
    if (category) {
      setEditingId(category.id);
      setFormData({
        name: category.name,
        slug: category.slug,
        description: category.description || "",
      });
    } else {
      setEditingId(null);
      setFormData({
        name: "",
        slug: "",
        description: "",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      name: "",
      slug: "",
      description: "",
    });
  };

  const handleSave = async () => {
    if (!formData.name || !formData.slug) {
      Alert.alert("錯誤", "請填寫分類名稱和 Slug");
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
        });
        Alert.alert("成功", "分類已更新");
      } else {
        await createMutation.mutateAsync({
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
        });
        Alert.alert("成功", "分類已新增");
      }
      handleCloseModal();
      // Refetch categories
      window.location.reload();
    } catch (error) {
      Alert.alert("錯誤", "保存失敗，請重試");
    }
  };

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
              await deleteMutation.mutateAsync({ id });
              Alert.alert("成功", "分類已刪除");
              // Refetch categories
              window.location.reload();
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
                maxHeight: "80%",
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
                  {editingId ? "編輯分類" : "新增分類"}
                </Text>
                <TouchableOpacity onPress={handleCloseModal}>
                  <MaterialIcons name="close" size={24} color={colors.foreground} />
                </TouchableOpacity>
              </View>

              <ScrollView>
                <View style={{ gap: 16 }}>
                  {/* Name */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      分類名稱 *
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
                      placeholder="輸入分類名稱"
                      placeholderTextColor={colors.muted}
                      value={formData.name}
                      onChangeText={(text) =>
                        setFormData({ ...formData, name: text })
                      }
                    />
                  </View>

                  {/* Slug */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      Slug *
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
                      placeholder="輸入 Slug（英文）"
                      placeholderTextColor={colors.muted}
                      value={formData.slug}
                      onChangeText={(text) =>
                        setFormData({ ...formData, slug: text })
                      }
                    />
                  </View>

                  {/* Description */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      描述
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
                        minHeight: 80,
                        textAlignVertical: "top",
                      }}
                      placeholder="輸入分類描述"
                      placeholderTextColor={colors.muted}
                      value={formData.description}
                      onChangeText={(text) =>
                        setFormData({ ...formData, description: text })
                      }
                      multiline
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
