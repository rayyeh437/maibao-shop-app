import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

interface Coupon {
  id: number;
  code: string;
  description: string | null;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function CouponManagementScreen() {
  const router = useRouter();
  const colors = useColors();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: 0,
    maxUses: "",
    expiresAt: "",
  });

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      setLoading(true);
      // TODO: Call API to fetch coupons
      // const result = await trpc.admin.getCoupons.query();
      // setCoupons(result);
      setCoupons([]);
    } catch (error) {
      Alert.alert("錯誤", "無法載入優惠券列表");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCoupon = async () => {
    if (!formData.code.trim()) {
      Alert.alert("驗證失敗", "請輸入優惠券代碼");
      return;
    }

    if (formData.discountValue <= 0) {
      Alert.alert("驗證失敗", "折扣金額必須大於 0");
      return;
    }

    try {
      // TODO: Call API to create coupon
      // await trpc.admin.createCoupon.mutate({
      //   code: formData.code,
      //   description: formData.description || null,
      //   discountType: formData.discountType,
      //   discountValue: formData.discountValue,
      //   maxUses: formData.maxUses ? parseInt(formData.maxUses) : null,
      //   expiresAt: formData.expiresAt || null,
      // });

      Alert.alert("成功", "優惠券已建立");
      setFormData({
        code: "",
        description: "",
        discountType: "percentage",
        discountValue: 0,
        maxUses: "",
        expiresAt: "",
      });
      setShowForm(false);
      loadCoupons();
    } catch (error) {
      Alert.alert("錯誤", "無法建立優惠券");
    }
  };

  const handleDeleteCoupon = async (id: number) => {
    Alert.alert("確認刪除", "確定要刪除此優惠券嗎？", [
      { text: "取消", onPress: () => {} },
      {
        text: "刪除",
        onPress: async () => {
          try {
            // TODO: Call API to delete coupon
            // await trpc.admin.deleteCoupon.mutate({ id });
            Alert.alert("成功", "優惠券已刪除");
            loadCoupons();
          } catch (error) {
            Alert.alert("錯誤", "無法刪除優惠券");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-border">
        <View className="flex-row items-center gap-2">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground">
            優惠券管理
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowForm(!showForm)}
          className="bg-primary px-3 py-2 rounded-lg"
        >
          <MaterialIcons name="add" size={20} color="white" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="p-4 gap-4">
          {/* Create Form */}
          {showForm && (
            <View className="bg-surface rounded-lg p-4 gap-3 border border-primary/20">
              <Text className="text-lg font-bold text-foreground">
                新增優惠券
              </Text>

              {/* Code Input */}
              <View className="gap-1">
                <Text className="text-sm font-semibold text-foreground">
                  優惠券代碼
                </Text>
                <TextInput
                  placeholder="例如: SUMMER2024"
                  value={formData.code}
                  onChangeText={(text) =>
                    setFormData({ ...formData, code: text })
                  }
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Description Input */}
              <View className="gap-1">
                <Text className="text-sm font-semibold text-foreground">
                  描述（可選）
                </Text>
                <TextInput
                  placeholder="優惠券描述"
                  value={formData.description}
                  onChangeText={(text) =>
                    setFormData({ ...formData, description: text })
                  }
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground"
                  placeholderTextColor={colors.muted}
                  multiline
                />
              </View>

              {/* Discount Type */}
              <View className="gap-2">
                <Text className="text-sm font-semibold text-foreground">
                  折扣類型
                </Text>
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() =>
                      setFormData({ ...formData, discountType: "percentage" })
                    }
                    className={`flex-1 py-2 px-3 rounded-lg border ${
                      formData.discountType === "percentage"
                        ? "bg-primary border-primary"
                        : "bg-background border-border"
                    }`}
                  >
                    <Text
                      className={`text-center font-semibold ${
                        formData.discountType === "percentage"
                          ? "text-white"
                          : "text-foreground"
                      }`}
                    >
                      百分比
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      setFormData({ ...formData, discountType: "fixed" as "percentage" | "fixed" })
                    }
                    className={`flex-1 py-2 px-3 rounded-lg border ${
                      (formData.discountType as string) === "fixed"
                        ? "bg-primary border-primary"
                        : "bg-background border-border"
                    }`}
                  >
                    <Text
                      className={`text-center font-semibold ${
                        (formData.discountType as string) === "fixed"
                          ? "text-white"
                          : "text-foreground"
                      }`}
                    >
                      固定金額
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Discount Value */}
              <View className="gap-1">
                <Text className="text-sm font-semibold text-foreground">
                  折扣{formData.discountType === "percentage" ? "百分比" : "金額"}
                </Text>
                <TextInput
                  placeholder="0"
                  value={String(formData.discountValue)}
                  onChangeText={(text) =>
                    setFormData({
                      ...formData,
                      discountValue: parseFloat(text) || 0,
                    })
                  }
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground"
                  placeholderTextColor={colors.muted}
                  keyboardType="decimal-pad"
                />
              </View>

              {/* Max Uses */}
              <View className="gap-1">
                <Text className="text-sm font-semibold text-foreground">
                  最大使用次數（留空表示無限）
                </Text>
                <TextInput
                  placeholder="100"
                  value={formData.maxUses}
                  onChangeText={(text) =>
                    setFormData({ ...formData, maxUses: text })
                  }
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                />
              </View>

              {/* Expiry Date */}
              <View className="gap-1">
                <Text className="text-sm font-semibold text-foreground">
                  過期日期（YYYY-MM-DD，留空表示永不過期）
                </Text>
                <TextInput
                  placeholder="2024-12-31"
                  value={formData.expiresAt}
                  onChangeText={(text) =>
                    setFormData({ ...formData, expiresAt: text })
                  }
                  className="bg-background border border-border rounded-lg px-3 py-2 text-foreground"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Action Buttons */}
              <View className="flex-row gap-2 mt-2">
                <TouchableOpacity
                  onPress={() => setShowForm(false)}
                  className="flex-1 bg-surface border border-border rounded-lg py-2"
                >
                  <Text className="text-center font-semibold text-foreground">
                    取消
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleCreateCoupon}
                  className="flex-1 bg-primary rounded-lg py-2"
                >
                  <Text className="text-center font-semibold text-white">
                    建立優惠券
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Coupons List */}
          {coupons.length === 0 ? (
            <View className="items-center justify-center py-12 gap-2">
              <MaterialIcons name="local-offer" size={48} color={colors.muted} />
              <Text className="text-lg font-semibold text-foreground">
                還沒有優惠券
              </Text>
              <Text className="text-sm text-muted text-center">
                點擊上方「+」按鈕新增優惠券
              </Text>
            </View>
          ) : (
            coupons.map((coupon) => (
              <View
                key={coupon.id}
                className="bg-surface rounded-lg p-4 border border-border gap-3"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 gap-1">
                    <Text className="text-lg font-bold text-foreground">
                      {coupon.code}
                    </Text>
                    {coupon.description && (
                      <Text className="text-sm text-muted">
                        {coupon.description}
                      </Text>
                    )}
                  </View>
                  <View className="items-end gap-1">
                    <Text className="text-lg font-bold text-primary">
                      {coupon.discountType === "percentage"
                        ? `${coupon.discountValue}%`
                        : `$${coupon.discountValue}`}
                    </Text>
                    <Text className="text-xs text-muted">
                      {coupon.usedCount}/{coupon.maxUses || "∞"} 次
                    </Text>
                  </View>
                </View>

                {coupon.expiresAt && (
                  <Text className="text-xs text-warning">
                    過期日期: {new Date(coupon.expiresAt).toLocaleDateString("zh-TW")}
                  </Text>
                )}

                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={() => handleDeleteCoupon(coupon.id)}
                    className="flex-1 bg-error/10 rounded-lg py-2"
                  >
                    <Text className="text-center font-semibold text-error">
                      刪除
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
