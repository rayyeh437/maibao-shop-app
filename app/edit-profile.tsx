import { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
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
import { isValidReferralCode } from "@/lib/referral-utils";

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
  const params = useLocalSearchParams();
  const [referralCode, setReferralCode] = useState<string | null>(null);
  
  // Extract referral code from navigation params
  useEffect(() => {
    const ref = params?.referralCode;
    if (ref && typeof ref === "string" && isValidReferralCode(ref)) {
      setReferralCode(ref);
    }
  }, [params]);

  // Use tRPC mutations
  const updateProfileMutation = trpc.auth.updateProfile.useMutation();
  const recordReferralMutation = trpc.referrals.recordReferral.useMutation();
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
  
  // OTP 狀態
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  
  // CAPTCHA 狀態
  const [captchaRequired, setCaptchaRequired] = useState(false);
  const [captchaId, setCaptchaId] = useState<string>("");
  const [captchaImage, setCaptchaImage] = useState<string>("");
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaAttempts, setCaptchaAttempts] = useState(0);
  
  // OTP tRPC mutations
  const sendOtpMutation = trpc.auth.sendOtp.useMutation();
  const verifyOtpMutation = trpc.auth.verifyOtp.useMutation();

  // OTP 倒計時
  useEffect(() => {
    if (otpCooldown > 0) {
      const timer = setTimeout(() => setOtpCooldown(otpCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpCooldown]);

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
          realName: user.realName || user.name || "",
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
            // 如果手機已驗證，設定 OTP 狀態
            if (profileData.mobileVerified === 1) {
              setOtpVerified(true);
            }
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

  const handleSendOtp = async () => {
    if (!user?.id || !profile.mobile) return;
    
    const mobileValidationError = validateMobile(profile.mobile);
    if (mobileValidationError) {
      setMobileError(mobileValidationError);
      return;
    }

    try {
      setOtpSending(true);
      setOtpMessage("");
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      const normalizedMobile = profile.mobile.replace(/\D/g, "");
      const result = await sendOtpMutation.mutateAsync({
        userId: user.id,
        mobile: normalizedMobile,
        captchaId: captchaRequired ? captchaId : undefined,
        captchaCode: captchaRequired ? captchaCode : undefined,
      });

      if (result.success) {
        setOtpSent(true);
        setOtpCooldown(60);
        setOtpMessage(result.message);
        setCaptchaRequired(false);
        setCaptchaCode("");
      } else if ((result as any).requiresCaptcha) {
        setCaptchaRequired(true);
        setCaptchaId((result as any).captchaId);
        if ((result as any).captchaImage) {
          setCaptchaImage((result as any).captchaImage);
        }
        setOtpMessage(result.message);
        if ((result as any).remaining !== undefined) {
          setCaptchaAttempts((result as any).remaining);
        }
      } else {
        setOtpMessage(result.message);
      }
    } catch (error) {
      console.error("[OTP] Send error:", error);
      setOtpMessage("發送驗證碼失敗，請稍後再試");
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!user?.id || !profile.mobile || otpCode.length !== 6) return;

    try {
      setOtpVerifying(true);
      setOtpMessage("");
      
      const normalizedMobile = profile.mobile.replace(/\D/g, "");
      const result = await verifyOtpMutation.mutateAsync({
        userId: user.id,
        mobile: normalizedMobile,
        code: otpCode,
      });

      if (result.success) {
        setOtpVerified(true);
        setOtpMessage(result.message);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        success("手機號碼驗證成功", 2000);
      } else {
        setOtpMessage(result.message);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("[OTP] Verify error:", error);
      setOtpMessage("驗證失敗，請稍後再試");
    } finally {
      setOtpVerifying(false);
    }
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
                真實姓名已鎖定，無法修改
              </Text>
            ) : (
              <View className="gap-1">
                <Text className="text-xs font-medium" style={{ color: colors.warning }}>
                  保存後無法修改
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

          {/* 手機（必填 + OTP 驗證） */}
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <Text className="text-sm font-semibold text-foreground">手機 *</Text>
              {otpVerified && (
                <View className="flex-row items-center gap-1">
                  <MaterialIcons name="verified" size={14} color={colors.success} />
                  <Text className="text-xs font-medium" style={{ color: colors.success }}>已驗證</Text>
                </View>
              )}
            </View>
            <View className="flex-row gap-2">
              <TextInput
                value={profile.mobile}
                onChangeText={(text) => {
                  handleMobileChange(text);
                  // 如果手機號碼變更，重置驗證狀態
                  if (otpVerified) {
                    setOtpVerified(false);
                    setOtpSent(false);
                    setOtpCode("");
                    setOtpMessage("");
                  }
                }}
                placeholder="請輸入手機號碼 (09xxxxxxxx)"
                placeholderTextColor={colors.muted}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: mobileError ? colors.error : otpVerified ? colors.success : colors.border,
                  borderRadius: 8,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  color: colors.foreground,
                  fontSize: 16,
                  fontFamily: 'System',
                  backgroundColor: otpVerified ? '#f0fdf4' : 'transparent',
                }}
                keyboardType="phone-pad"
                editable={!saving && !otpVerified}
                selectTextOnFocus
              />
              {!otpVerified && (
                <TouchableOpacity
                  onPress={handleSendOtp}
                  disabled={otpSending || otpCooldown > 0 || !profile.mobile || !!mobileError}
                  style={{
                    backgroundColor: (otpSending || otpCooldown > 0 || !profile.mobile || !!mobileError) ? '#d1d5db' : colors.primary,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    justifyContent: 'center',
                  }}
                >
                  {otpSending ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="text-white text-xs font-semibold">
                      {otpCooldown > 0 ? `${otpCooldown}s` : otpSent ? "重新發送" : "發送驗證碼"}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
            {mobileError ? (
              <Text className="text-xs font-medium" style={{ color: colors.error }}>
                {mobileError}
              </Text>
            ) : otpMessage ? (
              <Text className="text-xs font-medium" style={{ color: otpVerified ? colors.success : colors.primary }}>
                {otpMessage}
              </Text>
            ) : (
              <Text className="text-xs text-muted">
                未驗證手機號碼將無法購買預購商品
              </Text>
            )}

            {/* OTP 輸入欄 */}
            {otpSent && !otpVerified && (
              <View className="flex-row gap-2 mt-2">
                <TextInput
                  value={otpCode}
                  onChangeText={setOtpCode}
                  placeholder="請輸入 6 位驗證碼"
                  placeholderTextColor={colors.muted}
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    color: colors.foreground,
                    fontSize: 16,
                    fontFamily: 'System',
                    letterSpacing: 4,
                    textAlign: 'center',
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyOtp}
                />
                <TouchableOpacity
                  onPress={handleVerifyOtp}
                  disabled={otpVerifying || otpCode.length !== 6}
                  style={{
                    backgroundColor: (otpVerifying || otpCode.length !== 6) ? '#d1d5db' : colors.success,
                    borderRadius: 8,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    justifyContent: 'center',
                  }}
                >
                  {otpVerifying ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="text-white text-xs font-semibold">驗證</Text>
                  )}
                </TouchableOpacity>
              </View>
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
