import { useState, useEffect, useCallback } from "react";
import {
  ScrollView,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";

type NotificationType = "orders" | "promotions" | "messages" | "reminders";
type SendTarget = "all" | "specific";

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

interface SelectedUser {
  id: number;
  name: string | null;
  email: string | null;
  nickname: string | null;
  memberCode: string | null;
}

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

  // Target selection
  const [sendTarget, setSendTarget] = useState<SendTarget>("all");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<SelectedUser[]>([]);
  const [showUserSearch, setShowUserSearch] = useState(false);

  // Scheduled sending
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");

  const sendMutation = trpc.notifications.send.useMutation();
  const { data: historyData, refetch: refetchHistory } = trpc.notifications.list.useQuery(
    { limit: 20, offset: 0 },
    { enabled: showHistory }
  );

  const { data: searchResults, isLoading: searchLoading } = trpc.admin.users.search.useQuery(
    { query: userSearchQuery, limit: 20 },
    { enabled: showUserSearch && userSearchQuery.length > 0 }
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

  const handleAddUser = (user: SelectedUser) => {
    if (!selectedUsers.find((u) => u.id === user.id)) {
      setSelectedUsers([...selectedUsers, user]);
    }
    setUserSearchQuery("");
    setShowUserSearch(false);
  };

  const handleRemoveUser = (userId: number) => {
    setSelectedUsers(selectedUsers.filter((u) => u.id !== userId));
  };

  const getScheduledTimestamp = (): number | null => {
    if (!isScheduled || !scheduledDate || !scheduledTime) return null;
    const dateTime = new Date(`${scheduledDate}T${scheduledTime}:00`);
    if (isNaN(dateTime.getTime())) return null;
    return dateTime.getTime();
  };

  const handleSend = async () => {
    if (!title.trim()) {
      Alert.alert("錯誤", "請輸入通知標題");
      return;
    }
    if (!body.trim()) {
      Alert.alert("錯誤", "請輸入通知內容");
      return;
    }
    if (sendTarget === "specific" && selectedUsers.length === 0) {
      Alert.alert("錯誤", "請選擇至少一位使用者");
      return;
    }
    if (isScheduled) {
      const ts = getScheduledTimestamp();
      if (!ts || ts <= Date.now()) {
        Alert.alert("錯誤", "排程時間必須是未來的時間");
        return;
      }
    }

    const targetDesc =
      sendTarget === "all"
        ? "所有使用者"
        : `${selectedUsers.length} 位指定使用者`;
    const scheduleDesc = isScheduled
      ? `\n排程時間：${scheduledDate} ${scheduledTime}`
      : "";

    Alert.alert(
      "確認發送",
      `確定要發送「${title}」通知給${targetDesc}嗎？${scheduleDesc}`,
      [
        { text: "取消", style: "cancel" },
        {
          text: isScheduled ? "排程發送" : "立即發送",
          style: "default",
          onPress: async () => {
            setSending(true);
            try {
              if (sendTarget === "all") {
                await sendMutation.mutateAsync({
                  type: selectedType,
                  title: title.trim(),
                  body: body.trim(),
                  scheduledAt: getScheduledTimestamp() ?? undefined,
                });
              } else {
                // Send to each selected user
                for (const user of selectedUsers) {
                  await sendMutation.mutateAsync({
                    type: selectedType,
                    title: title.trim(),
                    body: body.trim(),
                    targetUserId: user.id,
                    scheduledAt: getScheduledTimestamp() ?? undefined,
                  });
                }
              }

              const successMsg = isScheduled
                ? `通知已排程，將於 ${scheduledDate} ${scheduledTime} 發送！`
                : `通知已發送給${targetDesc}！`;

              Alert.alert("成功", successMsg, [
                {
                  text: "確定",
                  onPress: () => {
                    setTitle("");
                    setBody("");
                    setSelectedUsers([]);
                    setIsScheduled(false);
                    setScheduledDate("");
                    setScheduledTime("");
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

  const getUserDisplayName = (user: SelectedUser) => {
    return user.nickname || user.name || user.email || `會員 #${user.id}`;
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
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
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

          {/* Target Selection */}
          <Text style={{ fontSize: 15, fontWeight: "600", color: colors.foreground, marginBottom: 10 }}>
            發送對象
          </Text>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
            <TouchableOpacity
              onPress={() => {
                setSendTarget("all");
                setSelectedUsers([]);
                setShowUserSearch(false);
              }}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: sendTarget === "all" ? colors.primary : colors.border,
                backgroundColor: sendTarget === "all" ? `${colors.primary}15` : colors.surface,
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
              }}
            >
              <MaterialIcons
                name="people"
                size={18}
                color={sendTarget === "all" ? colors.primary : colors.muted}
              />
              <Text
                style={{
                  marginLeft: 6,
                  fontSize: 14,
                  fontWeight: "600",
                  color: sendTarget === "all" ? colors.primary : colors.muted,
                }}
              >
                全部使用者
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSendTarget("specific")}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: sendTarget === "specific" ? colors.primary : colors.border,
                backgroundColor: sendTarget === "specific" ? `${colors.primary}15` : colors.surface,
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
              }}
            >
              <MaterialIcons
                name="person"
                size={18}
                color={sendTarget === "specific" ? colors.primary : colors.muted}
              />
              <Text
                style={{
                  marginLeft: 6,
                  fontSize: 14,
                  fontWeight: "600",
                  color: sendTarget === "specific" ? colors.primary : colors.muted,
                }}
              >
                指定使用者
              </Text>
            </TouchableOpacity>
          </View>

          {/* User Search (when specific target selected) */}
          {sendTarget === "specific" && (
            <View style={{ marginBottom: 16 }}>
              {/* Selected users chips */}
              {selectedUsers.length > 0 && (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                  {selectedUsers.map((user) => (
                    <View
                      key={user.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: `${colors.primary}20`,
                        borderRadius: 16,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                      }}
                    >
                      <Text style={{ fontSize: 13, color: colors.primary, fontWeight: "500" }}>
                        {getUserDisplayName(user)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleRemoveUser(user.id)}
                        style={{ marginLeft: 6 }}
                      >
                        <MaterialIcons name="close" size={16} color={colors.primary} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {/* Search input */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: colors.surface,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: 12,
                }}
              >
                <MaterialIcons name="search" size={20} color={colors.muted} />
                <TextInput
                  value={userSearchQuery}
                  onChangeText={(text) => {
                    setUserSearchQuery(text);
                    setShowUserSearch(true);
                  }}
                  onFocus={() => setShowUserSearch(true)}
                  placeholder="搜尋會員（姓名、Email、暱稱、會員編號）"
                  placeholderTextColor={colors.muted}
                  style={{
                    flex: 1,
                    padding: 12,
                    fontSize: 14,
                    color: colors.foreground,
                  }}
                />
              </View>

              {/* Search results dropdown */}
              {showUserSearch && userSearchQuery.length > 0 && (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginTop: 4,
                    maxHeight: 200,
                  }}
                >
                  {searchLoading ? (
                    <View style={{ padding: 16, alignItems: "center" }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  ) : searchResults && searchResults.length > 0 ? (
                    <ScrollView nestedScrollEnabled style={{ maxHeight: 200 }}>
                      {searchResults.map((user) => {
                        const isSelected = selectedUsers.some((u) => u.id === user.id);
                        return (
                          <TouchableOpacity
                            key={user.id}
                            onPress={() => handleAddUser(user as SelectedUser)}
                            disabled={isSelected}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              padding: 12,
                              borderBottomWidth: 0.5,
                              borderBottomColor: colors.border,
                              opacity: isSelected ? 0.5 : 1,
                            }}
                          >
                            <View
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 16,
                                backgroundColor: colors.primary,
                                justifyContent: "center",
                                alignItems: "center",
                                marginRight: 10,
                              }}
                            >
                              <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 13 }}>
                                {(user.nickname || user.name || "?").charAt(0).toUpperCase()}
                              </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: 14, fontWeight: "500", color: colors.foreground }}>
                                {user.nickname || user.name || "未設定"}
                              </Text>
                              <Text style={{ fontSize: 12, color: colors.muted }}>
                                {user.email || user.memberCode || `ID: ${user.id}`}
                              </Text>
                            </View>
                            {isSelected && (
                              <MaterialIcons name="check-circle" size={20} color={colors.primary} />
                            )}
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  ) : (
                    <View style={{ padding: 16, alignItems: "center" }}>
                      <Text style={{ fontSize: 13, color: colors.muted }}>找不到符合的使用者</Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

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

          {/* Scheduled Sending */}
          <View style={{ marginBottom: 20 }}>
            <TouchableOpacity
              onPress={() => setIsScheduled(!isScheduled)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                paddingHorizontal: 14,
                backgroundColor: colors.surface,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: isScheduled ? colors.primary : colors.border,
              }}
            >
              <MaterialIcons
                name={isScheduled ? "check-box" : "check-box-outline-blank"}
                size={22}
                color={isScheduled ? colors.primary : colors.muted}
              />
              <Text
                style={{
                  marginLeft: 10,
                  fontSize: 14,
                  fontWeight: "600",
                  color: isScheduled ? colors.primary : colors.foreground,
                }}
              >
                排程發送
              </Text>
              <Text style={{ marginLeft: 8, fontSize: 12, color: colors.muted }}>
                設定未來時間自動發送
              </Text>
            </TouchableOpacity>

            {isScheduled && (
              <View style={{ marginTop: 12, gap: 10 }}>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 4 }}>日期</Text>
                    <TextInput
                      value={scheduledDate}
                      onChangeText={setScheduledDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.muted}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 14,
                        color: colors.foreground,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: colors.muted, marginBottom: 4 }}>時間</Text>
                    <TextInput
                      value={scheduledTime}
                      onChangeText={setScheduledTime}
                      placeholder="HH:MM"
                      placeholderTextColor={colors.muted}
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 14,
                        color: colors.foreground,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    />
                  </View>
                </View>
                <View
                  style={{
                    backgroundColor: "#DBEAFE",
                    borderRadius: 8,
                    padding: 10,
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <MaterialIcons name="schedule" size={16} color="#1D4ED8" />
                  <Text style={{ fontSize: 12, color: "#1E40AF", marginLeft: 6 }}>
                    通知將在指定時間自動發送給目標使用者
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Target info summary */}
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
            <MaterialIcons
              name={sendTarget === "all" ? "people" : "person"}
              size={18}
              color="#D97706"
            />
            <Text style={{ fontSize: 13, color: "#92400E", marginLeft: 8 }}>
              {sendTarget === "all"
                ? "此通知將發送給所有使用者"
                : `此通知將發送給 ${selectedUsers.length} 位指定使用者`}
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
                  {isScheduled && scheduledDate && scheduledTime && (
                    <View style={{ flexDirection: "row", alignItems: "center", marginLeft: "auto" }}>
                      <MaterialIcons name="schedule" size={14} color={colors.muted} />
                      <Text style={{ fontSize: 11, color: colors.muted, marginLeft: 4 }}>
                        {scheduledDate} {scheduledTime}
                      </Text>
                    </View>
                  )}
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
              backgroundColor:
                sending || !title.trim() || !body.trim()
                  ? colors.muted
                  : isScheduled
                  ? "#3B82F6"
                  : "#EF4444",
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
                <MaterialIcons
                  name={isScheduled ? "schedule-send" : "send"}
                  size={20}
                  color="white"
                />
                <Text style={{ color: "white", fontWeight: "bold", fontSize: 16, marginLeft: 8 }}>
                  {isScheduled ? "排程發送" : "立即發送"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}
