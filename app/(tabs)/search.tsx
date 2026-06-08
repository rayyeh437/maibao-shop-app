import { ScrollView, Text, View, TouchableOpacity, TextInput, FlatList } from "react-native";
import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScreenContainer } from "@/components/screen-container";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useColors } from "@/hooks/use-colors";

/**
 * Search Screen - 搜索結果頁面
 *
 * 顯示搜索結果、搜索歷史、熱門搜索等
 */

interface SearchResult {
  id: string;
  title: string;
  price: number;
  image?: string;
  rating?: number;
}

const MOCK_SEARCH_RESULTS: SearchResult[] = [
  { id: "1", title: "商品 A", price: 299, rating: 4.5 },
  { id: "2", title: "商品 B", price: 399, rating: 4.2 },
  { id: "3", title: "商品 C", price: 199, rating: 4.8 },
  { id: "4", title: "商品 D", price: 499, rating: 4.0 },
];

const SEARCH_HISTORY = ["手機殼", "充電器", "保護貼"];
const HOT_SEARCHES = ["新品", "優惠", "熱銷", "限時"];

export default function SearchScreen() {
  const colors = useColors();
  const router = useRouter();
  const { query } = useLocalSearchParams<{ query?: string }>();
  const [searchQuery, setSearchQuery] = useState(query || "");
  const [results, setResults] = useState<SearchResult[]>(MOCK_SEARCH_RESULTS);
  const [hasSearched, setHasSearched] = useState(!!query);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setHasSearched(true);
      // TODO: 連接實際搜索 API
      setResults(MOCK_SEARCH_RESULTS);
    }
  };

  const handleSearchHistoryPress = (term: string) => {
    setSearchQuery(term);
    setHasSearched(true);
    // TODO: 連接實際搜索 API
  };

  const handleHotSearchPress = (term: string) => {
    setSearchQuery(term);
    setHasSearched(true);
    // TODO: 連接實際搜索 API
  };

  return (
    <ScreenContainer className="p-0">
      {/* Search Bar */}
      <View className="bg-surface border-b border-border px-4 py-3 gap-2">
        <View className="flex-row items-center gap-2 px-3 py-2 rounded-lg bg-background border border-border">
          <MaterialIcons name="search" size={20} color={colors.muted} />
          <TextInput
            placeholder="搜尋商品..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            className="flex-1 text-foreground"
            style={{ fontSize: 14 }}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <MaterialIcons name="close" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          onPress={handleSearch}
          className="bg-primary rounded-lg py-2 items-center"
        >
          <Text className="text-white font-semibold">搜尋</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {hasSearched ? (
        // Search Results
        <View className="flex-1">
          {results.length > 0 ? (
            <FlatList
              data={results}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity className="bg-surface border-b border-border p-4 flex-row gap-4">
                  <View className="w-20 h-20 bg-border rounded-lg" />
                  <View className="flex-1 justify-between">
                    <View>
                      <Text className="text-base font-semibold text-foreground">
                        {item.title}
                      </Text>
                      {item.rating && (
                        <View className="flex-row items-center gap-1 mt-1">
                          <MaterialIcons name="star" size={14} color="#FFA500" />
                          <Text className="text-xs text-muted">{item.rating}</Text>
                        </View>
                      )}
                    </View>
                    <Text className="text-lg font-bold text-primary">
                      NT${item.price}
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              contentContainerStyle={{ paddingBottom: 20 }}
            />
          ) : (
            <View className="flex-1 items-center justify-center gap-4 px-6">
              <MaterialIcons name="search-off" size={48} color={colors.muted} />
              <Text className="text-lg font-semibold text-foreground">
                找不到相符的商品
              </Text>
              <Text className="text-sm text-muted text-center">
                試試其他搜尋詞或瀏覽分類商品
              </Text>
            </View>
          )}
        </View>
      ) : (
        // Initial State - History & Hot Searches
        <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
          <View className="px-6 py-6 gap-6">
            {/* Search History */}
            {SEARCH_HISTORY.length > 0 && (
              <View className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-foreground">搜尋歷史</Text>
                  <TouchableOpacity>
                    <MaterialIcons name="delete-outline" size={20} color={colors.muted} />
                  </TouchableOpacity>
                </View>
                <View className="flex-row flex-wrap gap-2">
                  {SEARCH_HISTORY.map((term, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleSearchHistoryPress(term)}
                      className="px-4 py-2 bg-surface rounded-full border border-border"
                    >
                      <Text className="text-sm text-foreground">{term}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Hot Searches */}
            <View className="gap-3">
              <Text className="text-lg font-bold text-foreground">熱門搜尋</Text>
              <View className="flex-row flex-wrap gap-2">
                {HOT_SEARCHES.map((term, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleHotSearchPress(term)}
                    className="px-4 py-2 bg-primary/10 rounded-full border border-primary/20"
                  >
                    <Text className="text-sm text-primary font-semibold">{term}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}
