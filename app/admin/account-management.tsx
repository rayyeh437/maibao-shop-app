import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";

export default function AccountManagementScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"locked" | "search">("locked");
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [unlockReason, setUnlockReason] = useState("");
  const [loading, setLoading] = useState(false);

  // 取得被鎖定的帳戶
  const lockedAccountsQuery = trpc.accountManagement.getLockedAccounts.useQuery(
    { adminId: user?.id || 0 },
    { enabled: !!user?.id && activeTab === "locked" }
  );

  // 取得帳戶詳細資訊
  const accountDetailsQuery = trpc.accountManagement.getAccountDetails.useQuery(
    { adminId: user?.id || 0, userId: selectedUser?.id || 0 },
    { enabled: !!user?.id && !!selectedUser }
  );

  // 解鎖帳戶
  const unlockMutation = trpc.accountManagement.unlockAccount.useMutation({
    onSuccess: () => {
      Alert.alert("成功", "帳戶已解鎖");
      setSelectedUser(null);
      setUnlockReason("");
      lockedAccountsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert("錯誤", error.message);
    },
  });

  // 清除警報
  const clearAlertsMutation = trpc.accountManagement.clearAccountAlerts.useMutation({
    onSuccess: () => {
      Alert.alert("成功", "警報已清除");
      accountDetailsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert("錯誤", error.message);
    },
  });

  const handleUnlock = async () => {
    if (!selectedUser) return;

    setLoading(true);
    try {
      await unlockMutation.mutateAsync({
        adminId: user?.id || 0,
        userId: selectedUser.id,
        reason: unlockReason,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClearAlerts = async () => {
    if (!selectedUser) return;

    setLoading(true);
    try {
      await clearAlertsMutation.mutateAsync({
        adminId: user?.id || 0,
        userId: selectedUser.id,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="p-4 gap-4">
          {/* 標題 */}
          <View className="gap-2">
            <Text className="text-2xl font-bold text-foreground">帳戶管理</Text>
            <Text className="text-sm text-muted">管理被鎖定的帳戶和異常活動</Text>
          </View>

          {/* 分頁標籤 */}
          <View className="flex-row gap-2">
            <TouchableOpacity
              onPress={() => setActiveTab("locked")}
              className={`flex-1 py-2 px-4 rounded-lg ${
                activeTab === "locked" ? "bg-primary" : "bg-surface border border-border"
              }`}
            >
              <Text
                className={`text-center font-semibold ${
                  activeTab === "locked" ? "text-background" : "text-foreground"
                }`}
              >
                被鎖定帳戶
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab("search")}
              className={`flex-1 py-2 px-4 rounded-lg ${
                activeTab === "search" ? "bg-primary" : "bg-surface border border-border"
              }`}
            >
              <Text
                className={`text-center font-semibold ${
                  activeTab === "search" ? "text-background" : "text-foreground"
                }`}
              >
                搜尋帳戶
              </Text>
            </TouchableOpacity>
          </View>

          {/* 被鎖定帳戶列表 */}
          {activeTab === "locked" && (
            <View className="gap-3">
              {lockedAccountsQuery.isLoading ? (
                <ActivityIndicator size="large" color="#0a7ea4" />
              ) : lockedAccountsQuery.data && lockedAccountsQuery.data.length > 0 ? (
                lockedAccountsQuery.data.map((account: any) => (
                  <TouchableOpacity
                    key={account.id}
                    onPress={() => setSelectedUser(account)}
                    className={`p-3 rounded-lg border ${
                      selectedUser?.id === account.id
                        ? "bg-primary border-primary"
                        : "bg-surface border-border"
                    }`}
                  >
                    <Text
                      className={`font-semibold ${
                        selectedUser?.id === account.id ? "text-background" : "text-foreground"
                      }`}
                    >
                      {account.email}
                    </Text>
                    <Text
                      className={`text-sm ${
                        selectedUser?.id === account.id ? "text-background" : "text-muted"
                      }`}
                    >
                      會員編號: {account.memberCode}
                    </Text>
                    <Text
                      className={`text-xs mt-1 ${
                        selectedUser?.id === account.id ? "text-background" : "text-muted"
                      }`}
                    >
                      失敗次數: {account.stats.failedAttempts} / {account.stats.totalAttempts}
                    </Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text className="text-center text-muted py-8">沒有被鎖定的帳戶</Text>
              )}
            </View>
          )}

          {/* 搜尋帳戶 */}
          {activeTab === "search" && (
            <View className="gap-3">
              <TextInput
                placeholder="輸入電子郵件搜尋"
                value={searchEmail}
                onChangeText={setSearchEmail}
                className="p-3 bg-surface border border-border rounded-lg text-foreground"
                placeholderTextColor="#687076"
              />
            </View>
          )}

          {/* 帳戶詳細資訊 */}
          {selectedUser && accountDetailsQuery.data && (
            <View className="gap-3 mt-4 p-3 bg-surface rounded-lg border border-border">
              <Text className="text-lg font-bold text-foreground">帳戶詳細資訊</Text>

              {/* 基本資訊 */}
              <View className="gap-2">
                <Text className="text-sm font-semibold text-foreground">基本資訊</Text>
                <View className="gap-1">
                  <Text className="text-xs text-muted">
                    郵箱: {accountDetailsQuery.data.email}
                  </Text>
                  <Text className="text-xs text-muted">
                    名稱: {accountDetailsQuery.data.name}
                  </Text>
                  <Text className="text-xs text-muted">
                    會員編號: {accountDetailsQuery.data.memberCode}
                  </Text>
                  <Text className="text-xs text-muted">
                    手機: {accountDetailsQuery.data.mobile}
                  </Text>
                </View>
              </View>

              {/* 統計資訊 */}
              <View className="gap-2">
                <Text className="text-sm font-semibold text-foreground">登入統計</Text>
                <View className="gap-1">
                  <Text className="text-xs text-muted">
                    總嘗試次數: {accountDetailsQuery.data.stats.totalAttempts}
                  </Text>
                  <Text className="text-xs text-muted">
                    失敗次數: {accountDetailsQuery.data.stats.failedAttempts}
                  </Text>
                  <Text className="text-xs text-muted">
                    成功次數: {accountDetailsQuery.data.stats.successfulAttempts}
                  </Text>
                  <Text className="text-xs text-muted">
                    失敗率:{" "}
                    {(accountDetailsQuery.data.stats.failureRate * 100).toFixed(1)}%
                  </Text>
                </View>
              </View>

              {/* 異常警報 */}
              {accountDetailsQuery.data.alerts.length > 0 && (
                <View className="gap-2">
                  <Text className="text-sm font-semibold text-foreground">異常警報</Text>
                  {accountDetailsQuery.data.alerts.map((alert: any, idx: number) => (
                    <View key={idx} className="p-2 bg-background rounded border border-error">
                      <Text className="text-xs font-semibold text-error">
                        {alert.type}
                      </Text>
                      <Text className="text-xs text-muted mt-1">{alert.message}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* 解鎖表單 */}
              <View className="gap-3 mt-4 pt-4 border-t border-border">
                <Text className="text-sm font-semibold text-foreground">解鎖帳戶</Text>

                <TextInput
                  placeholder="解鎖原因（選填）"
                  value={unlockReason}
                  onChangeText={setUnlockReason}
                  className="p-3 bg-background border border-border rounded-lg text-foreground"
                  placeholderTextColor="#687076"
                  multiline
                  numberOfLines={3}
                />

                <TouchableOpacity
                  onPress={handleUnlock}
                  disabled={loading}
                  className="p-3 bg-primary rounded-lg"
                >
                  <Text className="text-center font-semibold text-background">
                    {loading ? "處理中..." : "解鎖帳戶"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleClearAlerts}
                  disabled={loading}
                  className="p-3 bg-warning rounded-lg"
                >
                  <Text className="text-center font-semibold text-background">
                    {loading ? "處理中..." : "清除警報"}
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
