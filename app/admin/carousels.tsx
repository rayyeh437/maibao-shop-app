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
  Image,
} from "react-native";
import { useState, useEffect } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as ImagePicker from "expo-image-picker";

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
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    image: "",
    link: "",
    order: "0",
  });
  const [isUploading, setIsUploading] = useState(false);

  const { data: carouselsData } = trpc.admin.carousels.list.useQuery();
  const createMutation = trpc.admin.carousels.create.useMutation();
  const updateMutation = trpc.admin.carousels.update.useMutation();
  const deleteMutation = trpc.admin.carousels.delete.useMutation();

  useEffect(() => {
    if (carouselsData) {
      setCarousels(carouselsData as Carousel[]);
      setLoading(false);
    }
  }, [carouselsData]);

  const handleOpenModal = (carousel?: Carousel) => {
    if (carousel) {
      setEditingId(carousel.id);
      setFormData({
        title: carousel.title,
        image: carousel.image,
        link: carousel.link || "",
        order: carousel.order.toString(),
      });
    } else {
      setEditingId(null);
      setFormData({
        title: "",
        image: "",
        link: "",
        order: "0",
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingId(null);
    setFormData({
      title: "",
      image: "",
      link: "",
      order: "0",
    });
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setIsUploading(true);
        try {
          const uploadFormData = new FormData();
          uploadFormData.append("file", {
            uri: asset.uri,
            type: asset.type === "image" ? "image/jpeg" : "image/png",
            name: asset.fileName || `carousel-${Date.now()}.jpg`,
          } as any);

          const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || "http://127.0.0.1:3000";
          const response = await fetch(`${apiBaseUrl}/api/admin/upload-image`, {
            method: "POST",
            body: uploadFormData,
            headers: {
              Accept: "application/json",
            },
          });

          if (!response.ok) {
            throw new Error("Upload failed");
          }

          const data = await response.json();
          if (data.url) {
            setFormData({ ...formData, image: data.url });
            Alert.alert("成功", "圖片上傳成功");
          } else {
            Alert.alert("錯誤", "上傳失敗，請重試");
          }
        } catch (error) {
          Alert.alert("錯誤", "上傳圖片失敗，請重試");
        } finally {
          setIsUploading(false);
        }
      }
    } catch (error) {
      Alert.alert("錯誤", "選擇圖片失敗");
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.image) {
      Alert.alert("錯誤", "請填寫標題和上傳圖片");
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          title: formData.title,
          image: formData.image,
          link: formData.link,
          order: parseInt(formData.order),
        });
        Alert.alert("成功", "輪播圖已更新");
      } else {
        await createMutation.mutateAsync({
          title: formData.title,
          image: formData.image,
          link: formData.link,
          order: parseInt(formData.order),
        });
        Alert.alert("成功", "輪播圖已新增");
      }
      handleCloseModal();
      // Refetch carousels
      window.location.reload();
    } catch (error) {
      Alert.alert("錯誤", "保存失敗，請重試");
    }
  };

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
              await deleteMutation.mutateAsync({ id });
              Alert.alert("成功", "輪播圖已刪除");
              // Refetch carousels
              window.location.reload();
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
                  {editingId ? "編輯輪播圖" : "新增輪播圖"}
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
                      placeholder="輸入輪播圖標題"
                      placeholderTextColor={colors.muted}
                      value={formData.title}
                      onChangeText={(text) =>
                        setFormData({ ...formData, title: text })
                      }
                    />
                  </View>

                  {/* Image */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      圖片 *
                    </Text>
                    {formData.image && (
                      <Image
                        source={{ uri: formData.image }}
                        style={{
                          width: "100%",
                          height: 150,
                          borderRadius: 8,
                          marginBottom: 12,
                          backgroundColor: colors.border,
                        }}
                        resizeMode="cover"
                      />
                    )}
                    <TouchableOpacity
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        borderWidth: 1,
                        borderColor: colors.primary,
                        flexDirection: "row",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: 8,
                      }}
                      onPress={handlePickImage}
                      disabled={isUploading}
                    >
                      <MaterialIcons name="image" size={20} color={colors.primary} />
                      <Text style={{ color: colors.primary, fontWeight: "600" }}>
                        {isUploading ? "上傳中..." : "選擇圖片"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Link */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      連結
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
                      placeholder="輸入連結（可選）"
                      placeholderTextColor={colors.muted}
                      value={formData.link}
                      onChangeText={(text) =>
                        setFormData({ ...formData, link: text })
                      }
                    />
                  </View>

                  {/* Order */}
                  <View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: "600",
                        color: colors.foreground,
                        marginBottom: 8,
                      }}
                    >
                      順序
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
                      placeholder="輸入順序"
                      placeholderTextColor={colors.muted}
                      value={formData.order}
                      onChangeText={(text) =>
                        setFormData({ ...formData, order: text })
                      }
                      keyboardType="numeric"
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
                      disabled={isUploading}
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
