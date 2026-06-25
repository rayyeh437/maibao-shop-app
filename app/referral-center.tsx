import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Share, Clipboard } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { cn } from "@/lib/utils";

export default function ReferralCenterScreen() {
  const router = useRouter();
  const colors = useColors();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  // Fetch referral statistics
  // @ts-ignore
  const { data: referralStats, isLoading } = trpc.referrals.getMyStats.useQuery();

  const formatMemberCode = (id: number | string | undefined): string => {
    if (!id) return "---";
    const numId = typeof id === "string" ? parseInt(id, 10) : id;
    return `SM${String(numId).padStart(6, "0")}`;
  };

  const memberCode = formatMemberCode(user?.id);
  const referralLink = user?.id ? `https://maibaoshop.app/register?ref=${memberCode}` : "";

  const handleCopyLink = async () => {
    if (memberCode && memberCode !== "---") {
      await Clipboard.setString(memberCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyReferralLink = async () => {
    if (referralLink) {
      await Clipboard.setString(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareLink = async () => {
    try {
      await Share.share({
        message: `加入我的推薦計劃！使用我的推薦代碼 ${memberCode} 或點擊連結註冊，雙方都可獲得獎勵！\n\n${referralLink}`,
        title: "推薦 SIMENG",
      });
    } catch (error) {
      console.error("Share failed:", error);
    }
  };

  return (
    <ScreenContainer className="p-0">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        {/* Header with back button */}
        <View className="bg-primary px-6 py-6">
          <View className="flex-row items-center gap-3 mb-3">
            <TouchableOpacity onPress={() => router.back()}>
              <MaterialIcons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
            <Text className="text-2xl font-bold text-white flex-1">推薦中心</Text>
          </View>
          <Text className="text-sm text-white opacity-80">
            邀請朋友加入，雙方都能獲得獎勵
          </Text>
        </View>

        <View className="px-6 py-6 gap-6">
          {/* Referral Code Section */}
          <View className="bg-surface rounded-lg p-4 border border-border">
            <Text className="text-sm font-semibold text-muted mb-3">您的推薦代碼</Text>
            <View className="bg-background rounded-lg p-4 flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-primary font-mono">{memberCode}</Text>
              <TouchableOpacity
                onPress={handleCopyLink}
                className="bg-primary px-3 py-2 rounded-lg"
              >
                <MaterialIcons
                  name={copied ? "check" : "content-copy"}
                  size={20}
                  color="white"
                />
              </TouchableOpacity>
            </View>
            {copied && (
              <Text className="text-xs text-success mt-2">✓ 已複製到剪貼簿</Text>
            )}
          </View>

          {/* Referral Link Section */}
          <View className="bg-surface rounded-lg p-4 border border-border">
            <Text className="text-sm font-semibold text-muted mb-3">推薦連結</Text>
            <View className="bg-background rounded-lg p-3 mb-3">
              <Text className="text-xs text-muted break-words">{referralLink}</Text>
            </View>
            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={handleCopyLink}
                className="flex-1 bg-primary px-3 py-2 rounded-lg flex-row items-center justify-center gap-2"
              >
                <MaterialIcons name="content-copy" size={18} color="white" />
                <Text className="text-white font-semibold">複製連結</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShareLink}
                className="flex-1 bg-blue-500 px-3 py-2 rounded-lg flex-row items-center justify-center gap-2"
              >
                <MaterialIcons name="share" size={18} color="white" />
                <Text className="text-white font-semibold">分享</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Statistics Section */}
          <View className="gap-3">
            <Text className="text-sm font-semibold text-foreground">推薦統計</Text>
            <View className="flex-row gap-3">
              <View className="flex-1 bg-surface rounded-lg p-4 border border-border items-center">
                <Text className="text-2xl font-bold text-primary">
                  {referralStats?.totalReferrals || 0}
                </Text>
                <Text className="text-xs text-muted mt-1">成功推薦</Text>
              </View>
              <View className="flex-1 bg-surface rounded-lg p-4 border border-border items-center">
                <Text className="text-2xl font-bold text-success">
                  {referralStats?.totalRewards || 0}
                </Text>
                <Text className="text-xs text-muted mt-1">獲得獎勵</Text>
              </View>
            </View>
          </View>

          {/* Referral History */}
            {referralStats?.referrals && Array.isArray(referralStats.referrals) && referralStats.referrals.length > 0 ? (
            <View className="gap-3">
              <Text className="text-sm font-semibold text-foreground">推薦歷史</Text>
              <View className="gap-2">
                {referralStats.referrals.map((referral: any) => (
                  <View
                    key={referral.id}
                    className="bg-surface rounded-lg p-3 border border-border flex-row items-center justify-between"
                  >
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-foreground">
                        {referral.referredUserName || "未知用戶"}
                      </Text>
                      <Text className="text-xs text-muted mt-1">
                        {new Date(referral.createdAt).toLocaleDateString("zh-TW")}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-sm font-bold text-success">
                        +{referral.rewardAmount}
                      </Text>
                      <Text className="text-xs text-muted">
                        {referral.rewardType === "points" ? "積分" : "優惠券"}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View className="bg-surface rounded-lg p-6 items-center border border-border">
              <MaterialIcons name="people-outline" size={48} color={colors.muted} />
              <Text className="text-sm text-muted mt-3 text-center">
                還沒有推薦任何人，開始分享您的推薦連結吧！
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
