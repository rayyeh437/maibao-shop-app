import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import { getDb } from "@/server/db";
import { products, categories } from "@/drizzle/schema";
import { eq, and, gte, lte, like, desc } from "drizzle-orm";

export const productsRouter = router({
  // 獲取所有分類
  categories: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const allCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.isActive, 1))
      .orderBy(categories.order);

    return allCategories;
  }),

  // 搜尋和篩選商品
  search: publicProcedure
    .input(
      z.object({
        query: z.string().optional(),
        categoryId: z.number().optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        page: z.number().int().positive().default(1),
        pageSize: z.number().int().positive().max(100).default(20),
        sortBy: z.enum(["newest", "price-low", "price-high", "featured"]).default("newest"),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const offset = (input.page - 1) * input.pageSize;
      const whereConditions = [eq(products.status, "published")];

      // 搜尋條件
      if (input.query && input.query.trim()) {
        whereConditions.push(like(products.name, `%${input.query}%`));
      }

      // 分類篩選
      if (input.categoryId) {
        whereConditions.push(eq(products.categoryId, input.categoryId));
      }

      // 價格篩選（以分為單位）
      if (input.minPrice !== undefined) {
        whereConditions.push(gte(products.price, input.minPrice * 100));
      }
      if (input.maxPrice !== undefined) {
        whereConditions.push(lte(products.price, input.maxPrice * 100));
      }

      // 排序
      let orderBy;
      switch (input.sortBy) {
        case "price-low":
          orderBy = products.price;
          break;
        case "price-high":
          orderBy = desc(products.price);
          break;
        case "featured":
          orderBy = desc(products.isFeatured);
          break;
        case "newest":
        default:
          orderBy = desc(products.createdAt);
      }

      // 獲取商品列表
      const productList = await db
        .select()
        .from(products)
        .where(and(...whereConditions))
        .orderBy(orderBy)
        .limit(input.pageSize)
        .offset(offset);

      // 獲取總數
      const countResult = await db
        .select({ count: products.id })
        .from(products)
        .where(and(...whereConditions));

      const total = countResult.length;

      return {
        products: productList.map((p) => ({
          ...p,
          price: p.price / 100, // 轉換為元
          originalPrice: p.originalPrice ? p.originalPrice / 100 : null,
        })),
        pagination: {
          page: input.page,
          pageSize: input.pageSize,
          total,
          totalPages: Math.ceil(total / input.pageSize),
        },
      };
    }),

  // 獲取單個商品詳情
  get: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const result = await db
        .select()
        .from(products)
        .where(
          and(
            eq(products.id, input.id),
            eq(products.status, "published")
          )
        )
        .limit(1);

      if (result.length === 0) {
        throw new Error("商品不存在");
      }

      const product = result[0];
      return {
        ...product,
        price: product.price / 100,
        originalPrice: product.originalPrice ? product.originalPrice / 100 : null,
      };
    }),

  // 獲取推薦商品
  featured: publicProcedure
    .input(z.object({ limit: z.number().int().positive().max(50).default(10) }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const featuredProducts = await db
        .select()
        .from(products)
        .where(
          and(
            eq(products.status, "published"),
            eq(products.isFeatured, 1)
          )
        )
        .orderBy(desc(products.createdAt))
        .limit(input.limit);

      return featuredProducts.map((p) => ({
        ...p,
        price: p.price / 100,
        originalPrice: p.originalPrice ? p.originalPrice / 100 : null,
      }));
    }),
});
