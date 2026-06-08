import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, Text } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";
import { useAuth } from "@/hooks/use-auth";

interface HeaderProps {
  onSearch?: (query: string) => void;
  onProfilePress?: () => void;
  onCartPress?: () => void;
}

/**
 * Header Component - 頂部導航欄
 *
 * 包含：
 * - 搜索欄
 * - 會員按鈕
 * - 購物車圖示
 */
export function Header({ onSearch, onProfilePress, onCartPress }: HeaderProps) {
  const colors = useColors();
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchActive, setIsSearchActive] = useState(false);

  const handleSearch = () => {
    if (onSearch && searchQuery.trim()) {
      onSearch(searchQuery);
    }
  };

  return (
    <View className="bg-surface border-b border-border">
      {/* Top Bar - Logo & Actions */}
      <View className="flex-row items-center justify-between px-4 py-3 gap-2">
        {/* Logo/Brand */}
        <Text className="text-lg font-bold text-primary">SIMENG</Text>

        {/* Right Actions */}
        <View className="flex-row items-center gap-3">
          {/* Profile Button */}
          <TouchableOpacity
            onPress={onProfilePress}
            className="p-2"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons
              name={isAuthenticated ? "account-circle" : "login"}
              size={24}
              color={colors.primary}
            />
          </TouchableOpacity>

          {/* Cart Button */}
          <TouchableOpacity
            onPress={onCartPress}
            className="p-2 relative"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons name="shopping-cart" size={24} color={colors.primary} />
            {/* Cart Badge */}
            <View className="absolute top-1 right-1 w-5 h-5 bg-error rounded-full items-center justify-center">
              <Text className="text-white text-xs font-bold">0</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View className="px-4 py-2">
        <View
          className={`flex-row items-center gap-2 px-3 py-2 rounded-lg border ${
            isSearchActive ? "bg-white border-primary" : "bg-background border-border"
          }`}
        >
          <MaterialIcons name="search" size={20} color={colors.muted} />
          <TextInput
            placeholder="搜尋商品..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchActive(true)}
            onBlur={() => setIsSearchActive(false)}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            className="flex-1 text-foreground"
            style={{ fontSize: 14 }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearchQuery("");
                setIsSearchActive(false);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons name="close" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}
