import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { notifications, notificationReads, pushTokens } from "../../drizzle/schema";
import { eq, and, desc, inArray, isNull, or } from "drizzle-orm";

export const notificationsRouter = router({
  /**
   * Get notifications for the current user.
   * Returns all broadcast notifications + notifications targeted at this user.
   * Includes read status.
   */
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
        types: z.array(z.enum(["orders", "promotions", "messages", "reminders"])).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { notifications: [], total: 0 };

      const limit = input?.limit ?? 50;
      const offset = input?.offset ?? 0;
      const userId = ctx.user.id;

      // Get notifications that are either broadcast (targetUserId is null) or targeted at this user
      // Only show notifications that have been sent (isSent = 1)
      let query = db
        .select()
        .from(notifications)
        .where(
          and(
            eq(notifications.isSent, 1),
            or(
              isNull(notifications.targetUserId),
              eq(notifications.targetUserId, userId)
            )
          )
        )
        .orderBy(desc(notifications.createdAt))
        .limit(limit)
        .offset(offset);

      const allNotifs = await query;

      // Filter by types if specified
      let filtered = allNotifs;
      if (input?.types && input.types.length > 0) {
        filtered = allNotifs.filter((n) => input.types!.includes(n.type as any));
      }

      // Get read status for these notifications
      const notifIds = filtered.map((n) => n.id);
      let reads: { notificationId: number }[] = [];
      if (notifIds.length > 0) {
        reads = await db
          .select({ notificationId: notificationReads.notificationId })
          .from(notificationReads)
          .where(
            and(
              eq(notificationReads.userId, userId),
              inArray(notificationReads.notificationId, notifIds)
            )
          );
      }

      const readSet = new Set(reads.map((r) => r.notificationId));

      const result = filtered.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data ? JSON.parse(n.data) : null,
        timestamp: new Date(n.createdAt).getTime(),
        read: readSet.has(n.id),
      }));

      return { notifications: result, total: result.length };
    }),

  /**
   * Mark a notification as read
   */
  markAsRead: protectedProcedure
    .input(z.object({ notificationId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { success: false };

      // Check if already read
      const existing = await db
        .select()
        .from(notificationReads)
        .where(
          and(
            eq(notificationReads.notificationId, input.notificationId),
            eq(notificationReads.userId, ctx.user.id)
          )
        );

      if (existing.length === 0) {
        await db.insert(notificationReads).values({
          notificationId: input.notificationId,
          userId: ctx.user.id,
        });
      }

      return { success: true };
    }),

  /**
   * Mark all notifications as read
   */
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await getDb();
    if (!db) return { success: false };

    const userId = ctx.user.id;

    // Get all unread notification IDs for this user (only sent ones)
    const allNotifs = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.isSent, 1),
          or(
            isNull(notifications.targetUserId),
            eq(notifications.targetUserId, userId)
          )
        )
      );

    const allIds = allNotifs.map((n) => n.id);
    if (allIds.length === 0) return { success: true };

    // Get already read ones
    const alreadyRead = await db
      .select({ notificationId: notificationReads.notificationId })
      .from(notificationReads)
      .where(eq(notificationReads.userId, userId));

    const readSet = new Set(alreadyRead.map((r) => r.notificationId));
    const unreadIds = allIds.filter((id) => !readSet.has(id));

    if (unreadIds.length > 0) {
      await db.insert(notificationReads).values(
        unreadIds.map((notificationId) => ({
          notificationId,
          userId,
        }))
      );
    }

    return { success: true };
  }),

  /**
   * Get unread count
   */
  unreadCount: protectedProcedure
    .input(
      z.object({
        types: z.array(z.enum(["orders", "promotions", "messages", "reminders"])).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { count: 0 };

      const userId = ctx.user.id;

      const allNotifs = await db
        .select({ id: notifications.id, type: notifications.type })
        .from(notifications)
        .where(
          and(
            eq(notifications.isSent, 1),
            or(
              isNull(notifications.targetUserId),
              eq(notifications.targetUserId, userId)
            )
          )
        );

      let filtered = allNotifs;
      if (input?.types && input.types.length > 0) {
        filtered = allNotifs.filter((n) => input.types!.includes(n.type as any));
      }

      const notifIds = filtered.map((n) => n.id);
      if (notifIds.length === 0) return { count: 0 };

      const reads = await db
        .select({ notificationId: notificationReads.notificationId })
        .from(notificationReads)
        .where(
          and(
            eq(notificationReads.userId, userId),
            inArray(notificationReads.notificationId, notifIds)
          )
        );

      const readSet = new Set(reads.map((r) => r.notificationId));
      const unreadCount = notifIds.filter((id) => !readSet.has(id)).length;

      return { count: unreadCount };
    }),

  /**
   * Admin: Send a notification to all users or a specific user
   */
  send: protectedProcedure
    .input(
      z.object({
        type: z.enum(["orders", "promotions", "messages", "reminders"]),
        title: z.string().min(1).max(255),
        body: z.string().min(1).max(2000),
        data: z.record(z.string(), z.string()).optional(),
        targetUserId: z.number().optional(), // null = broadcast to all
        scheduledAt: z.number().optional(), // timestamp for scheduled sending
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // Only admin can send notifications
      if (ctx.user.role !== "admin") {
        throw new Error("Only admin can send notifications");
      }

      const isScheduled = input.scheduledAt && input.scheduledAt > Date.now();

      const result = await db.insert(notifications).values({
        type: input.type,
        title: input.title,
        body: input.body,
        data: input.data ? JSON.stringify(input.data) : null,
        targetUserId: input.targetUserId ?? null,
        scheduledAt: isScheduled ? new Date(input.scheduledAt!) : null,
        isSent: isScheduled ? 0 : 1,
      });

      // For immediate sends, also push via Expo Push API
      if (!isScheduled) {
        try {
          const allTokens = await db.select().from(pushTokens);
          const targetTokens = input.targetUserId
            ? allTokens.filter((t) => t.userId === input.targetUserId)
            : allTokens;

          if (targetTokens.length > 0) {
            const messages = targetTokens.map((t) => ({
              to: t.token,
              title: input.title,
              body: input.body,
              data: input.data ?? { type: input.type },
              sound: "default",
            }));

            await fetch("https://exp.host/--/api/v2/push/send", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
              },
              body: JSON.stringify(messages),
            });
          }
        } catch (pushErr) {
          console.error("[Notifications] Push send error:", pushErr);
          // Don't fail the mutation if push fails - notification is still in DB
        }
      }

      return { success: true, id: Number(result[0].insertId), scheduled: !!isScheduled };
    }),

  /**
   * Register push token for the current user
   */
  registerPushToken: protectedProcedure
    .input(
      z.object({
        token: z.string().min(1),
        platform: z.enum(["ios", "android", "web"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) return { success: false };

      // Upsert: delete old token for this user+platform, then insert new
      await db
        .delete(pushTokens)
        .where(
          and(
            eq(pushTokens.userId, ctx.user.id),
            eq(pushTokens.platform, input.platform)
          )
        );

      await db.insert(pushTokens).values({
        userId: ctx.user.id,
        token: input.token,
        platform: input.platform,
      });

      return { success: true };
    }),
});
