import { View, Text } from "react-native";
import { useColors } from "@/hooks/use-colors";

export function AddressSkeleton() {
  const colors = useColors();

  return (
    <View className="mx-4 mb-3 bg-surface rounded-lg p-4 border border-border">
      {/* Header skeleton */}
      <View className="flex-row items-start justify-between mb-3">
        <View className="flex-1">
          {/* Name skeleton */}
          <View
            className="h-5 rounded bg-border/50 mb-2"
            style={{ width: "60%" }}
          />
          {/* Phone skeleton */}
          <View
            className="h-4 rounded bg-border/30 mt-1"
            style={{ width: "40%" }}
          />
        </View>
        {/* Badge skeleton */}
        <View className="bg-primary/20 px-2 py-1 rounded">
          <Text className="text-xs font-bold text-primary/50">預設</Text>
        </View>
      </View>

      {/* Address line 1 skeleton */}
      <View
        className="h-4 rounded bg-border/30 mb-3"
        style={{ width: "70%" }}
      />

      {/* Address line 2 skeleton */}
      <View
        className="h-4 rounded bg-border/30 mb-4"
        style={{ width: "85%" }}
      />

      {/* Buttons skeleton */}
      <View className="flex-row gap-2">
        {/* Edit button skeleton */}
        <View className="flex-1 bg-primary/10 rounded-lg py-2" />
        {/* Set default button skeleton */}
        <View className="flex-1 bg-primary/10 rounded-lg py-2" />
        {/* Delete button skeleton */}
        <View className="flex-1 bg-error/10 rounded-lg py-2" />
      </View>
    </View>
  );
}
