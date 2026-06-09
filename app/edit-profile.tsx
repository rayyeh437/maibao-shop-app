import { useState, useEffect } from "react";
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
import { getApiBaseUrl } from "@/constants/oauth";
import * as Auth from "@/lib/_core/auth";
import { Toast } from "@/components/toast";

interface UserProfile {
  nickname: string;
  realName: string;
  email: string;
  mobile: string;
  address: string;
  city: string;
  district: string;
  zipCode: string;
}

export default function EditProfileScreen() {
  const router = useRouter();
  const colors = useColors();
  const { user, loading: authLoading } = useAuth();
  const { toasts, dismiss, success, error: showError } = useToast();
  
  // Use tRPC mutations
  const updateProfileMutation = trpc.auth.updateProfile.useMutation();
  const createAddressMutation = trpc.addresses.create.useMutation();
  
  const [profile, setProfile] = useState<UserProfile>({
    nickname: "",
    realName: "",
    email: user?.email || "",
    mobile: "",
    address: "",
    city: "",
    district: "",
    zipCode: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mobileError, setMobileError] = useState<string>("");
  const [realNameLocked, setRealNameLocked] = useState(false);
  const [nicknameCooldownDays, setNicknameCooldownDays] = useState(0);

  useEffect(() => {
    if (!authLoading && user) {
      loadUserProfile();
    }
  }, [authLoading, user]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      if (user) {
        setProfile({
          nickname: user.nickname || user.name || "",
          realName: user.realName || "",
          email: user.email || "",
          mobile: user.mobile || "",
          address: "",
          city: "",
          district: "",
          zipCode: "",
        });
        setRealNameLocked(user.realNameLocked === 1);
        // 嘗試從 API 獲取更詳細的資料
        try {
          const res = await fetch(`${getApiBaseUrl()}/api/trpc/auth.getProfile?input=${encodeURIComponent(JSON.stringify({ json: { userId: user.id } }))}`, {
            headers: { Authorization: `Bearer ${await Auth.getSessionToken()}` },
          });
          const json = await res.json();
          const profileData = json?.result?.data?.json;
          if (profileData) {
            setProfile({
              nickname: profileData.nickname || profileData.name || "",
              realName: profileData.realName || "",
              email: profileData.email || "",
              mobile: profileData.mobile || profileData.phone || "",
              address: profileData.address || "",
              city: profileData.city || "",
              district: profileData.district || "",
              zipCode: profileData.zipCode || "",
            });
            setRealNameLocked(profileData.realNameLocked === 1);
            setNicknameCooldownDays(profileData.nicknameCooldownDaysLeft || 0);
          }
        } catch (apiError) {
          console.warn("[EditProfile] Could not fetch profile from API:", apiError);
        }
      }
    } catch (error) {
      console.error("[EditProfile] Error loading profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const validateMobile = (mobile: string): string => {
    if (!mobile.trim()) {
      return "";
    }
    const digitsOnly = mobile.replace(/\D/g, "");
    if (digitsOnly.length === 0) {
      return "";
    }
    if (!/^09\d{8}$/.test(digitsOnly)) {
      return "手機號碼格式無效，請輸入 09 開頭的 10 位數字";
    }
    return "";
  };

  const handleMobileChange = (text: string) => {
    setProfile({ ...profile, mobile: text });
    const error = validateMobile(text);
    setMobileError(error);
  };

  const handleSaveProfile = async () => {
    // 驗證手機號碼格式（如果有填寫）
    if (profile.mobile) {
      const mobileValidationError = validateMobile(profile.mobile);
      if (mobileValidationError) {
        setMobileError(mobileValidationError);
        Alert.alert("驗證錯誤", mobileValidationError);
        return;
      }
    }

    try {
      setSaving(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (!user?.id) {
        throw new Error("User ID not found");
      }

      const updateData: Record<string, any> = {
        userId: user.id,
        mobile: profile.mobile || undefined,
        address: profile.address || undefined,
        city: profile.city || undefined,
        district: profile.district || undefined,
        zipCode: profile.zipCode || undefined,
      };

      // 暱稱：只在有變更時才送出
      if (profile.nickname && profile.nickname !== (user.nickname || user.name)) {
        if (nicknameCooldownDays > 0) {
          Alert.alert("無法修改", `暱稱修改冷卻中，還需等待 ${nicknameCooldownDays} 天才能再次修改`);
          setSaving(false);
          return;
        }
        updateData.nickname = profile.nickname;
      }

      // 真實姓名：只在未鎖定且有填寫時才送出
      if (profile.realName && !realNameLocked) {
        Alert.alert(
          "確認真實姓名",
          `真實姓名一經保存後將無法再次修改，確定要設定為「${profile.realName}」嗎？`,
          [
            { text: "取消", style: "cancel", onPress: () => setSaving(false) },
            {
              text: "確定",
              style: "destructive",
              onPress: async () => {
                updateData.realName = profile.realName;
                await doSave(updateData);
              },
            },
          ]
        );
        return;
      }

      await doSave(updateData);
    } catch (error) {
      console.error("[EditProfile] Error saving profile:", error);
      showError(error instanceof Error ? error.message : "保存個人資料時出錯", 2000);
      setSaving(false);
    }
  };

  const doSave = async (updateData: Record<string, any>) => {
    try {
      const updateResult = await updateProfileMutation.mutateAsync(updateData as any);

      if (!updateResult?.success) {
        throw new Error("Failed to update profile: " + JSON.stringify(updateResult));
      }

      // 如果填寫了地址，將其添加到儲存的地址列表
      if (profile.address && profile.city && profile.district) {
        try {
          await createAddressMutation.mutateAsync({
            name: "個人資料地址",
            phone: profile.mobile || "",
            address: profile.address,
            city: profile.city,
            district: profile.district,
            zipCode: profile.zipCode || undefined,
          });
        } catch (addressError) {
          console.warn("[EditProfile] Error saving address:", addressError);
        }
      }

      // 如果真實姓名被保存，更新鎖定狀態
      if (updateData.realName) {
        setRealNameLocked(true);
      }

      success("個人資料已保存", 2000);
      setTimeout(() => router.back(), 500);
    } catch (error) {
      console.error("[EditProfile] Error in doSave:", error);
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
          個人資料
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 px-6 py-8 gap-6">
          {/* 暱稱 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">暱稱</Text>
            <TextInput
              value={profile.nickname}
              onChangeText={(text) => setProfile({ ...profile, nickname: text })}
              placeholder="請輸入暱稱"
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
              editable={!saving && nicknameCooldownDays === 0}
            />
            {nicknameCooldownDays > 0 ? (
              <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                暱稱修改冷卻中，還需等待 {nicknameCooldownDays} 天才能再次修改
              </Text>
            ) : (
              <Text className="text-xs text-muted">
                暱稱修改後需等待兩週才能再次修改
              </Text>
            )}
          </View>

          {/* 真實姓名 */}
          <View className="gap-2">
            <View className="flex-row items-center gap-1">
              <Text className="text-sm font-semibold text-foreground">真實姓名</Text>
              {realNameLocked && (
                <MaterialIcons name="lock" size={14} color={colors.muted} />
              )}
            </View>
            <TextInput
              value={profile.realName}
              onChangeText={(text) => setProfile({ ...profile, realName: text })}
              placeholder="請輸入真實姓名"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: realNameLocked ? colors.muted : colors.foreground,
                fontSize: 16,
                fontFamily: 'System',
                backgroundColor: realNameLocked ? '#f5f5f5' : 'transparent',
              }}
              editable={!saving && !realNameLocked}
            />
            {realNameLocked ? (
              <Text className="text-xs text-muted">
                真實姓名已鎖定，無法再次修改
              </Text>
            ) : (
              <View className="gap-1">
                <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                  請輸入真實姓名，保存後將無法再次修改
                </Text>
                <Text className="text-xs text-muted">
                  未填寫真實姓名將無法購買預購商品
                </Text>
              </View>
            )}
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
                color: colors.muted,
                fontSize: 16,
                fontFamily: 'System',
                backgroundColor: '#f5f5f5',
              }}
              editable={false}
            />
            <Text className="text-xs text-muted">電子郵件無法修改</Text>
          </View>

          {/* 手機（必填） */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">手機 *</Text>
            <TextInput
              value={profile.mobile}
              onChangeText={handleMobileChange}
              placeholder="請輸入手機號碼 (09xxxxxxxx)"
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: mobileError ? colors.error : colors.border,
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
            {mobileError ? (
              <Text className="text-xs font-medium" style={{ color: colors.error }}>
                {mobileError}
              </Text>
            ) : (
              <Text className="text-xs text-muted">
                未填寫手機號碼將無法購買預購商品
              </Text>
            )}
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
              <Text className="text-white font-bold text-lg">保存</Text>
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
