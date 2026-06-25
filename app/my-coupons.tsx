import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { cn } from "@/lib/utils";
import * as Clipboard from "expo-clipboard";


type CouponType = "all" | "app" | "myship";

export default function MyCouponsScreen() {
  const router = useRouter();
  const colors = useColors();
  const [couponType, setCouponType] = useState<CouponType>("all");
  const [searchText, setSearchText] = useState("");

  // Fetch coupons from server
  const { data: couponData, isLoading } = trpc.shares.getCoupons.useQuery({
    couponType: couponType === "all" ? undefined : (couponType as "app" | "myship"),
  });

  const coupons = couponData?.coupons || [];

  // Process coupons with status
  const processedCoupons = useMemo(() => {
    return coupons.map((coupon: any) => {
      const expiryDate = coupon.expiryDate ? new Date(coupon.expiryDate) : null;
      const now = new Date();
      const isExpired = expiryDate ? expiryDate < now : false;
      const daysUntilExpiry = expiryDate
        ? Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        : null;

      return {
        ...coupon,
        expiryDate,
        isExpired,
        daysUntilExpiry,
      };
    });
  }, [coupons]);

  // Filter and search
  const filteredCoupons = useMemo(() => {
    return processedCoupons.filter((coupon: any) => {
      const matchesSearch =
        coupon.code.toLowerCase().includes(searchText.toLowerCase()) ||
        (coupon.description?.toLowerCase().includes(searchText.toLowerCase()) ?? false);

      return matchesSearch;
    });
  }, [processedCoupons, searchText]);

  // Group by status
  const activeCoupons = filteredCoupons.filter((c: any) => !c.isUsed && !c.isExpired);
  const expiredCoupons = filteredCoupons.filter((c: any) => c.isExpired);
  const usedCoupons = filteredCoupons.filter((c: any) => c.isUsed);

  const handleCopyCoupon = async (coupon: any) => {
    try {
      await Clipboard.setStringAsync(coupon.code);
      Alert.alert("成功", `優惠券代碼 ${coupon.code} 已複製到剪貼簿`);
    } catch (error) {
      Alert.alert("錯誤", "複製失敗，請稍後重試");
    }
  };

  const renderCouponCard = (coupon: any) => {
    const isWarning = !coupon.isUsed && coupon.daysUntilExpiry !== null && coupon.daysUntilExpiry <= 7;

    return (
      <View
        key={coupon.id}
        className={cn(
          "bg-surface rounded-lg p-4 mb-3 border",
          coupon.isExpired ? "border-error opacity-60" : isWarning ? "border-warning" : "border-border"
        )}
      >
        {/* Header with code and type badge */}
        <View className="flex-row justify-between items-start mb-2">
          <View className="flex-1">
            <Text className="text-sm font-mono font-bold text-foreground">{coupon.code}</Text>
            {coupon.description && (
              <Text className="text-xs text-muted mt-1">{coupon.description}</Text>
            )}
          </View>
          <View
            className={cn(
              "px-2 py-1 rounded-full",
              coupon.couponType === "app"
                ? "bg-primary"
                : "bg-blue-500"
            )}
          >
            <Text className="text-xs font-semibold text-white">
              {coupon.couponType === "app" ? "App" : "賣貨便"}
            </Text>
          </View>
        </View>

        {/* Discount value */}
        <View className="bg-background rounded p-2 mb-2">
          <Text className="text-lg font-bold text-primary">
            {coupon.discountType === "fixed"
              ? `NT$${coupon.discount}`
              : `${coupon.discount}%`}
          </Text>
          <Text className="text-xs text-muted">
            {coupon.discountType === "fixed" ? "固定折扣" : coupon.discountType === "percentage" ? "百分比折扣" : "折扣"}
          </Text>
        </View>

        {/* Status and expiry info */}
        <View className="flex-row justify-between items-center mb-3">
          <View className="flex-row items-center gap-1">
            {coupon.isUsed ? (
              <>
                <MaterialIcons name="check-circle" size={16} color={colors.success} />
                <Text className="text-xs text-success">已使用</Text>
              </>
            ) : coupon.isExpired ? (
              <>
                <MaterialIcons name="cancel" size={16} color={colors.error} />
                <Text className="text-xs text-error">已過期</Text>
              </>
            ) : isWarning ? (
              <>
                <MaterialIcons name="warning" size={16} color={colors.warning} />
                <Text className="text-xs text-warning">即將過期</Text>
              </>
            ) : (
              <>
                <MaterialIcons name="check-circle" size={16} color={colors.success} />
                <Text className="text-xs text-success">可使用</Text>
              </>
            )}
          </View>

          {coupon.expiryDate && (
            <Text className="text-xs text-muted">
              {coupon.isExpired
                ? "已過期"
                : coupon.daysUntilExpiry !== null
                  ? `${coupon.daysUntilExpiry}天後過期`
                  : ""}
            </Text>
          )}
        </View>

        {/* Copy button for Sanchu coupons */}
        {coupon.couponType === "myship" && !coupon.isUsed && !coupon.isExpired && (
          <TouchableOpacity
            onPress={() => handleCopyCoupon(coupon)}
            className="bg-blue-500 rounded-lg px-3 py-2 flex-row items-center justify-center gap-2"
          >
            <MaterialIcons name="content-copy" size={16} color="white" />
            <Text className="text-sm font-semibold text-white">複製到賣貨便</Text>
          </TouchableOpacity>
        )}
      </View>
    );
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
            <Text className="text-2xl font-bold text-white flex-1">我的優惠券</Text>
          </View>
          <Text className="text-sm text-white opacity-80">
            共 {filteredCoupons.length} 張優惠券
          </Text>
        </View>

        <View className="px-6 py-4">
          {/* Search bar */}
          <View className="flex-row items-center gap-2 bg-surface rounded-lg px-3 py-2 mb-4 border border-border">
            <MaterialIcons name="search" size={20} color={colors.muted} />
            <TextInput
              placeholder="搜尋優惠券代碼或描述"
              placeholderTextColor={colors.muted}
              value={searchText}
              onChangeText={setSearchText}
              className="flex-1 text-foreground"
            />
          </View>

          {/* Filter tabs */}
          <View className="flex-row gap-2 mb-4">
            {(["all", "app", "myship"] as const).map((type) => (
              <TouchableOpacity
                key={type}
                onPress={() => setCouponType(type)}
                className={cn(
                  "px-4 py-2 rounded-full border",
                  couponType === type
                    ? "bg-primary border-primary"
                    : "bg-transparent border-border"
                )}
              >
                <Text
                  className={cn(
                    "text-sm font-semibold",
                    couponType === type ? "text-white" : "text-foreground"
                  )}
                >
                  {type === "all" ? "全部" : type === "app" ? "App優惠券" : "賣貨便優惠券"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Empty state */}
          {filteredCoupons.length === 0 ? (
            <View className="items-center justify-center py-12">
              <MaterialIcons name="card-giftcard" size={48} color={colors.muted} />
              <Text className="text-foreground font-semibold mt-4">沒有優惠券</Text>
              <Text className="text-muted text-sm mt-2">分享商品即可獲得優惠券獎勵</Text>
            </View>
          ) : (
            <>
              {/* Active coupons */}
              {activeCoupons.length > 0 && (
                <View className="mb-6">
                  <Text className="text-sm font-bold text-foreground mb-3">
                    可使用 ({activeCoupons.length})
                  </Text>
                  {activeCoupons.map(renderCouponCard)}
                </View>
              )}

              {/* Expiring soon warning */}
              {activeCoupons.some((c: any) => c.daysUntilExpiry !== null && c.daysUntilExpiry <= 7) && (
                <View className="bg-warning bg-opacity-10 border border-warning rounded-lg p-3 mb-4 flex-row items-start gap-2">
                  <MaterialIcons name="info" size={20} color={colors.warning} />
                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-warning">即將過期</Text>
                    <Text className="text-xs text-warning opacity-80 mt-1">
                      您有優惠券即將在 7 天內過期，請儘快使用
                    </Text>
                  </View>
                </View>
              )}

              {/* Used coupons */}
              {usedCoupons.length > 0 && (
                <View className="mb-6">
                  <Text className="text-sm font-bold text-foreground mb-3">
                    已使用 ({usedCoupons.length})
                  </Text>
                  {usedCoupons.map(renderCouponCard)}
                </View>
              )}

              {/* Expired coupons */}
              {expiredCoupons.length > 0 && (
                <View className="mb-6">
                  <Text className="text-sm font-bold text-foreground mb-3">
                    已過期 ({expiredCoupons.length})
                  </Text>
                  {expiredCoupons.map(renderCouponCard)}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
