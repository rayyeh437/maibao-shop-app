import { z } from "zod";
import { publicProcedure, router } from "@/server/_core/trpc";
import { getDb } from "@/server/db";
import { addresses } from "@/drizzle/schema";
import { eq, and } from "drizzle-orm";

const addressInput = z.object({
  name: z.string().min(1, "地址標籤不能為空"),
  phone: z.string().min(1, "電話號碼不能為空"),
  city: z.string().min(1, "縣市不能為空"),
  district: z.string().min(1, "鄉鎮市區不能為空"),
  zipCode: z.string().optional(),
  address: z.string().min(1, "詳細地址不能為空"),
});

export const addressesRouter = router({
  // 獲取用戶的所有地址
  list: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("未授權");
    }

    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const userAddresses = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, ctx.user.id));

    return userAddresses;
  }),

  // 獲取單個地址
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
        .from(addresses)
        .where(
          and(
            eq(addresses.id, input.id),
            eq(addresses.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (result.length === 0) {
        throw new Error("地址不存在");
      }

      return result[0];
    }),

  // 新增地址
  create: publicProcedure
    .input(addressInput)
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 如果這是用戶的第一個地址，設為預設
      const existingAddresses = await db
        .select()
        .from(addresses)
        .where(eq(addresses.userId, ctx.user.id));

      const isDefault = existingAddresses.length === 0 ? 1 : 0;

      await db.insert(addresses).values({
        userId: ctx.user.id,
        ...input,
        zipCode: input.zipCode || null,
        isDefault,
      });

      return {
        success: true,
      };
    }),

  // 更新地址
  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        ...addressInput.shape,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 驗證地址所有者
      const existing = await db
        .select()
        .from(addresses)
        .where(
          and(
            eq(addresses.id, input.id),
            eq(addresses.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (existing.length === 0) {
        throw new Error("地址不存在或無權限修改");
      }

      const { id, ...updateData } = input;

      await db
        .update(addresses)
        .set({
          name: updateData.name,
          phone: updateData.phone,
          city: updateData.city,
          district: updateData.district,
          zipCode: updateData.zipCode || null,
          address: updateData.address,
          updatedAt: new Date(),
        })
        .where(eq(addresses.id, id));

      return { success: true };
    }),

  // 刪除地址
  delete: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 驗證地址所有者
      const existing = await db
        .select()
        .from(addresses)
        .where(
          and(
            eq(addresses.id, input.id),
            eq(addresses.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (existing.length === 0) {
        throw new Error("地址不存在或無權限刪除");
      }

      await db.delete(addresses).where(eq(addresses.id, input.id));

      return { success: true };
    }),

  // 設定預設地址
  setDefault: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      if (!ctx.user) {
        throw new Error("未授權");
      }

      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 驗證地址所有者
      const existing = await db
        .select()
        .from(addresses)
        .where(
          and(
            eq(addresses.id, input.id),
            eq(addresses.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (existing.length === 0) {
        throw new Error("地址不存在或無權限修改");
      }

      // 取消其他地址的預設狀態
      await db
        .update(addresses)
        .set({ isDefault: 0, updatedAt: new Date() })
        .where(eq(addresses.userId, ctx.user.id));

      // 設定該地址為預設
      await db
        .update(addresses)
        .set({ isDefault: 1 })
        .where(eq(addresses.id, input.id));

      return { success: true };
    }),
});
