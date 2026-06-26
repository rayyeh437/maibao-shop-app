/**
 * 簡訊日誌 API 路由
 * 用於查詢和管理簡訊發送記錄
 */

import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import {
  getSmsLogs,
  getSmsStats,
  getUserSmsLogs,
  getOrderSmsLogs,
} from "@/server/services/sms-log";

export const smsLogsRouter = router({
  /**
   * 取得簡訊日誌列表（管理員）
   */
  getLogs: publicProcedure
    .input(
      z.object({
        phoneNumber: z.string().optional(),
        type: z.enum(["otp", "order", "promo", "notification"]).optional(),
        status: z.enum(["pending", "sent", "failed", "delivered"]).optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const { logs, total } = await getSmsLogs({
        phoneNumber: input.phoneNumber,
        type: input.type,
        status: input.status,
        startDate: input.startDate,
        endDate: input.endDate,
        limit: input.limit,
        offset: input.offset,
      });

      return {
        logs: logs.map((log) => ({
          id: log.id,
          phoneNumber: log.phoneNumber,
          content: log.content,
          type: log.type,
          status: log.status,
          failureReason: log.failureReason,
          sentAt: log.sentAt,
          deliveredAt: log.deliveredAt,
          createdAt: log.createdAt,
        })),
        total,
        page: Math.floor(input.offset / input.limit) + 1,
        pageSize: input.limit,
      };
    }),

  /**
   * 取得簡訊統計資訊
   */
  getStats: publicProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input }) => {
      const stats = await getSmsStats({
        startDate: input.startDate,
        endDate: input.endDate,
      });

      return {
        total: stats.total,
        sent: stats.sent,
        failed: stats.failed,
        delivered: stats.delivered,
        pending: stats.pending,
        successRate: stats.successRate,
        byType: stats.byType,
      };
    }),

  /**
   * 取得特定用戶的簡訊日誌
   */
  getUserLogs: publicProcedure
    .input(z.object({ userId: z.number().int() }))
    .query(async ({ input }) => {
      const logs = await getUserSmsLogs(input.userId);

      return {
        logs: logs.map((log) => ({
          id: log.id,
          phoneNumber: log.phoneNumber,
          content: log.content,
          type: log.type,
          status: log.status,
          createdAt: log.createdAt,
        })),
        total: logs.length,
      };
    }),

  /**
   * 取得特定訂單的簡訊日誌
   */
  getOrderLogs: publicProcedure
    .input(z.object({ orderId: z.number().int() }))
    .query(async ({ input }) => {
      const logs = await getOrderSmsLogs(input.orderId);

      return {
        logs: logs.map((log) => ({
          id: log.id,
          phoneNumber: log.phoneNumber,
          content: log.content,
          type: log.type,
          status: log.status,
          createdAt: log.createdAt,
        })),
        total: logs.length,
      };
    }),
});
