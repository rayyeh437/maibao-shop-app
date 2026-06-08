import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView, FlatList } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

// 台灣行政區數據 - 直接定義而不是動態導入
const TAIWAN_CITIES: Record<string, Record<string, string>> = {
  "台北市": {
    "中正區": "10001",
    "大同區": "10002",
    "中山區": "10003",
    "松山區": "10004",
    "大安區": "10005",
    "文山區": "10006",
    "南港區": "10007",
    "內湖區": "10008",
    "士林區": "10009",
    "北投區": "10010",
  },
  "新北市": {
    "板橋區": "22001",
    "新莊區": "24201",
    "中和區": "23501",
    "永和區": "23401",
    "土城區": "23601",
    "樹林區": "23801",
    "三峽區": "23701",
    "鶯歌區": "23901",
    "三重區": "24101",
    "蘆洲區": "24801",
    "五股區": "24801",
    "泰山區": "24301",
    "林口區": "24801",
    "八里區": "24901",
    "淡水區": "25101",
    "三芝區": "25201",
    "石門區": "25301",
    "金山區": "20801",
    "萬里區": "20801",
    "貢寮區": "22801",
    "瑞芳區": "22701",
    "汐止區": "22101",
    "平溪區": "22600",
    "侯硐區": "22701",
    "雙溪區": "22500",
    "烏來區": "23301",
  },
  "桃園市": {
    "桃園區": "33001",
    "中壢區": "32001",
    "平鎮區": "32100",
    "龍潭區": "32500",
    "楊梅區": "32600",
    "新屋區": "32700",
    "觀音區": "32800",
    "大溪區": "32500",
    "八德區": "33401",
    "蘆竹區": "33800",
  },
  "台中市": {
    "中區": "40001",
    "東區": "40101",
    "南區": "40301",
    "西區": "40401",
    "北區": "40401",
    "西屯區": "40701",
    "南屯區": "40801",
    "北屯區": "40801",
    "豐原區": "42001",
    "東勢區": "42200",
    "石岡區": "42300",
    "新社區": "42600",
    "和平區": "42700",
    "霧峰區": "41301",
    "太平區": "41101",
    "大里區": "41201",
    "烏日區": "41401",
    "龍井區": "43401",
    "大肚區": "43201",
    "沙鹿區": "43301",
    "梧棲區": "43501",
    "清水區": "43601",
    "大甲區": "43701",
    "外埔區": "43801",
    "大安區": "43901",
  },
  "台南市": {
    "中西區": "70001",
    "東區": "70101",
    "南區": "70301",
    "北區": "70401",
    "安平區": "70801",
    "安南區": "70901",
    "永康區": "71001",
    "歸仁區": "71101",
    "新化區": "71201",
    "左鎮區": "71301",
    "玉井區": "71401",
    "楠西區": "71501",
    "南化區": "71601",
    "仁德區": "71701",
    "關廟區": "71801",
    "龍崗區": "71801",
    "官田區": "72001",
    "麻豆區": "72101",
    "佳里區": "72201",
    "西港區": "72301",
    "七股區": "72401",
    "將軍區": "72501",
    "北門區": "72601",
    "學甲區": "72701",
    "柳營區": "72801",
    "後壁區": "73001",
    "白河區": "73101",
    "東山區": "73201",
    "六甲區": "73301",
    "下營區": "73401",
  },
  "高雄市": {
    "新興區": "80001",
    "前金區": "80101",
    "苓雅區": "80201",
    "鹽埕區": "80301",
    "鼓山區": "80401",
    "旗津區": "80501",
    "前鎮區": "80601",
    "小港區": "80701",
    "三民區": "80801",
    "楠梓區": "81101",
    "左營區": "81301",
    "仁武區": "81401",
    "大社區": "81501",
    "岡山區": "82001",
    "路竹區": "82101",
    "阿蓮區": "82201",
    "田寮區": "82301",
    "燕巢區": "82401",
    "橋頭區": "82500",
    "梓官區": "82600",
    "彌陀區": "82700",
    "永安區": "82800",
    "茄萣區": "82900",
    "旗山區": "84201",
    "美濃區": "84301",
    "六龜區": "84401",
    "內門區": "84501",
    "杉林區": "84601",
    "甲仙區": "84701",
    "桃源區": "84801",
    "那瑪夏區": "84901",
    "茂林區": "85001",
  },
};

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
    const cityList = Object.keys(TAIWAN_CITIES);
    setCities(cityList);
  }, []);

  // 當城市改變時，更新鄉鎮市區列表
  useEffect(() => {
    if (value.city && TAIWAN_CITIES[value.city]) {
      const districtList = Object.keys(TAIWAN_CITIES[value.city]);
      setDistricts(districtList);
    }
  }, [value.city]);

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
    // 自動填入郵遞區號
    const zipCode = TAIWAN_CITIES[value.city]?.[district] || "";

    onChange({
      ...value,
      district,
      zipCode,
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
