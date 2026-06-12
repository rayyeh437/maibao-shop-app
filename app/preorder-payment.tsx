import React, { useState } from "react";
import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Platform } from "react-native";
import * as Clipboard from "expo-clipboard";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useRouter, useLocalSearchParams } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { getApiBaseUrl } from "@/constants/oauth";

export default function PreorderPaymentScreen() {
  const colors = useColors();
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string; transferAmount?: string; orderNumber?: string }>();
  const { user } = useAuth();

  const [paymentType, setPaymentType] = useState<"atm" | "cardless">("atm");
  const [bankLastFive, setBankLastFive] = useState("");
  const [paymentTime, setPaymentTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const bankAccount = "277541324887";
  const bankName = "中國信託(822)";
  const transferAmount = params.transferAmount ? parseInt(params.transferAmount) : 0;

  const handleCopyAccount = async () => {
    await Clipboard.setStringAsync(bankAccount);
    Alert.alert("已複製", "帳號已複製到剪貼簿");
  };

  const handleSubmitPaymentInfo = async () => {
    if (paymentType === "atm" && bankLastFive.length !== 5) {
      Alert.alert("錯誤", "請輸入完整的匯款帳號末五碼");
      return;
    }
    if (paymentType === "cardless" && !paymentTime.trim()) {
      Alert.alert("錯誤", "請輸入匯款時間點");
      return;
    }

    setSubmitting(true);
    try {
      const apiUrl = getApiBaseUrl();
      const response = await fetch(apiUrl + "/api/orders/submit-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: params.orderId ? parseInt(params.orderId) : 0,
          bankLastFiveDigits: paymentType === "atm" ? bankLastFive : undefined,
          paymentTime: paymentType === "cardless" ? paymentTime : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "提交失敗");
      }

      setSubmitted(true);
      Alert.alert("提交成功", "匯款資訊已提交，請等待管理員核對帳務。");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "提交失敗";
      Alert.alert("錯誤", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View className="bg-white px-4 py-3 border-b border-border flex-row items-center gap-3">
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground">匯款確認</Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 16 }}>
        {/* Transfer Amount */}
        <View className="bg-primary/10 rounded-xl p-4 items-center gap-2">
          <Text className="text-sm text-muted">需匯款總金額</Text>
          <Text className="text-3xl font-bold text-primary">
            NT${transferAmount.toLocaleString()}
          </Text>
          {params.orderNumber && (
            <Text className="text-xs text-muted">訂單編號：{params.orderNumber}</Text>
          )}
        </View>

        {/* Bank Account Info */}
        <View className="bg-surface rounded-xl p-4 gap-3 border border-border">
          <Text className="text-base font-bold text-foreground">匯款帳戶資訊</Text>
          
          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted">銀行</Text>
              <Text className="text-sm font-semibold text-foreground">{bankName}</Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-muted">帳號</Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-sm font-semibold text-foreground">{bankAccount}</Text>
                <TouchableOpacity
                  onPress={handleCopyAccount}
                  style={{
                    backgroundColor: colors.primary + "20",
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 4,
                  }}
                >
                  <Text className="text-xs text-primary font-semibold">複製</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* Discount Notice */}
        <View className="bg-warning/10 rounded-xl p-4 gap-2 border border-warning/30">
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="info-outline" size={18} color={colors.warning} />
            <Text className="text-sm font-bold text-foreground">折扣說明</Text>
          </View>
          <Text className="text-xs text-muted leading-5">
            已為您扣除 NT$100 優惠。此 NT$100 將在預購商品到貨後，提供賣貨便 100 元賣場下單使用。
          </Text>
        </View>

        {/* 24hr Reminder */}
        <View className="bg-error/10 rounded-xl p-4 gap-2 border border-error/30">
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="access-time" size={18} color={colors.error} />
            <Text className="text-sm font-bold text-error">重要提醒</Text>
          </View>
          <Text className="text-xs text-error/80 leading-5">
            請於 24 小時內完成匯款，逾時訂單將自動取消。
          </Text>
        </View>

        {/* Payment Info Submission */}
        {!submitted ? (
          <View className="bg-surface rounded-xl p-4 gap-4 border border-border">
            <Text className="text-base font-bold text-foreground">回傳匯款資訊</Text>

            {/* Payment Type Selection */}
            <View className="gap-2">
              <Text className="text-sm text-muted">匯款方式</Text>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={() => setPaymentType("atm")}
                  style={{
                    flex: 1,
                    backgroundColor: paymentType === "atm" ? colors.primary + "15" : colors.background,
                    borderWidth: 1.5,
                    borderColor: paymentType === "atm" ? colors.primary : colors.border,
                    borderRadius: 8,
                    padding: 12,
                    alignItems: "center",
                  }}
                >
                  <MaterialIcons
                    name="account-balance"
                    size={20}
                    color={paymentType === "atm" ? colors.primary : colors.muted}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: paymentType === "atm" ? colors.primary : colors.muted,
                      marginTop: 4,
                    }}
                  >
                    ATM/網銀轉帳
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setPaymentType("cardless")}
                  style={{
                    flex: 1,
                    backgroundColor: paymentType === "cardless" ? colors.primary + "15" : colors.background,
                    borderWidth: 1.5,
                    borderColor: paymentType === "cardless" ? colors.primary : colors.border,
                    borderRadius: 8,
                    padding: 12,
                    alignItems: "center",
                  }}
                >
                  <MaterialIcons
                    name="storefront"
                    size={20}
                    color={paymentType === "cardless" ? colors.primary : colors.muted}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: paymentType === "cardless" ? colors.primary : colors.muted,
                      marginTop: 4,
                    }}
                  >
                    無卡存款
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Input Fields */}
            {paymentType === "atm" ? (
              <View className="gap-2">
                <Text className="text-sm font-semibold text-foreground">匯款帳號末五碼</Text>
                <TextInput
                  style={{
                    backgroundColor: colors.background,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 16,
                    color: colors.foreground,
                    borderWidth: 1,
                    borderColor: colors.border,
                    letterSpacing: 4,
                    textAlign: "center",
                  }}
                  placeholder="請輸入末五碼"
                  placeholderTextColor={colors.muted}
                  value={bankLastFive}
                  onChangeText={(text) => setBankLastFive(text.replace(/[^0-9]/g, "").slice(0, 5))}
                  keyboardType="number-pad"
                  maxLength={5}
                />
                <Text className="text-xs text-muted">
                  請輸入您用於轉帳的銀行帳號末五碼
                </Text>
              </View>
            ) : (
              <View className="gap-2">
                <Text className="text-sm font-semibold text-foreground">匯款時間點</Text>
                <TextInput
                  style={{
                    backgroundColor: colors.background,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                    fontSize: 14,
                    color: colors.foreground,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  placeholder="例如：2026/06/12 下午3:30"
                  placeholderTextColor={colors.muted}
                  value={paymentTime}
                  onChangeText={setPaymentTime}
                />
                <Text className="text-xs text-muted">
                  請輸入您至超商/銀行臨櫃無卡存款的時間
                </Text>
              </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSubmitPaymentInfo}
              disabled={submitting}
              style={{
                backgroundColor: colors.primary,
                borderRadius: 8,
                paddingVertical: 14,
                alignItems: "center",
                opacity: submitting ? 0.6 : 1,
              }}
            >
              <Text style={{ color: "#ffffff", fontSize: 16, fontWeight: "600" }}>
                {submitting ? "提交中..." : "提交匯款資訊"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="bg-success/10 rounded-xl p-4 gap-3 border border-success/30 items-center">
            <MaterialIcons name="check-circle" size={48} color={colors.success} />
            <Text className="text-base font-bold text-success">匯款資訊已提交</Text>
            <Text className="text-sm text-muted text-center">
              管理員將核對您的匯款資訊，核准後訂單即正式成立。
            </Text>
          </View>
        )}

        {/* Note about viewing in orders */}
        <View className="bg-surface rounded-xl p-4 gap-2 border border-border">
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="receipt-long" size={18} color={colors.muted} />
            <Text className="text-sm text-muted">
              您可隨時在「我的訂單」中查看此訂單並回傳匯款資訊。
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
