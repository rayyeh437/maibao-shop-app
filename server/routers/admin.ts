import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import {
  categories,
  products,
  orders,
  carousels,
  announcements,
  users,
  coupons,
  type InsertCategory,
  type InsertProduct,
  type InsertCarousel,
  type InsertAnnouncement,
  rewardConfigs,
} from "../../drizzle/schema";
import { eq, desc, like, or, sql } from "drizzle-orm";

// 驗證用戶是否為管理員
const adminProcedure = publicProcedure.use(async (opts: any) => {
  const user = opts.ctx.user;
  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Admin access required");
  }
  return opts.next();
});

// 助手函數，獲取數據庫實例
const getDatabase = async () => {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  return db;
};

// 分類管理
const categoryRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDatabase();
    return await db.select().from(categories).orderBy(categories.order);
  }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().optional(),
        icon: z.string().optional(),
        order: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.insert(categories).values({
        ...input,
        order: input.order ?? 0,
      } as InsertCategory);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        slug: z.string().optional(),
        description: z.string().optional(),
        icon: z.string().optional(),
        order: z.number().optional(),
        isActive: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      const { id, ...data } = input;
      return await db.update(categories).set(data).where(eq(categories.id, id));
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.delete(categories).where(eq(categories.id, input.id));
    }),
});

// 商品管理
const productRouter = router({
  list: publicProcedure
    .input(
      z.object({
        categoryId: z.number().optional(),
        limit: z.number().optional().default(20),
        offset: z.number().optional().default(0),
      })
    )
    .query(async ({ input }: any) => {
      const db = await getDatabase();
      return await db
        .select()
        .from(products)
        .orderBy(desc(products.createdAt))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }: any) => {
      const db = await getDatabase();
      const result = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);
      return result[0];
    }),

  create: adminProcedure
    .input(
      z.object({
        categoryId: z.number(),
        name: z.string().min(1),
        description: z.string().optional(),
        price: z.number(),
        originalPrice: z.number().optional(),
        image: z.string().optional(),
        images: z.string().optional(),
        stock: z.number().optional(),
        sku: z.string().optional(),
        isFeatured: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.insert(products).values({
        ...input,
        stock: input.stock ?? 0,
        status: "published",
        isFeatured: input.isFeatured ?? 0,
      } as InsertProduct);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        categoryId: z.number().optional(),
        name: z.string().optional(),
        description: z.string().optional(),
        price: z.number().optional(),
        originalPrice: z.number().optional(),
        image: z.string().optional(),
        images: z.string().optional(),
        stock: z.number().optional(),
        sku: z.string().optional(),
        isFeatured: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      const { id, ...data } = input;
      return await db.update(products).set(data).where(eq(products.id, id));
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.delete(products).where(eq(products.id, input.id));
    }),
});

// 訂單管理
const orderRouter = router({
  list: adminProcedure
    .input(
      z.object({
        limit: z.number().optional().default(20),
        offset: z.number().optional().default(0),
      })
    )
    .query(async ({ input }: any) => {
      const db = await getDatabase();
      return await db
        .select()
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(input.limit)
        .offset(input.offset);
    }),

  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }: any) => {
      const db = await getDatabase();
      const result = await db
        .select()
        .from(orders)
        .where(eq(orders.id, input.id))
        .limit(1);
      return result[0];
    }),

  updateStatus: adminProcedure
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db
        .update(orders)
        .set({ status: input.status })
        .where(eq(orders.id, input.id));
    }),
});

// 輪播圖管理
const carouselRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDatabase();
    return await db.select().from(carousels).orderBy(carousels.order);
  }),

  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        image: z.string().min(1),
        link: z.string().optional(),
        order: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.insert(carousels).values({
        ...input,
        order: input.order ?? 0,
      } as InsertCarousel);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        image: z.string().optional(),
        link: z.string().optional(),
        order: z.number().optional(),
        isActive: z.number().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      const { id, ...data } = input;
      return await db.update(carousels).set(data).where(eq(carousels.id, id));
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.delete(carousels).where(eq(carousels.id, input.id));
    }),
});

