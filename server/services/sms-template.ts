/**
 * 簡訊範本服務
 * 管理簡訊範本的建立、編輯、刪除、版本控制
 */

import { getDb } from "../db";
import { smsTemplates, smsTemplateHistory } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export interface SmsTemplateData {
  type: string;
  name: string;
  content: string;
  description?: string;
  variables?: string[];
  isActive?: number;
}

/**
 * 取得所有簡訊範本
 */
export async function getAllSmsTemplates() {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const templates = await db.select().from(smsTemplates);
    return {
      success: true,
      templates: templates.map((t) => ({
        ...t,
        variables: t.variables ? JSON.parse(t.variables) : [],
      })),
    };
  } catch (error) {
    console.error("[SMS Template] Error fetching templates:", error);
    return {
      success: false,
      templates: [],
      error: "無法取得簡訊範本",
    };
  }
}

/**
 * 根據類型取得簡訊範本
 */
export async function getSmsTemplateByType(type: string) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const template = await db
      .select()
      .from(smsTemplates)
      .where(eq(smsTemplates.type, type))
      .limit(1);

    if (template.length === 0) {
      return {
        success: false,
        template: null,
        error: "範本不存在",
      };
    }

    const t = template[0];
    return {
      success: true,
      template: {
        ...t,
        variables: t.variables ? JSON.parse(t.variables) : [],
      },
    };
  } catch (error) {
    console.error("[SMS Template] Error fetching template by type:", error);
    return {
      success: false,
      template: null,
      error: "無法取得簡訊範本",
    };
  }
}

/**
 * 根據 ID 取得簡訊範本
 */
export async function getSmsTemplateById(id: number) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const template = await db
      .select()
      .from(smsTemplates)
      .where(eq(smsTemplates.id, id))
      .limit(1);

    if (template.length === 0) {
      return {
        success: false,
        template: null,
        error: "範本不存在",
      };
    }

    const t = template[0];
    return {
      success: true,
      template: {
        ...t,
        variables: t.variables ? JSON.parse(t.variables) : [],
      },
    };
  } catch (error) {
    console.error("[SMS Template] Error fetching template by ID:", error);
    return {
      success: false,
      template: null,
      error: "無法取得簡訊範本",
    };
  }
}

/**
 * 更新簡訊範本
 */
export async function updateSmsTemplate(
  id: number,
  data: Partial<SmsTemplateData>,
  modifiedBy: number,
  reason?: string
) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 取得舊範本
    const oldTemplate = await db
      .select()
      .from(smsTemplates)
      .where(eq(smsTemplates.id, id))
      .limit(1);

    if (oldTemplate.length === 0) {
      return {
        success: false,
        error: "範本不存在",
      };
    }

    const old = oldTemplate[0];

    // 準備更新資料
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.content !== undefined) updateData.content = data.content;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.variables !== undefined) updateData.variables = JSON.stringify(data.variables);
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    updateData.updatedAt = new Date();

    // 更新範本
    await db.update(smsTemplates).set(updateData).where(eq(smsTemplates.id, id));

    // 記錄版本歷史
    if (data.content !== undefined && data.content !== old.content) {
      const version = Math.floor(Date.now() / 1000);
      await db.insert(smsTemplateHistory).values({
        templateId: id,
        version,
        previousContent: old.content,
        newContent: data.content,
        modifiedBy,
        reason: reason || "更新範本內容",
      });
    }

    return {
      success: true,
      message: "範本已更新",
    };
  } catch (error) {
    console.error("[SMS Template] Error updating template:", error);
    return {
      success: false,
      error: "無法更新簡訊範本",
    };
  }
}

/**
 * 取得範本版本歷史
 */
export async function getSmsTemplateHistory(templateId: number) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const history = await db
      .select()
      .from(smsTemplateHistory)
      .where(eq(smsTemplateHistory.templateId, templateId));

    return {
      success: true,
      history,
    };
  } catch (error) {
    console.error("[SMS Template] Error fetching history:", error);
    return {
      success: false,
      history: [],
      error: "無法取得版本歷史",
    };
  }
}

/**
 * 恢復到舊版本
 */
export async function restoreSmsTemplateVersion(
  templateId: number,
  version: number,
  modifiedBy: number
) {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // 取得歷史記錄
    const historyRecord = await db
      .select()
      .from(smsTemplateHistory)
      .where(eq(smsTemplateHistory.templateId, templateId))
      .limit(1);

    if (historyRecord.length === 0) {
      return {
        success: false,
        error: "版本不存在",
      };
    }

    const history = historyRecord[0];

    // 取得目前的範本
    const template = await db
      .select()
      .from(smsTemplates)
      .where(eq(smsTemplates.id, templateId))
      .limit(1);

    if (template.length === 0) {
      return {
        success: false,
        error: "範本不存在",
      };
    }

    const current = template[0];

    // 更新範本內容為舊版本
    await db
      .update(smsTemplates)
      .set({
        content: history.previousContent,
        updatedAt: new Date(),
      })
      .where(eq(smsTemplates.id, templateId));

    // 記錄新的版本歷史
    const newVersion = Math.floor(Date.now() / 1000);
    await db.insert(smsTemplateHistory).values({
      templateId,
      version: newVersion,
      previousContent: current.content,
      newContent: history.previousContent,
      modifiedBy,
      reason: `恢復到版本 ${version}`,
    });

    return {
      success: true,
      message: "已恢復到舊版本",
    };
  } catch (error) {
    console.error("[SMS Template] Error restoring version:", error);
    return {
      success: false,
      error: "無法恢復版本",
    };
  }
}

/**
 * 替換簡訊內容中的變數
 */
export function replaceSmsVariables(
  content: string,
  variables: Record<string, string>
): string {
  let result = content;
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    result = result.replace(new RegExp(placeholder, "g"), value);
  }
  return result;
}

/**
 * 驗證簡訊內容中的變數
 */
export function validateSmsContent(
  content: string,
  allowedVariables: string[]
): { valid: boolean; missingVariables: string[] } {
  const variableRegex = /\{\{(\w+)\}\}/g;
  const usedVariables = new Set<string>();
  let match;

  while ((match = variableRegex.exec(content)) !== null) {
    usedVariables.add(`{{${match[1]}}}`);
  }

  const missingVariables = Array.from(usedVariables).filter(
    (v) => !allowedVariables.includes(v)
  );

  return {
    valid: missingVariables.length === 0,
    missingVariables,
  };
}
