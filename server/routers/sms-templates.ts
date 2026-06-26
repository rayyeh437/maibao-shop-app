import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getAllSmsTemplates,
  getSmsTemplateById,
  getSmsTemplateByType,
  updateSmsTemplate,
  getSmsTemplateHistory,
  restoreSmsTemplateVersion,
  validateSmsContent,
  replaceSmsVariables,
} from "../services/sms-template";

export const smsTemplatesRouter = router({
  /**
   * 取得所有簡訊範本（管理員專用）
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    // 檢查是否為管理員
    if (ctx.user?.role !== "admin") {
      return {
        success: false,
        templates: [],
        error: "無權限存取",
      };
    }

    return await getAllSmsTemplates();
  }),

  /**
   * 根據 ID 取得簡訊範本
   */
  getById: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          template: null,
          error: "無權限存取",
        };
      }

      return await getSmsTemplateById(input.id);
    }),

  /**
   * 根據類型取得簡訊範本
   */
  getByType: protectedProcedure
    .input(
      z.object({
        type: z.enum([
          "otp",
          "order_pending",
          "order_shipped",
          "order_delivered",
          "order_cancelled",
          "promo",
        ]),
      })
    )
    .query(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          template: null,
          error: "無權限存取",
        };
      }

      return await getSmsTemplateByType(input.type);
    }),

  /**
   * 更新簡訊範本
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().min(1).max(100).optional(),
        content: z.string().min(1).max(160).optional(),
        description: z.string().optional(),
        variables: z.array(z.string()).optional(),
        isActive: z.number().int().min(0).max(1).optional(),
        reason: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // 檢查是否為管理員
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          error: "無權限存取",
        };
      }

      const { id, reason, ...updateData } = input;

      // 驗證內容中的變數
      if (updateData.content && updateData.variables) {
        const validation = validateSmsContent(updateData.content, updateData.variables);
        if (!validation.valid) {
          return {
            success: false,
            error: `內容包含無效的變數：${validation.missingVariables.join(", ")}`,
          };
        }
      }

      return await updateSmsTemplate(id, updateData, ctx.user!.id, reason);
    }),

  /**
   * 取得範本版本歷史
   */
  getHistory: protectedProcedure
    .input(z.object({ templateId: z.number().int().positive() }))
    .query(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          history: [],
          error: "無權限存取",
        };
      }

      return await getSmsTemplateHistory(input.templateId);
    }),

  /**
   * 恢復到舊版本
   */
  restoreVersion: protectedProcedure
    .input(
      z.object({
        templateId: z.number().int().positive(),
        version: z.number().int().positive(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          error: "無權限存取",
        };
      }

      return await restoreSmsTemplateVersion(
        input.templateId,
        input.version,
        ctx.user!.id
      );
    }),

  /**
   * 預覽簡訊內容（替換變數）
   */
  preview: protectedProcedure
    .input(
      z.object({
        content: z.string(),
        variables: z.record(z.string(), z.string()),
      })
    )
    .query(async ({ input, ctx }) => {
      if (ctx.user?.role !== "admin") {
        return {
          success: false,
          preview: "",
          error: "無權限存取",
        };
      }

      const preview = replaceSmsVariables(input.content, input.variables);
      return {
        success: true,
        preview,
      };
    }),
});