// 公告管理
const announcementRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDatabase();
    return await db
      .select()
      .from(announcements)
      .orderBy(desc(announcements.createdAt));
  }),

  create: adminProcedure
    .input(
      z.object({
        title: z.string().min(1),
        content: z.string().min(1),
        type: z.enum(["announcement", "promotion", "notice"]).optional(),
        image: z.string().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.insert(announcements).values({
        ...input,
        type: input.type ?? "announcement",
      } as InsertAnnouncement);
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().optional(),
        content: z.string().optional(),
        type: z.enum(["announcement", "promotion", "notice"]).optional(),
        image: z.string().optional(),
        isActive: z.number().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      const { id, ...data } = input;
      return await db.update(announcements).set(data).where(eq(announcements.id, id));
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }: any) => {
      const db = await getDatabase();
      return await db.delete(announcements).where(eq(announcements.id, input.id));
    }),
});

// 用戶搜尋（供推播通知選擇指定使用者）
const usersRouter = router({
  search: adminProcedure
    .input(
      z.object({
        query: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
      })
    )
    .query(async ({ input }: any) => {
      const db = await getDatabase();
      const q = input.query?.trim();
      let results;
      if (q) {
        results = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            nickname: users.nickname,
            memberCode: users.memberCode,
          })
          .from(users)
          .where(
            or(
              like(users.name, `%${q}%`),
              like(users.email, `%${q}%`),
              like(users.nickname, `%${q}%`),
              like(users.memberCode, `%${q}%`)
            )
          )
          .limit(input.limit);
      } else {
        results = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            nickname: users.nickname,
            memberCode: users.memberCode,
          })
          .from(users)
          .orderBy(desc(users.id))
          .limit(input.limit);
      }
      return results;
    }),
});

// 獎勵配置管理
const rewardConfigRouter = router({
  list: adminProcedure.query(async () => {
    const db = await getDatabase();
    return await db.select().from(rewardConfigs).orderBy(desc(rewardConfigs.createdAt));
  }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        rewardType: z.enum(["points", "coupon"]),
        rewardValue: z.number().int().positive(),
        description: z.string().optional(),
        couponCode: z.string().optional(),
        couponType: z.enum(["app", "myship"]).optional(),
        isActive: z.boolean().default(true),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDatabase();
      const result = await db.insert(rewardConfigs).values({
        name: input.name,
        rewardType: input.rewardType,
        rewardValue: input.rewardValue,
        description: input.description,
        couponCode: input.couponCode,
        couponType: input.couponType,
        isActive: input.isActive ? 1 : 0,
      });
      return result;
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        name: z.string().min(1).optional(),
        rewardType: z.enum(["points", "coupon"]).optional(),
        rewardValue: z.number().int().positive().optional(),
        description: z.string().optional(),
        couponCode: z.string().optional(),
        couponType: z.enum(["app", "myship"]).optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDatabase();
      const { id, ...updates } = input;
      const updateData: any = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.rewardType !== undefined) updateData.rewardType = updates.rewardType;
      if (updates.rewardValue !== undefined) updateData.rewardValue = updates.rewardValue;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.couponCode !== undefined) updateData.couponCode = updates.couponCode;
      if (updates.couponType !== undefined) updateData.couponType = updates.couponType;
      if (updates.isActive !== undefined) updateData.isActive = updates.isActive ? 1 : 0;

      return await db.update(rewardConfigs).set(updateData).where(eq(rewardConfigs.id, id));
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = await getDatabase();
      return await db.delete(rewardConfigs).where(eq(rewardConfigs.id, input.id));
    }),
});

// 優惠券管理
const couponRouter = router({
  list: adminProcedure.query(async ({ ctx }) => {
    const db = await getDatabase();
    const userId = ctx.user?.id;
    if (!userId) throw new Error("User not found");
    return await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  }),

  create: adminProcedure
    .input(
      z.object({
        code: z.string().min(1),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]),
        discount: z.number().positive(),
        couponType: z.enum(["app", "myship"]),
        expiryDate: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDatabase();
      const userId = ctx.user?.id;
      if (!userId) throw new Error("User not found");
      
      const result = await db.insert(coupons).values({
        userId: userId,
        code: input.code,
        description: input.description || null,
        discount: input.discount,
        discountType: input.discountType,
        couponType: input.couponType,
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
        source: "admin",
      });
      return result;
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const db = await getDatabase();
      return await db.delete(coupons).where(eq(coupons.id, input.id));
    }),
});

export const adminRouter = router({
  categories: categoryRouter,
  products: productRouter,
  orders: orderRouter,
  carousels: carouselRouter,
  announcements: announcementRouter,
  users: usersRouter,
  rewardConfigs: rewardConfigRouter,
  coupons: couponRouter,
});
