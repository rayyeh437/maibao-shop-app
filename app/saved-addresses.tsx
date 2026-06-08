import React, { useState, useEffect } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import * as Haptics from "expo-haptics";
import { useMutation, useQuery } from "@tanstack/react-query";

import { ScreenContainer } from "@/components/screen-container";
import { Toast } from "@/components/toast";
import { useColors } from "@/hooks/use-colors";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc";

interface Address {
  id: number;
  userId: number;
  name: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  zipCode: string | null;
  isDefault: number;
  createdAt: Date;
  updatedAt: Date;
}

export default function SavedAddressesScreen() {
  const router = useRouter();
  const colors = useColors();
  const { toasts, dismiss, success, error } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    district: "",
    zipCode: "",
  });
  const [saving, setSaving] = useState(false);

  // 獲取地址列表
  const { data: addressList, refetch } = useQuery({
    queryKey: ["addresses"],
    queryFn: async () => {
      return await trpc.addresses.list.query();
    },
  });

  useEffect(() => {
    if (addressList) {
      setAddresses(addressList);
      setIsLoading(false);
    }
  }, [addressList]);

  // 新增地址 mutation
  const createAddressMutation = useMutation({
    mutationFn: (data: any) => trpc.addresses.create.mutate(data),
    onSuccess: () => {
      success("地址已新增", 2000);
      refetch();
      setShowAddModal(false);
    },
    onError: (err: any) => {
      error(err.message || "無法新增地址", 2000);
    },
  });

  // 更新地址 mutation
  const updateAddressMutation = useMutation({
    mutationFn: (data: any) => trpc.addresses.update.mutate(data),
    onSuccess: () => {
      success("地址已更新", 2000);
      refetch();
      setShowAddModal(false);
    },
    onError: (err: any) => {
      error(err.message || "無法更新地址", 2000);
    },
  });

  // 刪除地址 mutation
  const deleteAddressMutation = useMutation({
    mutationFn: (id: number) => trpc.addresses.delete.mutate({ id }),
    onSuccess: () => {
      success("地址已刪除", 2000);
      refetch();
    },
    onError: (err: any) => {
      error(err.message || "無法刪除地址", 2000);
    },
  });

  // 設定預設地址 mutation
  const setDefaultMutation = useMutation({
    mutationFn: (id: number) => trpc.addresses.setDefault.mutate({ id }),
    onSuccess: () => {
      refetch();
    },
    onError: (err: any) => {
      error(err.message || "無法設定預設地址", 2000);
    },
  });

  const handleAddAddress = () => {
    setEditingId(null);
    setFormData({
      name: "",
      phone: "",
      address: "",
      city: "",
      district: "",
      zipCode: "",
    });
    setShowAddModal(true);
  };

  const handleEditAddress = (address: Address) => {
    setEditingId(address.id);
    setFormData({
      name: address.name,
      phone: address.phone,
      address: address.address,
      city: address.city,
      district: address.district,
      zipCode: address.zipCode || "",
    });
    setShowAddModal(true);
  };

  const handleSaveAddress = async () => {
    if (!formData.name.trim() || !formData.phone.trim() || !formData.address.trim()) {
      Alert.alert("驗證錯誤", "請填寫所有必填欄位");
      return;
    }

    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (editingId) {
        await updateAddressMutation.mutateAsync({
          id: editingId,
          ...formData,
        });
      } else {
        await createAddressMutation.mutateAsync(formData);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = (id: number) => {
    Alert.alert("確認刪除", "確定要刪除此地址嗎？", [
      { text: "取消", onPress: () => {} },
      {
        text: "刪除",
        onPress: () => {
          deleteAddressMutation.mutate(id);
        },
        style: "destructive",
      },
    ]);
  };

  const handleSetDefault = (id: number) => {
    setDefaultMutation.mutate(id);
  };

  return (
    <ScreenContainer className="p-0">
      {/* Toast Container */}
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast}
          onDismiss={dismiss}
        />
      ))}

      {/* Header */}
      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-border">
        <View className="flex-row items-center gap-2">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-foreground">
            儲存的地址
          </Text>
        </View>
        <TouchableOpacity onPress={handleAddAddress} className="p-2">
          <MaterialIcons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : addresses.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6 gap-4">
          <MaterialIcons name="location-off" size={48} color={colors.muted} />
          <Text className="text-lg font-bold text-foreground">
            沒有儲存的地址
          </Text>
          <Text className="text-sm text-muted text-center">
            點擊右上角的 + 按鈕新增您的收貨地址
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
          {addresses.map((address) => (
            <TouchableOpacity
              key={address.id}
              onPress={() => handleEditAddress(address)}
              className="mx-4 mb-3 bg-surface rounded-lg p-4 border border-border"
            >
              <View className="flex-row items-start justify-between mb-3">
                <View className="flex-1">
                  <Text className="text-base font-bold text-foreground">
                    {address.name}
                  </Text>
                  <Text className="text-sm text-muted mt-1">
                    {address.phone}
                  </Text>
                </View>
                {address.isDefault === 1 && (
                  <View className="bg-primary px-2 py-1 rounded">
                    <Text className="text-xs font-bold text-white">
                      預設
                    </Text>
                  </View>
                )}
              </View>

              <Text className="text-sm text-foreground mb-3">
                {address.city} {address.district}
              </Text>
              <Text className="text-sm text-muted mb-4">
                {address.address}
              </Text>

              <View className="flex-row gap-2">
                {address.isDefault === 0 && (
                  <TouchableOpacity
                    onPress={() => handleSetDefault(address.id)}
                    disabled={setDefaultMutation.isPending}
                    className="flex-1 bg-primary/10 rounded-lg py-2 items-center"
                  >
                    <Text className="text-sm font-semibold text-primary">
                      {setDefaultMutation.isPending ? "設定中..." : "設為預設"}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => handleDeleteAddress(address.id)}
                  disabled={deleteAddressMutation.isPending}
                  className="flex-1 bg-error/10 rounded-lg py-2 items-center"
                >
                  <Text className="text-sm font-semibold text-error">
                    {deleteAddressMutation.isPending ? "刪除中..." : "刪除"}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Add/Edit Address Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View className="flex-1 bg-black/50">
          <View className="flex-1 bg-background rounded-t-3xl mt-auto">
            {/* Modal Header */}
            <View className="flex-row items-center justify-between px-6 py-4 border-b border-border">
              <Text className="text-lg font-bold text-foreground">
                {editingId ? "編輯地址" : "新增地址"}
              </Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)} className="p-2">
                <MaterialIcons name="close" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView className="flex-1 px-6 py-4">
              {/* Address Name */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-foreground mb-2">
                  地址標籤 *
                </Text>
                <TextInput
                  placeholder="例如：家裡、公司"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                  className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Phone */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-foreground mb-2">
                  電話號碼 *
                </Text>
                <TextInput
                  placeholder="09xx-xxx-xxx"
                  value={formData.phone}
                  onChangeText={(text) => setFormData({ ...formData, phone: text })}
                  keyboardType="phone-pad"
                  className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* City & District */}
              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground mb-2">
                    縣市
                  </Text>
                  <TextInput
                    placeholder="台北市"
                    value={formData.city}
                    onChangeText={(text) => setFormData({ ...formData, city: text })}
                    className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                    placeholderTextColor={colors.muted}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground mb-2">
                    鄉鎮市區
                  </Text>
                  <TextInput
                    placeholder="中山區"
                    value={formData.district}
                    onChangeText={(text) => setFormData({ ...formData, district: text })}
                    className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                    placeholderTextColor={colors.muted}
                  />
                </View>
              </View>

              {/* Zip Code */}
              <View className="mb-4">
                <Text className="text-sm font-semibold text-foreground mb-2">
                  郵遞區號
                </Text>
                <TextInput
                  placeholder="10001"
                  value={formData.zipCode}
                  onChangeText={(text) => setFormData({ ...formData, zipCode: text })}
                  keyboardType="number-pad"
                  className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* Address */}
              <View className="mb-6">
                <Text className="text-sm font-semibold text-foreground mb-2">
                  詳細地址 *
                </Text>
                <TextInput
                  placeholder="街道地址"
                  value={formData.address}
                  onChangeText={(text) => setFormData({ ...formData, address: text })}
                  multiline
                  numberOfLines={3}
                  className="bg-surface border border-border rounded-lg px-4 py-3 text-foreground"
                  placeholderTextColor={colors.muted}
                  textAlignVertical="top"
                />
              </View>

              {/* Save Button */}
              <TouchableOpacity
                onPress={handleSaveAddress}
                disabled={saving}
                className="bg-primary rounded-lg py-4 items-center mb-4"
              >
                {saving ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-lg">
                    {editingId ? "更新地址" : "新增地址"}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}
