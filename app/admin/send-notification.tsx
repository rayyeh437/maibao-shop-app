import { useState, useEffect } from "react";
import {
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

type NotificationType = "orders" | "promotions" | "messages" | "reminders";

interface NotificationTypeOption {
  id: NotificationType;
  label: string;
  icon: string;
  color: string;
  description: string;
}

const NOTIFICATION_TYPES: NotificationTypeOption[] = [
  {
    id: "orders",
    label: "訂單通知",
    icon: "local-shipping",
    color: "#22C55E",
    description: "訂單狀態更新、出貨通知",
  },
  {
    id: "promotions",
    label: "促銷活動",
    icon: "campaign",
    color: "#F59E0B",
    description: "優惠活動、新品上架",
  },
  {
    id: "messages",
    label: "訊息通知",
    icon: "chat",
    color: "#0a7ea4",
    description: "客服回覆、系統訊息",
  },
  {
    id: "reminders",
    label: "提醒通知",
    icon: "notifications-active",
    color: "#8B5CF6",
    description: "降價提醒、庫存提醒",
  },
];

interface SentNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  timestamp: number;
}

export default function SendNotificationAdmin() {
  const router = useRouter();
  const colors = useColors();
  const [selectedType, setSelectedType] = useState<NotificationType>("promotions");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sentHistory, setSentHistory] = useState<SentNotification[]>([]);

  const sendMutation = trpc.notifications.send.useMutation();
  const { data: historyData, refetch: refetchHistory } = trpc.notifications.list.useQuery(
    { limit: 20, offset: 0 },
    { enabled: showHistory }
  );

  useEffect(() => {
    if (historyData) {
      setSentHistory(
        historyData.notifications.map((n) => ({
          id: n.id,
          type: n.type,
          title: n.title,
          body: n.body,
          timestamp: n.timestamp,
        }))
      );
    }
  }, [historyData]);

  const handleSend = async () => {
    if (!title.trim()) {
      Alert.alert("錯誤", "請輸入通知標題");
      return;
    }
    if (!body.trim()) {
      Alert.alert("錯誤", "請輸入通知內容");
      return;
    }

    Alert.alert(
      "確認發送",
      `確定要發送「${title}」通知給所有使用者嗎？`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "發送",
          style: "default",
          onPress: async () => {
            setSending(true);
            try {
              await sendMutation.mutateAsync({
                type: selectedType,
                title: title.trim(),
                body: body.trim(),
              });
              Alert.alert("成功", "通知已發送給所有使用者！", [
                {
                  text: "確定",
                  onPress: () => {
                    setTitle("");
                    setBody("");
                    if (showHistory) refetchHistory();
                  },
                },
              ]);
            } catch (error: any) {
              Alert.alert("發送失敗", error?.message || "請稍後重試");
            } finally {
              setSending(false);
            }
          },
        },
      ]
    );
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
  };

  const getTypeInfo = (type: string) => {
    return NOTIFICATION_TYPES.find((t) => t.id === type) || NOTIFICATION_TYPES[0];
  };

  return (
    <ScreenContainer className="p-0">
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderBottomWidth: 0.5,
          borderBottomColor: colors.border,
        }}
      >
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <MaterialIcons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: "bold", color: colors.foreground, flex: 1 }}>
          推播通知
        </Text>
        <TouchableOpacity
          onPress={() => setShowHistory(!showHistory)}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 6,
            backgroundColor: showHistory ? colors.primary : colors.surface,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: "600",
              color: showHistory ? "#fff" : colors.primary,
            }}
          >
            {showHistory ? "編輯通知" : "發送紀錄"}
          </Text>
        </TouchableOpacity>
      </View>

      {showHistory ? (
        /* History View */
        <FlatList
          data={sentHistory}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 60 }}>
              <MaterialIcons name="history" size={48} color={colors.muted} />
              <Text style={{ color: colors.muted, marginTop: 12, fontSize: 15 }}>
                尚無發送紀錄
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const typeInfo = getTypeInfo(item.type);
            return (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 10,
                  borderLeftWidth: 3,
                  borderLeftColor: typeInfo.color,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                  <MaterialIcons name={typeInfo.icon as any} size={16} color={typeInfo.color} />
                  <Text style={{ fontSize: 12, color: colors.muted, marginLeft: 6 }}>
                    {typeInfo.label}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.muted, marginLeft: "auto" }}>
                    {formatDate(item.timestamp)}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 4 }}>
                  {item.title}
                </Text>
                <Text style={{ fontSize: 13, color: colors.muted, lineHeight: 18 }}>
                  {item.body}
                </Text>
              </View>
            );
          }}
        />
      ) : (
        /* Send Notification Form */
        <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
          {/* Type Selection */}
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 10 }}>
            通知類型
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
            {NOTIFICATION_TYPES.map((type) => (
              <TouchableOpacity
                key={type.id}
                onPress={() => setSelectedType(type.id)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 8,
                  borderWidth: 1.5,
                  borderColor: selectedType === type.id ? type.color : colors.border,
                  backgroundColor: selectedType === type.id ? `${type.color}15` : colors.surface,
                }}
              >
                <MaterialIcons
                  name={type.icon as any}
                  size={18}
                  color={selectedType === type.id ? type.color : colors.muted}
                />
                <Text
                  style={{
                    marginLeft: 6,
                    fontSize: 13,
                    fontWeight: "600",
                    color: selectedType === type.id ? type.color : colors.muted,
                  }}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Selected type description */}
          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <MaterialIcons name="info-outline" size={16} color={colors.muted} />
            <Text style={{ fontSize: 12, color: colors.muted, marginLeft: 8 }}>
              {NOTIFICATION_TYPES.find((t) => t.id === selectedType)?.description}
            </Text>
          </View>

          {/* Title Input */}
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 8 }}>
            通知標題
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="輸入通知標題（最多 255 字）"
            placeholderTextColor={colors.muted}
            maxLength={255}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 10,
              padding: 14,
              fontSize: 15,
              color: colors.foreground,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 16,
            }}
          />

          {/* Body Input */}
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 8 }}>
            通知內容
          </Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="輸入通知內容（最多 2000 字）"
            placeholderTextColor={colors.muted}
            maxLength={2000}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            style={{
              backgroundColor: colors.surface,
              borderRadius: 10,
              padding: 14,
              fontSize: 15,
              color: colors.foreground,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 8,
              minHeight: 120,
            }}
          />
          <Text style={{ fontSize: 12, color: colors.muted, textAlign: "right", marginBottom: 20 }}>
            {body.length}/2000
          </Text>

          {/* Target info */}
          <View
            style={{
              backgroundColor: "#FEF3C7",
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <MaterialIcons name="people" size={18} color="#D97706" />
            <Text style={{ fontSize: 13, color: "#92400E", marginLeft: 8 }}>
              此通知將發送給所有使用者
            </Text>
          </View>

          {/* Preview */}
          {(title.trim() || body.trim()) && (
            <View style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 10 }}>
                預覽
              </Text>
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 10,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: NOTIFICATION_TYPES.find((t) => t.id === selectedType)?.color,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <MaterialIcons
                      name={NOTIFICATION_TYPES.find((t) => t.id === selectedType)?.icon as any}
                      size={16}
                      color="white"
                    />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.muted, marginLeft: 8 }}>
                    {NOTIFICATION_TYPES.find((t) => t.id === selectedType)?.label}
                  </Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 4 }}>
                  {title.trim() || "（標題）"}
                </Text>
                <Text style={{ fontSize: 13, color: colors.muted, lineHeight: 18 }}>
                  {body.trim() || "（內容）"}
                </Text>
              </View>
            </View>
          )}

          {/* Send Button */}
          <TouchableOpacity
            onPress={handleSend}
            disabled={sending || !title.trim() || !body.trim()}
            style={{
              backgroundColor: sending || !title.trim() || !body.trim() ? colors.muted : "#EF4444",
              borderRadius: 12,
              paddingVertical: 16,
              alignItems: "center",
              flexDirection: "row",
              justifyContent: "center",
              marginBottom: 40,
            }}
          >
            {sending ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <MaterialIcons name="send" size={20} color="white" />
                <Text style={{ color: "white", fontWeight: "bold", fontSize: 16, marginLeft: 8 }}>
                  發送通知
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}
