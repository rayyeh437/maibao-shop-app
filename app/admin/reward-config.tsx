import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Switch } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";

type RewardType = "points" | "coupon";

interface RewardConfig {
  id?: number;
  name: string;
  rewardType: RewardType;
  rewardValue: number;
  description?: string;
  couponCode?: string;
  couponType?: "app" | "myship";
  validityDays?: number;
  isActive: boolean;
}

export default function RewardConfigScreen() {
  const colors = useColors();
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newConfig, setNewConfig] = useState<RewardConfig>({
    name: "",
    rewardType: "points",
    rewardValue: 0,
    isActive: true,
  });

  // Fetch reward configs
  const { data: configsData, refetch } = trpc.admin.rewardConfigs.list.useQuery();
  const configs = configsData || [];

  // Mutations
  const createMutation = trpc.admin.rewardConfigs.create.useMutation({
    onSuccess: () => {
      refetch();
      setNewConfig({
        name: "",
        rewardType: "points",
        rewardValue: 0,
        isActive: true,
      });
      setIsAddingNew(false);
      Alert.alert("成功", "獎勵配置已新增");
    },
    onError: (error: any) => {
      Alert.alert("錯誤", error.message || "新增失敗");
    },
  });

  const updateMutation = trpc.admin.rewardConfigs.update.useMutation({
    onSuccess: () => {
      refetch();
      Alert.alert("成功", "獎勵配置已更新");
    },
    onError: (error: any) => {
      Alert.alert("錯誤", error.message || "更新失敗");
    },
  });

  const deleteMutation = trpc.admin.rewardConfigs.delete.useMutation({
    onSuccess: () => {
      refetch();
      Alert.alert("成功", "獎勵配置已刪除");
    },
    onError: (error: any) => {
      Alert.alert("錯誤", error.message || "刪除失敗");
    },
  });

  const handleAddConfig = () => {
    if (!newConfig.name.trim()) {
      Alert.alert("錯誤", "獎勵名稱不能為空");
      return;
    }

    if (newConfig.rewardValue <= 0) {
      Alert.alert("錯誤", "獎勵數值必須大於 0");
      return;
    }

    if (newConfig.rewardType === "coupon" && !newConfig.couponCode) {
      Alert.alert("錯誤", "優惠券代碼不能為空");
      return;
    }

    createMutation.mutate({
      name: newConfig.name,
      rewardType: newConfig.rewardType,
      rewardValue: newConfig.rewardValue,
      description: newConfig.description,
      couponCode: newConfig.couponCode,
      couponType: newConfig.couponType,
      isActive: newConfig.isActive,
    } as any);
  };

  const handleUpdateConfig = (id: number, updates: any) => {
    updateMutation.mutate({
      id,
      ...updates,
    });
  };

  const handleDeleteConfig = (id: number) => {
    Alert.alert("確認刪除", "確定要刪除此獎勵配置嗎？", [
      { text: "取消", onPress: () => {} },
      {
        text: "刪除",
        onPress: () => {
          deleteMutation.mutate({ id });
        },
        style: "destructive",
      },
    ]);
  };

  const renderConfigCard = (config: any) => {
    return (
      <View
        key={config.id}
        className="bg-surface rounded-lg p-4 mb-3 border border-border"
      >
        {/* Header */}
        <View className="flex-row justify-between items-start mb-3">
          <View className="flex-1">
            <View className="flex-row items-center gap-2 mb-1">
              <View
                className={cn(
                  "px-2 py-1 rounded-full",
                  config.rewardType === "points"
                    ? "bg-primary"
                    : "bg-blue-500"
                )}
              >
                <Text className="text-xs font-semibold text-white">
                  {config.rewardType === "points" ? "積分" : "優惠券"}
                </Text>
              </View>
              <Switch
                value={config.isActive === 1}
                onValueChange={(value) =>
                  handleUpdateConfig(config.id, { isActive: value })
                }
              />
            </View>
            <Text className="text-sm font-semibold text-foreground">{config.name}</Text>
            {config.description && (
              <Text className="text-xs text-muted mt-1">{config.description}</Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => handleDeleteConfig(config.id)}
            className="p-2"
          >
            <MaterialIcons name="delete" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>

        {/* Details */}
        <View className="bg-background rounded p-3 gap-2">
          {config.rewardType === "points" ? (
            <>
              <View className="flex-row justify-between">
                <Text className="text-sm text-muted">獎勵積分</Text>
                <Text className="text-sm font-bold text-foreground">
                  {config.rewardValue} 點
                </Text>
              </View>
            </>
          ) : (
            <>
              <View className="flex-row justify-between">
                <Text className="text-sm text-muted">優惠券代碼</Text>
                <Text className="text-sm font-mono text-foreground">
                  {config.couponCode}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-sm text-muted">折扣金額</Text>
                <Text className="text-sm font-bold text-foreground">
                  NT${config.rewardValue}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-sm text-muted">適用平台</Text>
                <Text className="text-sm text-foreground">
                  {config.couponType === "app"
                    ? "App"
                    : config.couponType === "myship"
                      ? "賣貨便"
                      : "全部"}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer className="p-0">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="bg-primary px-6 py-6">
          <Text className="text-2xl font-bold text-white mb-2">
            分享獎勵配置
          </Text>
          <Text className="text-sm text-white opacity-80">
            管理分享商品的獎勵規則
          </Text>
        </View>

        <View className="px-6 py-4">
          {/* Active configs */}
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-bold text-foreground">
                啟用的配置 ({configs.filter((c: any) => c.isActive === 1).length})
              </Text>
            </View>
            {configs.filter((c: any) => c.isActive === 1).length === 0 ? (
              <View className="bg-surface rounded-lg p-4 border border-border items-center">
                <Text className="text-muted">沒有啟用的配置</Text>
              </View>
            ) : (
              configs
                .filter((c: any) => c.isActive === 1)
                .map(renderConfigCard)
            )}
          </View>

          {/* Inactive configs */}
          {configs.filter((c: any) => c.isActive === 0).length > 0 && (
            <View className="mb-6">
              <Text className="text-lg font-bold text-foreground mb-3">
                停用的配置 ({configs.filter((c: any) => c.isActive === 0).length})
              </Text>
              {configs
                .filter((c: any) => c.isActive === 0)
                .map(renderConfigCard)}
            </View>
          )}

          {/* Add new config button */}
          {!isAddingNew && (
            <TouchableOpacity
              onPress={() => setIsAddingNew(true)}
              className="bg-primary rounded-lg py-3 items-center mb-6"
            >
              <View className="flex-row items-center gap-2">
                <MaterialIcons name="add" size={24} color="white" />
                <Text className="text-white font-semibold">新增獎勵配置</Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Add new config form */}
          {isAddingNew && (
            <View className="bg-surface rounded-lg p-4 border border-border mb-6">
              <Text className="text-lg font-bold text-foreground mb-4">
                新增獎勵配置
              </Text>

              {/* Name */}
              <Text className="text-sm font-semibold text-foreground mb-2">
                獎勵名稱
              </Text>
              <TextInput
                placeholder="輸入獎勵名稱"
                placeholderTextColor={colors.muted}
                value={newConfig.name}
                onChangeText={(text) =>
                  setNewConfig({ ...newConfig, name: text })
                }
                className="bg-background border border-border rounded-lg px-3 py-2 text-foreground mb-4"
              />

              {/* Reward type selection */}
              <Text className="text-sm font-semibold text-foreground mb-2">
                獎勵類型
              </Text>
              <View className="flex-row gap-2 mb-4">
                {(["points", "coupon"] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() =>
                      setNewConfig({ ...newConfig, rewardType: type })
                    }
                    className={cn(
                      "flex-1 py-2 px-3 rounded-lg border",
                      newConfig.rewardType === type
                        ? "bg-primary border-primary"
                        : "bg-background border-border"
                    )}
                  >
                    <Text
                      className={cn(
                        "text-sm font-semibold text-center",
                        newConfig.rewardType === type
                          ? "text-white"
                          : "text-foreground"
                      )}
                    >
                      {type === "points" ? "積分" : "優惠券"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Reward value */}
              <Text className="text-sm font-semibold text-foreground mb-2">
                {newConfig.rewardType === "points"
                  ? "獎勵積分數"
                  : "折扣金額 (NT$)"}
              </Text>
              <TextInput
                placeholder="輸入數值"
                placeholderTextColor={colors.muted}
                value={newConfig.rewardValue.toString()}
                onChangeText={(text) =>
                  setNewConfig({
                    ...newConfig,
                    rewardValue: parseInt(text) || 0,
                  })
                }
                keyboardType="number-pad"
                className="bg-background border border-border rounded-lg px-3 py-2 text-foreground mb-4"
              />

              {/* Coupon specific fields */}
              {newConfig.rewardType === "coupon" && (
                <>
                  <Text className="text-sm font-semibold text-foreground mb-2">
                    優惠券代碼
                  </Text>
                  <TextInput
                    placeholder="輸入優惠券代碼"
                    placeholderTextColor={colors.muted}
                    value={newConfig.couponCode || ""}
                    onChangeText={(text) =>
                      setNewConfig({ ...newConfig, couponCode: text })
                    }
                    className="bg-background border border-border rounded-lg px-3 py-2 text-foreground mb-4"
                  />

                  <Text className="text-sm font-semibold text-foreground mb-2">
                    適用平台
                  </Text>
                  <View className="flex-row gap-2 mb-4">
                    {(["app", "myship"] as const).map((type) => (
                      <TouchableOpacity
                        key={type}
                        onPress={() =>
                          setNewConfig({ ...newConfig, couponType: type })
                        }
                        className={cn(
                          "flex-1 py-2 px-3 rounded-lg border",
                          newConfig.couponType === type
                            ? "bg-primary border-primary"
                            : "bg-background border-border"
                        )}
                      >
                        <Text
                          className={cn(
                            "text-sm font-semibold text-center",
                            newConfig.couponType === type
                              ? "text-white"
                              : "text-foreground"
                          )}
                        >
                          {type === "app" ? "App" : "賣貨便"}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text className="text-sm font-semibold text-foreground mb-2">
                    有效期 (天)
                  </Text>
                  <TextInput
                    placeholder="輸入天數"
                    placeholderTextColor={colors.muted}
                    value={newConfig.validityDays?.toString() || "30"}
                    onChangeText={(text) =>
                      setNewConfig({
                        ...newConfig,
                        validityDays: parseInt(text) || 30,
                      })
                    }
                    keyboardType="number-pad"
                    className="bg-background border border-border rounded-lg px-3 py-2 text-foreground mb-4"
                  />
                </>
              )}

              {/* Description */}
              <Text className="text-sm font-semibold text-foreground mb-2">
                描述 (可選)
              </Text>
              <TextInput
                placeholder="輸入配置描述"
                placeholderTextColor={colors.muted}
                value={newConfig.description || ""}
                onChangeText={(text) =>
                  setNewConfig({ ...newConfig, description: text })
                }
                className="bg-background border border-border rounded-lg px-3 py-2 text-foreground mb-4"
                multiline
                numberOfLines={2}
              />

              {/* Action buttons */}
              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={() => {
                    setIsAddingNew(false);
                    setNewConfig({
                      name: "",
                      rewardType: "points",
                      rewardValue: 0,
                      isActive: true,
                    });
                  }}
                  className="flex-1 bg-border rounded-lg py-2"
                >
                  <Text className="text-foreground font-semibold text-center">
                    取消
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleAddConfig}
                  disabled={createMutation.isPending}
                  className="flex-1 bg-primary rounded-lg py-2"
                >
                  <Text className="text-white font-semibold text-center">
                    {createMutation.isPending ? "新增中..." : "新增"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
