import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { TaiwanAddressSelector } from "@/components/taiwan-address-selector";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";
import { Toast } from "@/components/toast";

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  zipCode: string;
}

export default function EditProfileScreen() {
  // Import React hooks at the top is sufficient
  const router = useRouter();
  const colors = useColors();
  const { user, loading: authLoading } = useAuth();
  const { toasts, dismiss, success, error: showError } = useToast();
  
  // Use tRPC mutations
  const updateProfileMutation = trpc.auth.updateProfile.useMutation();
  const createAddressMutation = trpc.addresses.create.useMutation();
  
  const [profile, setProfile] = useState<UserProfile>({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    address: "",
    city: "",
    district: "",
    zipCode: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [phoneError, setPhoneError] = useState<string>("");

  useEffect(() => {
    // 等待用戶數據加載完成後再加載用戶資料
    if (!authLoading && user) {
      loadUserProfile();
    }
  }, [authLoading, user]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      // 使用用戶數據初始化表單
      if (user) {
        setProfile({
          name: user.name || "",
          email: user.email || "",
          phone: "",
          address: "",
          city: "",
          district: "",
          zipCode: "",
        });
      }
    } catch (error) {
      console.error("[EditProfile] Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const validatePhone = (phone: string): string => {
    if (!phone.trim()) {
      return "";
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length === 0) {
      return "";
    }
    if (digitsOnly.length < 10) {
      return "電話號碼至少需要 10 位數字";
    }
    if (digitsOnly.length > 10) {
      return "電話號碼最多 10 位數字";
    }
    if (!/^\d{10}$/.test(digitsOnly)) {
      return "電話號碼格式無效";
    }
    return "";
  };

  const handlePhoneChange = (text: string) => {
    setProfile({ ...profile, phone: text });
    const error = validatePhone(text);
    setPhoneError(error);
  };

  const handleSaveProfile = async () => {
    // 驗證必填字段
    if (!profile.name.trim()) {
      Alert.alert("驗證錯誤", "請輸入姓名");
      return;
    }

    // 驗證電話號碼
    const phoneValidationError = validatePhone(profile.phone);
    if (profile.phone && phoneValidationError) {
      setPhoneError(phoneValidationError);
      Alert.alert("驗證錯誤", phoneValidationError);
      return;
    }
    try {
      setSaving(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // 使用 tRPC 保存個人資料
      if (!user?.id) {
        throw new Error("User ID not found");
      }

      // 詳細記錄要發送的數據
      const updateData = {
        userId: user.id,
        name: profile.name,
        phone: profile.phone || undefined,
        address: profile.address || undefined,
        city: profile.city || undefined,
        district: profile.district || undefined,
        zipCode: profile.zipCode || undefined,
      };
      console.log("[EditProfile] Sending update data:", updateData);

      // 使用 tRPC mutation 更新個人資料
      const updateResult = await updateProfileMutation.mutateAsync(updateData);
      console.log("[EditProfile] Update result:", updateResult);

      if (!updateResult?.success) {
        throw new Error("Failed to update profile: " + JSON.stringify(updateResult));
      }

      // 如果填寶了地址，將其添加到儲存的地址列表並設管預設
      if (profile.address && profile.city && profile.district) {
        try {
          // 使用 tRPC 建立地址
          await createAddressMutation.mutateAsync({
            name: "個人資料地址",
            phone: profile.phone || "",
            address: profile.address,
            city: profile.city,
            district: profile.district,
            zipCode: profile.zipCode || undefined,
          });
        } catch (addressError) {
          console.warn("[EditProfile] Error saving address to saved-addresses:", addressError);
        }
      }

      success("個人資料已保存", 2000);
      setTimeout(() => router.back(), 500);
    } catch (error) {
      console.error("[EditProfile] Error saving profile:", error);
      showError(error instanceof Error ? error.message : "保存個人資料時出錯", 2000);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <ScreenContainer className="items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-0">
      <Toast toasts={toasts} onDismiss={dismiss} />
      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground flex-1 ml-4">
          編輯個人資料
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8 gap-6">
          {/* 姓名 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">姓名 *</Text>
            <TextInput
              value={profile.name}
              onChangeText={(text) => setProfile({ ...profile, name: text })}
              placeholder="請輸入姓名"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: colors.foreground,
                fontSize: 16,
                fontFamily: 'System',
              }}
              editable={!saving}
            />
          </View>

          {/* 電子郵件 (唯讀) */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">電子郵件</Text>
            <TextInput
              value={profile.email}
              placeholder="電子郵件"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: colors.foreground,
                fontSize: 16,
                fontFamily: 'System',
                backgroundColor: '#f5f5f5',
              }}
              editable={false}
            />
            <Text className="text-xs text-muted">電子郵件無法修改</Text>
          </View>

          {/* 電話 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">電話</Text>
            <TextInput
              value={profile.phone}
              onChangeText={handlePhoneChange}
              placeholder="請輸入電話號碼 (10位數字)"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: phoneError ? colors.error : colors.border,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: colors.foreground,
                fontSize: 16,
                fontFamily: 'System',
              }}
              keyboardType="phone-pad"
              editable={!saving}
              selectTextOnFocus
            />
            {phoneError ? (
              <Text className="text-xs font-medium" style={{ color: colors.error }}>
                {phoneError}
              </Text>
            ) : null}
          </View>

          {/* 地址 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">地址</Text>
            <TextInput
              value={profile.address}
              onChangeText={(text) => setProfile({ ...profile, address: text })}
              placeholder="請輸入街道地址"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: colors.foreground,
                fontSize: 16,
                fontFamily: 'System',
              }}
              editable={!saving}
            />
          </View>

          {/* 台灣地址選擇器 */}
          <TaiwanAddressSelector
            value={{
              city: profile.city,
              district: profile.district,
              zipCode: profile.zipCode,
            }}
            onChange={(data) =>
              setProfile({
                ...profile,
                city: data.city,
                district: data.district,
                zipCode: data.zipCode,
              })
            }
          />

          {/* 保存按鈕 */}
          <TouchableOpacity
            onPress={handleSaveProfile}
            disabled={saving}
            className="bg-primary rounded-lg py-4 items-center mt-8"
          >
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-lg">保存個人資料</Text>
            )}
          </TouchableOpacity>

          {/* 取消按鈕 */}
          <TouchableOpacity
            onPress={() => router.back()}
            disabled={saving}
            className="bg-gray-200 rounded-lg py-4 items-center"
          >
            <Text className="text-foreground font-bold text-lg">取消</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
