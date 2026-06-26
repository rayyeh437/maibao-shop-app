/**
 * 簡訊發送日誌頁面
 * 顯示所有簡訊發送的詳細記錄和統計資訊
 */

import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useColors } from "@/hooks/use-colors";
import { cn } from "@/lib/utils";

type FilterStatus = "all" | "sent" | "failed" | "delivered" | "pending";
type FilterType = "all" | "otp" | "order" | "promo" | "notification";

export default function SmsLogsScreen() {
  const colors = useColors();
  const [phoneFilter, setPhoneFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);

  // 查詢簡訊日誌
  const logsQuery = trpc.smsLogs.getLogs.useQuery(
    {
      phoneNumber: phoneFilter || undefined,
      status: statusFilter !== "all" ? (statusFilter as any) : undefined,
      type: typeFilter !== "all" ? (typeFilter as any) : undefined,
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
    },
    { enabled: true }
  );

  // 查詢簡訊統計
  const statsQuery = trpc.smsLogs.getStats.useQuery({}, { enabled: true });

  const logs = logsQuery.data?.logs || [];
  const total = logsQuery.data?.total || 0;
  const stats = statsQuery.data;
  const totalPages = Math.ceil(total / pageSize);

  const formatDate = (date: Date | null | undefined) => {
    if (!date) return "-";
    return new Date(date).toLocaleString("zh-TW");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "sent":
        return colors.success;
      case "delivered":
        return colors.success;
      case "failed":
        return colors.error;
      case "pending":
        return colors.warning;
      default:
        return colors.muted;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "sent":
        return "已發送";
      case "delivered":
        return "已投遞";
      case "failed":
        return "失敗";
      case "pending":
        return "待發送";
      default:
        return status;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "otp":
        return "OTP 驗證";
      case "order":
        return "訂單通知";
      case "promo":
        return "促銷通知";
      case "notification":
        return "一般通知";
      default:
        return type;
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="flex-1 p-4 gap-6">
          {/* 標題 */}
          <View className="gap-2">
            <Text className="text-3xl font-bold text-foreground">簡訊日誌</Text>
            <Text className="text-base text-muted">追蹤所有簡訊發送記錄和投遞狀態</Text>
          </View>

          {/* 統計卡片 */}
          {stats && (
            <View className="gap-3">
              <View className="flex-row gap-3">
                <View className="flex-1 bg-surface rounded-lg p-4 border border-border">
                  <Text className="text-sm text-muted mb-1">總發送數</Text>
                  <Text className="text-2xl font-bold text-foreground">{stats.total}</Text>
                </View>
                <View className="flex-1 bg-surface rounded-lg p-4 border border-border">
                  <Text className="text-sm text-muted mb-1">成功率</Text>
                  <Text className="text-2xl font-bold" style={{ color: colors.success }}>
                    {stats.successRate}%
                  </Text>
                </View>
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1 bg-surface rounded-lg p-4 border border-border">
                  <Text className="text-sm text-muted mb-1">已發送</Text>
                  <Text className="text-xl font-bold text-foreground">{stats.sent}</Text>
                </View>
                <View className="flex-1 bg-surface rounded-lg p-4 border border-border">
                  <Text className="text-sm text-muted mb-1">已投遞</Text>
                  <Text className="text-xl font-bold text-foreground">{stats.delivered}</Text>
                </View>
                <View className="flex-1 bg-surface rounded-lg p-4 border border-border">
                  <Text className="text-sm text-muted mb-1">失敗</Text>
                  <Text className="text-xl font-bold" style={{ color: colors.error }}>
                    {stats.failed}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* 篩選器 */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">篩選</Text>

            {/* 手機號碼搜尋 */}
            <View className="bg-surface rounded-lg border border-border overflow-hidden">
              <TextInput
                placeholder="搜尋手機號碼..."
                value={phoneFilter}
                onChangeText={setPhoneFilter}
                placeholderTextColor={colors.muted}
                className="px-4 py-3 text-foreground"
                style={{
                  backgroundColor: colors.surface,
                  color: colors.foreground,
                }}
              />
            </View>

            {/* 狀態篩選 */}
            <View className="gap-2">
              <Text className="text-sm font-medium text-muted">狀態</Text>
              <View className="flex-row flex-wrap gap-2">
                {(["all", "sent", "delivered", "failed", "pending"] as const).map((status) => (
                  <TouchableOpacity
                    key={status}
                    onPress={() => setStatusFilter(status)}
                    className={cn(
                      "px-4 py-2 rounded-full border",
                      statusFilter === status
                        ? "bg-primary border-primary"
                        : "bg-surface border-border"
                    )}
                  >
                    <Text
                      className={cn(
                        "text-sm font-medium",
                        statusFilter === status ? "text-background" : "text-foreground"
                      )}
                    >
                      {status === "all" ? "全部" : getStatusLabel(status)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 類型篩選 */}
            <View className="gap-2">
              <Text className="text-sm font-medium text-muted">類型</Text>
              <View className="flex-row flex-wrap gap-2">
                {(["all", "otp", "order", "promo", "notification"] as const).map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setTypeFilter(type)}
                    className={cn(
                      "px-4 py-2 rounded-full border",
                      typeFilter === type ? "bg-primary border-primary" : "bg-surface border-border"
                    )}
                  >
                    <Text
                      className={cn(
                        "text-sm font-medium",
                        typeFilter === type ? "text-background" : "text-foreground"
                      )}
                    >
                      {type === "all" ? "全部" : getTypeLabel(type)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* 日誌列表 */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">發送記錄</Text>

            {logsQuery.isLoading ? (
              <View className="items-center justify-center py-8">
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : logs.length === 0 ? (
              <View className="bg-surface rounded-lg p-6 border border-border items-center">
                <Text className="text-center text-muted">沒有找到簡訊記錄</Text>
              </View>
            ) : (
              <View className="gap-2">
                {logs.map((log: any) => (
                  <View
                    key={log.id}
                    className="bg-surface rounded-lg p-4 border border-border gap-2"
                  >
                    <View className="flex-row justify-between items-start gap-2">
                      <View className="flex-1 gap-1">
                        <Text className="font-semibold text-foreground">{log.phoneNumber}</Text>
                        <Text className="text-sm text-muted">{getTypeLabel(log.type)}</Text>
                      </View>
                      <View
                        className="px-3 py-1 rounded-full"
                        style={{ backgroundColor: getStatusColor(log.status) + "20" }}
                      >
                        <Text
                          className="text-xs font-medium"
                          style={{ color: getStatusColor(log.status) }}
                        >
                          {getStatusLabel(log.status)}
                        </Text>
                      </View>
                    </View>

                    <Text className="text-sm text-foreground leading-relaxed">
                      {log.content.substring(0, 100)}
                      {log.content.length > 100 ? "..." : ""}
                    </Text>

                    <View className="flex-row justify-between pt-2 border-t border-border">
                      <Text className="text-xs text-muted">{formatDate(log.sentAt)}</Text>
                      {log.failureReason && (
                        <Text className="text-xs" style={{ color: colors.error }}>
                          {log.failureReason}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 分頁 */}
          {totalPages > 1 && (
            <View className="flex-row justify-between items-center gap-2 py-4">
              <TouchableOpacity
                onPress={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className={cn(
                  "px-4 py-2 rounded-lg border",
                  currentPage === 1
                    ? "bg-surface border-border opacity-50"
                    : "bg-primary border-primary"
                )}
              >
                <Text className={cn("font-medium", currentPage === 1 ? "text-muted" : "text-background")}>
                  上一頁
                </Text>
              </TouchableOpacity>

              <Text className="text-sm text-muted">
                第 {currentPage} / {totalPages} 頁
              </Text>

              <TouchableOpacity
                onPress={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className={cn(
                  "px-4 py-2 rounded-lg border",
                  currentPage === totalPages
                    ? "bg-surface border-border opacity-50"
                    : "bg-primary border-primary"
                )}
              >
                <Text
                  className={cn(
                    "font-medium",
                    currentPage === totalPages ? "text-muted" : "text-background"
                  )}
                >
                  下一頁
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
