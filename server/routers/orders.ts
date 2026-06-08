import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import { getDb } from "@/server/db";
import { orders, orderItems, products } from "@/drizzle/schema";
import { eq, and, desc } from "drizzle-orm";

export const ordersRouter = router({
  // 獲取用戶的訂單列表（支援分頁）
  list: publicProcedure
    .input(
      z.object({
        page: z.number().int().positive().default(1),
        pageSize: z.number().int().positive().max(100).default(10),
        status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const offset = (input.page - 1) * input.pageSize;
      const whereConditions = [eq(orders.userId, ctx.user.id)];

      if (input.status) {
        whereConditions.push(eq(orders.status, input.status));
      }

      // 獲取訂單列表
      const userOrders = await db
        .select()
        .from(orders)
        .where(and(...whereConditions))
        .orderBy(desc(orders.createdAt))
        .limit(input.pageSize)
        .offset(offset);

      // 獲取總數
      const countResult = await db
        .select({ count: orders.id })
        .from(orders)
        .where(and(...whereConditions));

      const total = countResult.length;

      // 為每個訂單獲取商品詳情
      const ordersWithItems = await Promise.all(
        userOrders.map(async (order) => {
          const items = await db
            .select({
              id: orderItems.id,
              productId: orderItems.productId,
              quantity: orderItems.quantity,
              price: orderItems.price,
              productName: products.name,
              productImage: products.image,
            })
            .from(orderItems)
            .leftJoin(products, eq(orderItems.productId, products.id))
            .where(eq(orderItems.orderId, order.id));

          return {
            ...order,
            items,
          };
        })
      );

      return {
        orders: ordersWithItems,
        pagination: {
          page: input.page,
          pageSize: input.pageSize,
          total,
          totalPages: Math.ceil(total / input.pageSize),
        },
      };
    }),

  // 獲取單個訂單詳情
  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const result = await db
        .select()
        .from(orders)
        .where(
          and(
            eq(orders.id, input.id),
            eq(orders.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (result.length === 0) {
        throw new Error("訂單不存在");
      }

      const order = result[0];

      // 獲取訂單商品
      const items = await db
        .select({
          id: orderItems.id,
          productId: orderItems.productId,
          quantity: orderItems.quantity,
          price: orderItems.price,
          productName: products.name,
          productImage: products.image,
        })
        .from(orderItems)
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, order.id));

      return {
        ...order,
        items,
      };
    }),

  // 獲取訂單統計
  stats: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("未授權");
    }

    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const userId = ctx.user.id;
    const statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
    const stats = await Promise.all(
      statuses.map(async (status) => {
        const result = await db
          .select({ count: orders.id })
          .from(orders)
          .where(
            and(
              eq(orders.userId, userId),
              eq(orders.status, status)
            )
          );
        return {
          status,
          count: result.length,
        };
      })
    );

    return stats;
  }),
});
