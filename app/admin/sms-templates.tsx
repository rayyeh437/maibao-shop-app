import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

type TemplateType = "otp" | "order_pending" | "order_shipped" | "order_delivered" | "order_cancelled" | "promo";

interface Template {
  id: number;
  type: string;
  name: string;
  content: string;
  description?: string | null;
  variables?: string[] | null;
  isDefault: number | null;
  isActive: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export default function SmsTemplatesScreen() {
  const colors = useColors();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);

  const { data: templatesData } = trpc.smsTemplates.list.useQuery();
  const updateMutation = trpc.smsTemplates.update.useMutation();
  const previewMutation = trpc.smsTemplates.preview.useMutation();

  useEffect(() => {
    if (templatesData?.templates) {
      setTemplates(templatesData.templates);
    }
    setLoading(false);
  }, [templatesData]);

  const handleSelectTemplate = (template: Template) => {
    setSelectedTemplate(template);
    setEditContent(template.content);
    setEditName(template.name);
    setEditDescription(template.description || "");
    setIsEditing(false);
    setPreview("");
  };

  const handlePreview = async () => {
    if (!selectedTemplate) return;

    // 模擬變數替換
    const mockVariables: Record<string, string> = {};
    if (selectedTemplate.variables) {
      selectedTemplate.variables.forEach((v) => {
        const key = v.replace(/[{}]/g, "");
        if (key === "otp") mockVariables[key] = "123456";
        if (key === "orderNumber") mockVariables[key] = "ORD-20240626-001";
        if (key === "customerName") mockVariables[key] = "王小明";
      });
    }

    try {
      const result = await previewMutation.mutateAsync({
        content: editContent,
        variables: mockVariables,
      });

      if (result.success) {
        setPreview(result.preview);
      }
    } catch (error) {
      Alert.alert("錯誤", "無法預覽簡訊內容");
    }
  };

  const handleSave = async () => {
    if (!selectedTemplate) return;

    try {
      const result = await updateMutation.mutateAsync({
        id: selectedTemplate.id,
        name: editName,
        content: editContent,
        description: editDescription,
        reason: "透過管理後台編輯",
      });

      if (result.success) {
        Alert.alert("成功", "範本已更新");
        setIsEditing(false);
        // 重新取得範本列表
        const updated = templates.map((t) =>
          t.id === selectedTemplate.id
            ? { ...t, name: editName, content: editContent, description: editDescription }
            : t
        );
        setTemplates(updated);
        setSelectedTemplate({ ...selectedTemplate, name: editName, content: editContent, description: editDescription });
      } else {
        Alert.alert("錯誤", result.error || "無法更新範本");
      }
    } catch (error) {
      Alert.alert("錯誤", "更新範本失敗");
    }
  };

  if (loading) {
    return (
      <ScreenContainer className="p-4">
        <Text className="text-center text-muted">載入中...</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="p-4">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View className="gap-4">
          {/* 標題 */}
          <View className="mb-4">
            <Text className="text-2xl font-bold text-foreground">簡訊範本管理</Text>
            <Text className="text-sm text-muted mt-1">編輯 OTP 和訂單通知的簡訊內容</Text>
          </View>

          {/* 範本列表 */}
          <View className="gap-2">
            <Text className="text-lg font-semibold text-foreground">可用範本</Text>
            {templates.map((template) => (
              <TouchableOpacity
                key={template.id}
                onPress={() => handleSelectTemplate(template)}
                className={cn(
                  "p-3 rounded-lg border",
                  selectedTemplate?.id === template.id
                    ? "bg-primary border-primary"
                    : "bg-surface border-border"
                )}
              >
                <Text
                  className={cn(
                    "font-semibold",
                    selectedTemplate?.id === template.id ? "text-background" : "text-foreground"
                  )}
                >
                  {template.name}
                </Text>
                <Text
                  className={cn(
                    "text-xs mt-1",
                    selectedTemplate?.id === template.id ? "text-background opacity-80" : "text-muted"
                  )}
                >
                  {template.type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 編輯區域 */}
          {selectedTemplate && (
            <View className="gap-4 mt-4 p-4 bg-surface rounded-lg border border-border">
              <Text className="text-lg font-semibold text-foreground">編輯範本</Text>

              {/* 名稱 */}
              <View className="gap-2">
                <Text className="text-sm font-medium text-foreground">範本名稱</Text>
                <TextInput
                  className={cn(
                    "p-3 rounded-lg border",
                    isEditing ? "bg-background border-primary" : "bg-background border-border opacity-50"
                  )}
                  value={editName}
                  onChangeText={setEditName}
                  editable={isEditing}
                  placeholderTextColor={colors.muted}
                />
              </View>

              {/* 描述 */}
              <View className="gap-2">
                <Text className="text-sm font-medium text-foreground">描述</Text>
                <TextInput
                  className={cn(
                    "p-3 rounded-lg border",
                    isEditing ? "bg-background border-primary" : "bg-background border-border opacity-50"
                  )}
                  value={editDescription}
                  onChangeText={setEditDescription}
                  editable={isEditing}
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={2}
                />
              </View>

              {/* 內容 */}
              <View className="gap-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-sm font-medium text-foreground">簡訊內容</Text>
                  <Text className="text-xs text-muted">{editContent.length}/160</Text>
                </View>
                <TextInput
                  className={cn(
                    "p-3 rounded-lg border min-h-24",
                    isEditing ? "bg-background border-primary" : "bg-background border-border opacity-50"
                  )}
                  value={editContent}
                  onChangeText={setEditContent}
                  editable={isEditing}
                  placeholderTextColor={colors.muted}
                  multiline
                  numberOfLines={4}
                  maxLength={160}
                />
              </View>

              {/* 支援的變數 */}
              {selectedTemplate.variables && selectedTemplate.variables.length > 0 && (
                <View className="gap-2 p-3 bg-background rounded border border-border">
                  <Text className="text-xs font-semibold text-foreground">支援的變數：</Text>
                  <Text className="text-xs text-muted">{selectedTemplate.variables.join(", ")}</Text>
                </View>
              )}

              {/* 預覽 */}
              {preview && (
                <View className="gap-2 p-3 bg-background rounded border border-success">
                  <Text className="text-xs font-semibold text-foreground">預覽：</Text>
                  <Text className="text-sm text-foreground">{preview}</Text>
                </View>
              )}

              {/* 按鈕 */}
              <View className="flex-row gap-2 mt-2">
                {!isEditing ? (
                  <>
                    <TouchableOpacity
                      onPress={() => setIsEditing(true)}
                      className="flex-1 bg-primary p-3 rounded-lg"
                    >
                      <Text className="text-center text-background font-semibold">編輯</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handlePreview}
                      className="flex-1 bg-border p-3 rounded-lg"
                    >
                      <Text className="text-center text-foreground font-semibold">預覽</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={handleSave}
                      className="flex-1 bg-success p-3 rounded-lg"
                      disabled={updateMutation.isPending}
                    >
                      <Text className="text-center text-background font-semibold">
                        {updateMutation.isPending ? "保存中..." : "保存"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setIsEditing(false);
                        setEditContent(selectedTemplate.content);
                        setEditName(selectedTemplate.name);
                        setEditDescription(selectedTemplate.description || "");
                      }}
                      className="flex-1 bg-border p-3 rounded-lg"
                    >
                      <Text className="text-center text-foreground font-semibold">取消</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
