import React, { useState, useRef, useEffect } from "react";
import {
  View,
  ScrollView,
  Image,
  Text,
  TouchableOpacity,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useColors } from "@/hooks/use-colors";

export interface CarouselItem {
  id: string;
  imageUrl: any; // 支援本地資源和 URI
  title?: string;
  onPress?: () => void;
}

interface CarouselProps {
  items: CarouselItem[];
  autoPlay?: boolean;
  autoPlayInterval?: number;
  height?: number;
  onItemPress?: (item: CarouselItem) => void;
}

const { width: screenWidth } = Dimensions.get("window");

/**
 * Carousel Component - 左右可滑動的圖片輪播
 *
 * 特性：
 * - 支援自動播放
 * - 顯示頁碼指示器
 * - 支援點擊事件
 * - 響應式設計
 */
export function Carousel({
  items,
  autoPlay = true,
  autoPlayInterval = 5000,
  height = 200,
  onItemPress,
}: CarouselProps) {
  const colors = useColors();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const autoPlayTimerRef = useRef<any>(null);

  // 自動播放邏輯
  useEffect(() => {
    if (!autoPlay || items.length <= 1) return;

    const startAutoPlay = () => {
      autoPlayTimerRef.current = setInterval(() => {
        setCurrentIndex((prev) => {
          const nextIndex = (prev + 1) % items.length;
          scrollViewRef.current?.scrollTo({
            x: nextIndex * screenWidth,
            animated: true,
          });
          return nextIndex;
        });
      }, autoPlayInterval);
    };

    startAutoPlay();

    return () => {
      if (autoPlayTimerRef.current) {
        clearInterval(autoPlayTimerRef.current);
      }
    };
  }, [autoPlay, autoPlayInterval, items.length]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / screenWidth);
    setCurrentIndex(index);
  };

  const handleItemPress = (item: CarouselItem) => {
    if (item.onPress) {
      item.onPress();
    }
    if (onItemPress) {
      onItemPress(item);
    }
  };

  if (items.length === 0) {
    return (
      <View
        style={{ width: screenWidth, height }}
        className="bg-surface items-center justify-center"
      >
        <Text className="text-muted">沒有圖片</Text>
      </View>
    );
  }

  return (
    <View>
      {/* Carousel Container */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        scrollEventThrottle={16}
        onScroll={handleScroll}
        showsHorizontalScrollIndicator={false}
        scrollEnabled={true}
        style={{ width: screenWidth, height }}
      >
        {items.map((item) => (
          <TouchableOpacity
            key={item.id}
            onPress={() => handleItemPress(item)}
            activeOpacity={0.8}
            style={{ width: screenWidth, height }}
          >
            <Image
              source={item.imageUrl}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Pagination Dots */}
      {items.length > 1 && (
        <View className="flex-row items-center justify-center gap-2 py-3 bg-background">
          {items.map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => {
                scrollViewRef.current?.scrollTo({
                  x: index * screenWidth,
                  animated: true,
                });
                setCurrentIndex(index);
              }}
              className={`rounded-full transition-all ${
                index === currentIndex
                  ? "bg-primary"
                  : "bg-border"
              }`}
              style={{
                width: index === currentIndex ? 10 : 8,
                height: 8,
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
