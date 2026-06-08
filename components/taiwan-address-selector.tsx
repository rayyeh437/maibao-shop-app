import { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, Modal, ScrollView, FlatList } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

// 台灣完整行政區數據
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
  "宜蘭縣": {
    "宜蘭市": "26001",
    "頭城鎮": "26101",
    "礁溪鎮": "26201",
    "壯圍鄉": "26301",
    "員山鄉": "26401",
    "羅東鎮": "26501",
    "五結鄉": "26601",
    "冬山鄉": "26701",
    "蘇澳鎮": "26801",
    "南澳鄉": "26901",
    "大同鄉": "27001",
  },
  "新竹市": {
    "東區": "30001",
    "北區": "30101",
    "香山區": "30201",
  },
  "新竹縣": {
    "竹北市": "30201",
    "湖口鄉": "30301",
    "新豐鄉": "30401",
    "新埤鄉": "30501",
    "關西鎮": "30601",
    "芎蕉鄉": "30701",
    "寶山鄉": "30801",
    "竹東鎮": "31001",
    "五峰鄉": "31101",
    "橫山鄉": "31201",
    "尖石鄉": "31301",
    "北埔鄉": "31401",
    "峨眉鄉": "31501",
  },
  "苗栗縣": {
    "苗栗市": "36001",
    "頭份鎮": "36101",
    "三灣鄉": "36201",
    "南庄鄉": "36301",
    "獅潭鄉": "36401",
    "後龍鎮": "36501",
    "通霄鎮": "36601",
    "苑裡鎮": "36701",
    "造橋鄉": "36801",
    "頭屋鄉": "36901",
    "公館鄉": "37001",
    "大湖鄉": "37101",
    "泰安鄉": "37201",
    "銅鑼鄉": "37301",
    "三義鄉": "37401",
    "西湖鄉": "37501",
    "卓蘭鎮": "37601",
  },
  "彰化縣": {
    "彰化市": "50001",
    "芬園鄉": "50101",
    "花壇鄉": "50201",
    "秀水鄉": "50301",
    "鹿港鎮": "50501",
    "福興鄉": "50601",
    "線西鄉": "50701",
    "和美鎮": "50801",
    "伸港鄉": "50901",
    "員林鎮": "51001",
    "社頭鄉": "51101",
    "永靖鄉": "51201",
    "埔心鄉": "51301",
    "埔鹽鄉": "51401",
    "大村鄉": "51501",
    "田中鎮": "51601",
    "北斗鎮": "51701",
    "田尾鄉": "51801",
    "溪湖鎮": "51901",
    "二林鎮": "52001",
    "芎蕉鄉": "52101",
    "大城鄉": "52201",
    "竹塘鄉": "52301",
    "溪州鄉": "52401",
  },
  "南投縣": {
    "南投市": "54001",
    "中寮鄉": "54101",
    "草屯鎮": "54201",
    "國姓鄉": "54301",
    "埔里鎮": "54401",
    "仁愛鄉": "54501",
    "名間鄉": "54601",
    "集集鎮": "54701",
    "水里鄉": "54801",
    "魚池鄉": "54901",
    "中興新村": "55001",
    "竹山鎮": "55101",
    "鹿谷鄉": "55201",
  },
  "雲林縣": {
    "斗六市": "64001",
    "斗南鎮": "64101",
    "大埤鄉": "64201",
    "虎尾鎮": "64301",
    "土庫鎮": "64401",
    "褒忠鄉": "64501",
    "東勢鄉": "64601",
    "台西鄉": "64701",
    "麥寮鄉": "64801",
    "口湖鄉": "64901",
    "四湖鄉": "65001",
    "古坑鄉": "65101",
    "莿桐鄉": "65201",
    "林內鄉": "65301",
  },
  "嘉義市": {
    "東區": "60001",
    "西區": "60101",
  },
  "嘉義縣": {
    "番路鄉": "61101",
    "阿里山鄉": "61201",
    "竹山鎮": "61301",
    "中埔鄉": "61401",
    "大埤鄉": "61501",
    "水上鄉": "61601",
    "鹿草鄉": "61701",
    "太保市": "61801",
    "朴子市": "61901",
    "東石鄉": "62001",
    "六腳鄉": "62101",
    "新港鄉": "62201",
    "民雄鄉": "62301",
    "大林鎮": "62401",
    "溪口鄉": "62501",
    "義竹鄉": "62601",
    "布袋鎮": "62701",
  },
  "屏東縣": {
    "屏東市": "90001",
    "屏東鎮": "90101",
    "潮州鎮": "90201",
    "東港鎮": "90301",
    "琉球鄉": "90401",
    "佳冬鄉": "90501",
    "新埤鄉": "90601",
    "長治鄉": "90701",
    "麟洛鄉": "90801",
    "九如鄉": "90901",
    "里港鄉": "91001",
    "高樹鄉": "91101",
    "鹽埔鄉": "91201",
    "高雄縣": "91301",
    "萬丹鄉": "91401",
    "竹田鄉": "91501",
    "內埤鄉": "91601",
    "南州鄉": "91701",
    "林邊鄉": "91801",
    "東林鄉": "91901",
    "枋寮鄉": "92001",
    "枋山鄉": "92101",
    "春日鄉": "92201",
    "獅子鄉": "92301",
    "牡丹鄉": "92401",
  },
  "花蓮縣": {
    "花蓮市": "97001",
    "新城鄉": "97101",
    "秀林鄉": "97201",
    "吉安鄉": "97301",
    "壽豐鄉": "97401",
    "鳳林鎮": "97501",
    "光復鄉": "97601",
    "豐濱鄉": "97701",
    "瑞穗鄉": "97801",
    "萬榮鄉": "97901",
    "玉里鎮": "98001",
    "卓溪鄉": "98101",
  },
  "台東縣": {
    "台東市": "95001",
    "綠島鄉": "95101",
    "蘭嶼鄉": "95201",
    "延平鄉": "95301",
    "卑南鄉": "95401",
    "鹿野鄉": "95501",
    "關山鎮": "95601",
    "海端鄉": "95701",
    "池上鄉": "95801",
    "東河鄉": "95901",
    "成功鎮": "96001",
    "長濱鄉": "96101",
  },
  "澎湖縣": {
    "馬公市": "88001",
    "湖西鄉": "88101",
    "白沙鄉": "88201",
    "西嶼鄉": "88301",
    "望安鄉": "88401",
    "七美鄉": "88501",
  },
  "金門縣": {
    "金城鎮": "89001",
    "金湖鎮": "89101",
    "金沙鎮": "89201",
    "金寧鄉": "89301",
    "烈嶼鄉": "89401",
    "烏坵鄉": "89501",
  },
  "連江縣": {
    "南竿鄉": "09001",
    "北竿鄉": "09101",
    "莒光鄉": "09201",
    "東引鄉": "09301",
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
    const cityList = Object.keys(TAIWAN_CITIES).sort();
    setCities(cityList);
  }, []);

  // 當城市改變時，更新鄉鎮市區列表
  useEffect(() => {
    if (value.city && TAIWAN_CITIES[value.city]) {
      const districtList = Object.keys(TAIWAN_CITIES[value.city]).sort();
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

  return (
    <View className="gap-3">
      {/* 縣市選擇 */}
      <View>
        <Text className="text-sm font-semibold text-foreground mb-2">縣市 *</Text>
        <TouchableOpacity
          onPress={() => setShowCityModal(true)}
          className="border border-border rounded-lg p-3 bg-background flex-row items-center justify-between"
        >
          <Text className={value.city ? "text-foreground" : "text-muted"}>
            {value.city || "選擇縣市"}
          </Text>
          <MaterialIcons name="expand-more" size={20} color={colors.muted} />
        </TouchableOpacity>
      </View>

      {/* 鄉鎮市區選擇 */}
      <View>
        <Text className="text-sm font-semibold text-foreground mb-2">鄉鎮市區 *</Text>
        <TouchableOpacity
          onPress={() => setShowDistrictModal(true)}
          disabled={!value.city}
          className={`border border-border rounded-lg p-3 bg-background flex-row items-center justify-between ${!value.city ? "opacity-50" : ""}`}
        >
          <Text className={value.district ? "text-foreground" : "text-muted"}>
            {value.district || "選擇鄉鎮市區"}
          </Text>
          <MaterialIcons name="expand-more" size={20} color={colors.muted} />
        </TouchableOpacity>
      </View>

      {/* 郵遞區號顯示 */}
      {value.zipCode && (
        <View>
          <Text className="text-sm font-semibold text-foreground mb-2">郵遞區號</Text>
          <View className="border border-border rounded-lg p-3 bg-background">
            <Text className="text-foreground font-medium">{value.zipCode}</Text>
          </View>
        </View>
      )}

      {/* 縣市選擇 Modal */}
      <Modal visible={showCityModal} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-2xl max-h-96">
            <View className="flex-row items-center justify-between p-4 border-b border-border">
              <Text className="text-lg font-semibold text-foreground">選擇縣市</Text>
              <TouchableOpacity onPress={() => setShowCityModal(false)}>
                <MaterialIcons name="close" size={24} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={cities}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleCitySelect(item)}
                  className={`p-4 border-b border-border ${value.city === item ? "bg-primary/10" : ""}`}
                >
                  <Text className={`text-base ${value.city === item ? "text-primary font-semibold" : "text-foreground"}`}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* 鄉鎮市區選擇 Modal */}
      <Modal visible={showDistrictModal} transparent animationType="slide">
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-background rounded-t-2xl max-h-96">
            <View className="flex-row items-center justify-between p-4 border-b border-border">
              <Text className="text-lg font-semibold text-foreground">選擇鄉鎮市區</Text>
              <TouchableOpacity onPress={() => setShowDistrictModal(false)}>
                <MaterialIcons name="close" size={24} color={colors.foreground} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={districts}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleDistrictSelect(item)}
                  className={`p-4 border-b border-border ${value.district === item ? "bg-primary/10" : ""}`}
                >
                  <Text className={`text-base ${value.district === item ? "text-primary font-semibold" : "text-foreground"}`}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
