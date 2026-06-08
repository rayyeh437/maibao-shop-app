import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView, FlatList } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

let getCityData: any = null;

try {
  const twCitySelector = require("tw-city-selector");
  getCityData = twCitySelector.getCityData;
} catch (e) {
  // Fallback for web environment
  getCityData = () => ({});
}

interface AddressData {
  city: string;
  district: string;
  zipCode: string;
}

interface TaiwanAddressSelectorProps {
  value: AddressData;
  onChange: (data: AddressData) => void;
}

export function TaiwanAddressSelector({ value, onChange }: TaiwanAddressSelectorProps) {
  const colors = useColors();
  const [showCityModal, setShowCityModal] = useState(false);
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [cities, setCities] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);

  // 初始化城市列表
  useEffect(() => {
    const cityData = getCityData();
    const cityList = Object.keys(cityData);
    setCities(cityList);
  }, []);

  // 當城市改變時，更新鄉鎮市區列表
  useEffect(() => {
    if (value.city) {
      const cityData = getCityData();
      const districtData = cityData[value.city];
      if (districtData) {
        setDistricts(Object.keys(districtData));
        // 重置鄉鎮市區
        onChange({
          ...value,
          district: "",
          zipCode: "",
        });
      }
    }
  }, [value.city]);

  // 當鄉鎮市區改變時，自動填入郵遞區號
  useEffect(() => {
    if (value.city && value.district) {
      const cityData = getCityData();
      const districtData = cityData[value.city];
      if (districtData && districtData[value.district]) {
        const zipCode = districtData[value.district];
        onChange({
          ...value,
          zipCode: zipCode,
        });
      }
    }
  }, [value.city, value.district]);

  const handleCitySelect = (city: string) => {
    onChange({
      ...value,
      city,
      district: "",
      zipCode: "",
    });
    setShowCityModal(false);
  };

  const handleDistrictSelect = (district: string) => {
    onChange({
      ...value,
      district,
    });
    setShowDistrictModal(false);
  };

  const renderCityOption = ({ item }: { item: string }) => (
    <TouchableOpacity
      onPress={() => handleCitySelect(item)}
      className="px-4 py-3 border-b border-border"
    >
      <Text className="text-base text-foreground">{item}</Text>
    </TouchableOpacity>
  );

  const renderDistrictOption = ({ item }: { item: string }) => (
    <TouchableOpacity
      onPress={() => handleDistrictSelect(item)}
      className="px-4 py-3 border-b border-border"
    >
      <Text className="text-base text-foreground">{item}</Text>
    </TouchableOpacity>
  );

  return (
    <View className="gap-4">
      {/* City Selector */}
      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">縣市 *</Text>
        <TouchableOpacity
          onPress={() => setShowCityModal(true)}
          className="flex-row items-center justify-between border border-border rounded-lg px-4 py-3 bg-surface"
        >
          <Text className={value.city ? "text-base text-foreground" : "text-base text-muted"}>
            {value.city || "請選擇縣市"}
          </Text>
          <MaterialIcons name="expand-more" size={24} color={colors.muted} />
        </TouchableOpacity>
      </View>

      {/* District Selector */}
      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">鄉鎮市區 *</Text>
        <TouchableOpacity
          onPress={() => value.city && setShowDistrictModal(true)}
          disabled={!value.city}
          className={`flex-row items-center justify-between border border-border rounded-lg px-4 py-3 ${
            value.city ? "bg-surface" : "bg-gray-200"
          }`}
        >
          <Text
            className={
              value.district
                ? "text-base text-foreground"
                : value.city
                  ? "text-base text-muted"
                  : "text-base text-gray-400"
            }
          >
            {value.district || (value.city ? "請選擇鄉鎮市區" : "請先選擇縣市")}
          </Text>
          <MaterialIcons
            name="expand-more"
            size={24}
            color={value.city ? colors.muted : "#ccc"}
          />
        </TouchableOpacity>
      </View>

      {/* Zip Code Display */}
      <View className="gap-2">
        <Text className="text-sm font-semibold text-foreground">郵遞區號</Text>
        <View className="border border-border rounded-lg px-4 py-3 bg-gray-100">
          <Text className="text-base text-foreground font-mono">
            {value.zipCode || "－"}
          </Text>
        </View>
      </View>

      {/* City Modal */}
      <Modal
        visible={showCityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCityModal(false)}
      >
        <View className="flex-1 bg-black/50">
          <View className="flex-1 mt-auto bg-white rounded-t-2xl max-h-2/3">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
              <Text className="text-lg font-bold text-foreground">選擇縣市</Text>
              <TouchableOpacity onPress={() => setShowCityModal(false)} className="p-2">
                <MaterialIcons name="close" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* City List */}
            <FlatList
              data={cities}
              keyExtractor={(item) => item}
              renderItem={renderCityOption}
              contentContainerStyle={{ flexGrow: 1 }}
            />
          </View>
        </View>
      </Modal>

      {/* District Modal */}
      <Modal
        visible={showDistrictModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDistrictModal(false)}
      >
        <View className="flex-1 bg-black/50">
          <View className="flex-1 mt-auto bg-white rounded-t-2xl max-h-2/3">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
              <Text className="text-lg font-bold text-foreground">
                選擇鄉鎮市區 ({value.city})
              </Text>
              <TouchableOpacity onPress={() => setShowDistrictModal(false)} className="p-2">
                <MaterialIcons name="close" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* District List */}
            <FlatList
              data={districts}
              keyExtractor={(item) => item}
              renderItem={renderDistrictOption}
              contentContainerStyle={{ flexGrow: 1 }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
