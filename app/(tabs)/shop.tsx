import { View, ActivityIndicator, Text, TouchableOpacity, Alert } from "react-native";
import { WebView } from "react-native-webview";
import { useState, useRef } from "react";
import { ScreenContainer } from "@/components/screen-container";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

/**
 * Shop Screen - WebView Integration
 *
 * 嵌入 7-11 賣貨便賣場的 WebView 頁面
 * 提供重新整理、返回、前進等導航功能
 */
export default function ShopScreen() {
  const colors = useColors();
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // TODO: 替換為實際的賣貨便賣場網址
  // 格式: https://myship.7-11.com.tw/shop/{seller_id}
  const SHOP_URL = "https://myship.7-11.com.tw/";

  const handleGoBack = () => {
    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    }
  };

  const handleGoForward = () => {
    if (canGoForward && webViewRef.current) {
      webViewRef.current.goForward();
    }
  };

  const handleRefresh = () => {
    if (webViewRef.current) {
      webViewRef.current.reload();
    }
  };

  const handleLoadStart = () => {
    setLoading(true);
    setError(null);
  };

  const handleLoadEnd = () => {
    setLoading(false);
  };

  const handleError = (syntheticEvent: any) => {
    const { nativeEvent } = syntheticEvent;
    setError(nativeEvent.description || "載入頁面時出錯");
    setLoading(false);
  };

  return (
    <ScreenContainer className="p-0">
      {/* Navigation Bar */}
      <View className="flex-row items-center justify-between bg-surface border-b border-border px-4 py-3 gap-2">
        <TouchableOpacity
          onPress={handleGoBack}
          disabled={!canGoBack}
          className="p-2"
        >
          <MaterialIcons
            name="arrow-back"
            size={24}
            color={canGoBack ? colors.primary : colors.muted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleGoForward}
          disabled={!canGoForward}
          className="p-2"
        >
          <MaterialIcons
            name="arrow-forward"
            size={24}
            color={canGoForward ? colors.primary : colors.muted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleRefresh}
          disabled={loading}
          className="p-2 flex-1"
        >
          <MaterialIcons
            name="refresh"
            size={24}
            color={loading ? colors.muted : colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Loading Progress Bar */}
      {loading && (
        <View className="h-1 bg-primary" />
      )}

      {/* Error State */}
      {error && (
        <View className="bg-error/10 border-b border-error px-4 py-3 gap-2">
          <Text className="text-sm font-semibold text-error">載入失敗</Text>
          <Text className="text-xs text-error/80">{error}</Text>
          <TouchableOpacity
            onPress={handleRefresh}
            className="mt-2 bg-error px-3 py-2 rounded-lg items-center"
          >
            <Text className="text-white text-sm font-semibold">重試</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* WebView */}
      <View className="flex-1">
        {!error ? (
          <WebView
            ref={webViewRef}
            source={{ uri: SHOP_URL }}
            onLoadStart={handleLoadStart}
            onLoadEnd={handleLoadEnd}
            onError={handleError}
            onNavigationStateChange={(navState: any) => {
              setCanGoBack(navState.canGoBack);
              setCanGoForward(navState.canGoForward);
            }}
            startInLoadingState={true}
            renderLoading={() => (
              <View className="flex-1 items-center justify-center bg-background">
                <ActivityIndicator size="large" color={colors.primary} />
                <Text className="mt-4 text-muted">載入中...</Text>
              </View>
            )}
            // 允許 JavaScript 以支援賣貨便互動功能
            javaScriptEnabled={true}
            // 允許混合內容（HTTP + HTTPS）
            mixedContentMode="always"
            // 設定 User Agent 以支援更好的相容性
            userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15"
          />
        ) : (
          <View className="flex-1 items-center justify-center bg-background gap-4 px-6">
            <MaterialIcons name="error-outline" size={48} color={colors.error} />
            <Text className="text-lg font-semibold text-foreground text-center">
              無法載入賣場
            </Text>
            <Text className="text-sm text-muted text-center">
              請檢查您的網路連線，或稍後重試。
            </Text>
            <TouchableOpacity
              onPress={handleRefresh}
              className="bg-primary px-6 py-3 rounded-lg mt-4"
            >
              <Text className="text-white font-semibold">重新載入</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
