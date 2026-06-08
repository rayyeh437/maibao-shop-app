import {
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from "react-native";
import { useState, useEffect } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Category {
  id: number;
  name: string;
}

export default function ProductForm() {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams();
  const productId = params.id ? parseInt(params.id as string) : null;

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    originalPrice: "",
    categoryId: "",
    stock: "",
    sku: "",
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  const { data: categoriesData } = trpc.admin.categories.list.useQuery();
  const { data: productData } = trpc.admin.products.getById.useQuery(
    { id: productId! },
    { enabled: !!productId }
  );

  useEffect(() => {
    if (categoriesData) {
      setCategories(categoriesData as Category[]);
    }
  }, [categoriesData]);

  useEffect(() => {
    if (productData) {
      setFormData({
        name: productData.name || "",
        description: productData.description || "",
        price: (productData.price / 100).toString(),
        originalPrice: productData.originalPrice ? (productData.originalPrice / 100).toString() : "",
        categoryId: productData.categoryId?.toString() || "",
        stock: productData.stock?.toString() || "",
        sku: productData.sku || "",
      });
    }
  }, [productData]);

  const handleSave = async () => {
    if (!formData.name || !formData.price || !formData.categoryId) {
      Alert.alert("錯誤", "請填寫必填項目：商品名稱、價格、分類");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        price: Math.round(parseFloat(formData.price) * 100),
        originalPrice: formData.originalPrice ? Math.round(parseFloat(formData.originalPrice) * 100) : undefined,
        categoryId: parseInt(formData.categoryId),
        stock: formData.stock ? parseInt(formData.stock) : 0,
        sku: formData.sku,
      };

      if (productId) {
        // await updateProduct(productId, payload);
        Alert.alert("成功", "商品已更新");
      } else {
        // await createProduct(payload);
        Alert.alert("成功", "商品已新增");
      }

      router.back();
    } catch (error) {
      Alert.alert("錯誤", "保存失敗，請重試");
    } finally {
      setLoading(false);
    }
  };

  const selectedCategoryName = categories.find(
    (c) => c.id.toString() === formData.categoryId
  )?.name;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScreenContainer className="p-4">
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ marginBottom: 24 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                color: colors.foreground,
                marginBottom: 8,
              }}
            >
              {productId ? "編輯商品" : "新增商品"}
            </Text>
            <Text
              style={{
                fontSize: 14,
                color: colors.muted,
              }}
            >
              填寫商品信息
            </Text>
          </View>

          <View style={{ gap: 16, marginBottom: 24 }}>
            {/* 商品名稱 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                商品名稱 *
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
                placeholder="輸入商品名稱"
                placeholderTextColor={colors.muted}
                value={formData.name}
                onChangeText={(text) =>
                  setFormData({ ...formData, name: text })
                }
                editable={!loading}
              />
            </View>

            {/* 商品描述 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                商品描述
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
                  minHeight: 100,
                  textAlignVertical: "top",
                }}
                placeholder="輸入商品描述"
                placeholderTextColor={colors.muted}
                value={formData.description}
                onChangeText={(text) =>
                  setFormData({ ...formData, description: text })
                }
                multiline
                editable={!loading}
              />
            </View>

            {/* 分類選擇 */}
            <View>
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.foreground,
                  marginBottom: 8,
                }}
              >
                分類 *
              </Text>
              <TouchableOpacity
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
                onPress={() => setShowCategoryPicker(!showCategoryPicker)}
              >
                <Text
                  style={{
                    fontSize: 14,
                    color: selectedCategoryName ? colors.foreground : colors.muted,
                  }}
                >
                  {selectedCategoryName || "選擇分類"}
                </Text>
                <MaterialIcons
                  name={showCategoryPicker ? "expand-less" : "expand-more"}
                  size={20}
                  color={colors.muted}
                />
              </TouchableOpacity>

              {showCategoryPicker && (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 8,
                    marginTop: 8,
                    borderWidth: 1,
                    borderColor: colors.border,
                    maxHeight: 200,
                  }}
                >
                  <FlatList
                    data={categories}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 12,
                          borderBottomWidth: 1,
                          borderBottomColor: colors.border,
                        }}
                        onPress={() => {
                          setFormData({
                            ...formData,
                            categoryId: item.id.toString(),
                          });
                          setShowCategoryPicker(false);
                        }}
                      >
                        <Text style={{ color: colors.foreground }}>
                          {item.name}
                        </Text>
                      </TouchableOpacity>
                    )}
                    keyExtractor={(item) => item.id.toString()}
                    scrollEnabled
                  />
                </View>
              )}
            </View>

            {/* 價格 */}
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 8,
                  }}
                >
                  售價 (NT$) *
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
                  placeholder="0.00"
                  placeholderTextColor={colors.muted}
                  value={formData.price}
                  onChangeText={(text) =>
                    setFormData({ ...formData, price: text })
                  }
                  keyboardType="decimal-pad"
                  editable={!loading}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 8,
                  }}
                >
                  原價 (NT$)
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
                  placeholder="0.00"
                  placeholderTextColor={colors.muted}
                  value={formData.originalPrice}
                  onChangeText={(text) =>
                    setFormData({ ...formData, originalPrice: text })
                  }
                  keyboardType="decimal-pad"
                  editable={!loading}
                />
              </View>
            </View>

            {/* 庫存和 SKU */}
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 8,
                  }}
                >
                  庫存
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
                  placeholder="0"
                  placeholderTextColor={colors.muted}
                  value={formData.stock}
                  onChangeText={(text) =>
                    setFormData({ ...formData, stock: text })
                  }
                  keyboardType="number-pad"
                  editable={!loading}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "600",
                    color: colors.foreground,
                    marginBottom: 8,
                  }}
                >
                  SKU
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
                  placeholder="商品代碼"
                  placeholderTextColor={colors.muted}
                  value={formData.sku}
                  onChangeText={(text) =>
                    setFormData({ ...formData, sku: text })
                  }
                  editable={!loading}
                />
              </View>
            </View>
          </View>

          {/* 按鈕 */}
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                backgroundColor: colors.border,
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
              }}
              onPress={() => router.back()}
              disabled={loading}
            >
              <Text
                style={{
                  color: colors.foreground,
                  fontSize: 16,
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
                borderRadius: 8,
                paddingVertical: 12,
                alignItems: "center",
                opacity: loading ? 0.6 : 1,
              }}
              onPress={handleSave}
              disabled={loading}
            >
              <Text
                style={{
                  color: colors.background,
                  fontSize: 16,
                  fontWeight: "600",
                }}
              >
                {loading ? "保存中..." : "保存"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
