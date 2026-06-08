import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, ActivityIndicator, Alert } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuthSession } from "@/hooks/use-auth-session";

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
  const router = useRouter();
  const colors = useColors();
  const { session, loading: sessionLoading } = useAuthSession();
  
  const [profile, setProfile] = useState<UserProfile>({
    name: session?.user?.name || "",
    email: session?.user?.email || "",
    phone: "",
    address: "",
    city: "",
    district: "",
    zipCode: "",
  });
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // 等待會話加載完成後再加載用戶資料
    if (!sessionLoading && session) {
      loadUserProfile();
    }
  }, [sessionLoading, session]);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      // 從 API 加載用戶資料
      const response = await fetch("https://3000-i4bwmdj54jdwtfkleqhnb-abb90cae.sg1.manus.computer/api/auth/profile", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setProfile({
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          address: data.address || "",
          city: data.city || "",
          district: data.district || "",
          zipCode: data.zipCode || "",
        });
      }
    } catch (error) {
      console.error("[EditProfile] Error loading profile:", error);
      // 使用本地會話數據作為備份
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    // 驗證必填字段
    if (!profile.name.trim()) {
      Alert.alert("驗證錯誤", "請輸入姓名");
      return;
    }

    if (profile.phone && !/^\d{10}$/.test(profile.phone.replace(/\D/g, ""))) {
      Alert.alert("驗證錯誤", "請輸入有效的電話號碼");
      return;
    }

    try {
      setSaving(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const response = await fetch("https://3000-i4bwmdj54jdwtfkleqhnb-abb90cae.sg1.manus.computer/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(profile),
      });

      if (response.ok) {
        Alert.alert("成功", "個人資料已保存");
        router.back();
      } else {
        const errorData = await response.json();
        Alert.alert("錯誤", errorData.error || "保存失敗");
      }
    } catch (error) {
      console.error("[EditProfile] Error saving profile:", error);
      Alert.alert("錯誤", "保存個人資料時出錯");
    } finally {
      setSaving(false);
    }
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
              className="border border-border rounded-lg px-4 py-3 text-foreground"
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
              className="border border-border rounded-lg px-4 py-3 text-foreground bg-gray-100"
              editable={false}
            />
            <Text className="text-xs text-muted">電子郵件無法修改</Text>
          </View>

          {/* 電話 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">電話</Text>
            <TextInput
              value={profile.phone}
              onChangeText={(text) => setProfile({ ...profile, phone: text })}
              placeholder="請輸入電話號碼"
              placeholderTextColor={colors.muted}
              className="border border-border rounded-lg px-4 py-3 text-foreground"
              keyboardType="phone-pad"
              editable={!saving}
            />
          </View>

          {/* 地址 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">地址</Text>
            <TextInput
              value={profile.address}
              onChangeText={(text) => setProfile({ ...profile, address: text })}
              placeholder="請輸入街道地址"
              placeholderTextColor={colors.muted}
              className="border border-border rounded-lg px-4 py-3 text-foreground"
              editable={!saving}
            />
          </View>

          {/* 城市 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">城市</Text>
            <TextInput
              value={profile.city}
              onChangeText={(text) => setProfile({ ...profile, city: text })}
              placeholder="請輸入城市"
              placeholderTextColor={colors.muted}
              className="border border-border rounded-lg px-4 py-3 text-foreground"
              editable={!saving}
            />
          </View>

          {/* 地區 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">地區</Text>
            <TextInput
              value={profile.district}
              onChangeText={(text) => setProfile({ ...profile, district: text })}
              placeholder="請輸入地區"
              placeholderTextColor={colors.muted}
              className="border border-border rounded-lg px-4 py-3 text-foreground"
              editable={!saving}
            />
          </View>

          {/* 郵遞區號 */}
          <View className="gap-2">
            <Text className="text-sm font-semibold text-foreground">郵遞區號</Text>
            <TextInput
              value={profile.zipCode}
              onChangeText={(text) => setProfile({ ...profile, zipCode: text })}
              placeholder="請輸入郵遞區號"
              placeholderTextColor={colors.muted}
              className="border border-border rounded-lg px-4 py-3 text-foreground"
              keyboardType="numeric"
              editable={!saving}
            />
          </View>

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
