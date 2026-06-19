import { getDb } from "@/server/db";
import { categories } from "@/drizzle/schema";

const DEFAULT_CATEGORIES = [
  { name: "全部商品", slug: "all", order: 1 },
  { name: "新品上市", slug: "new", order: 2 },
  { name: "熱銷排行", slug: "hot", order: 3 },
  { name: "限時優惠", slug: "sale", order: 4 },
  { name: "精選推薦", slug: "featured", order: 5 },
  { name: "預購商品", slug: "preorder", order: 6 },
  { name: "周邊商品", slug: "accessories", order: 7 },
  { name: "收藏品", slug: "collectibles", order: 8 },
  { name: "服飾", slug: "apparel", order: 9 },
];

async function seedCategories() {
  try {
    console.log("開始植入預設分類...");

    const db = await getDb();
    if (!db) {
      console.error("資料庫連接失敗");
      process.exit(1);
    }

    // 檢查是否已有分類
    const existingCategories = await db.select().from(categories);
    if (existingCategories.length > 0) {
      console.log(`資料庫已有 ${existingCategories.length} 個分類，跳過植入`);
      return;
    }

    // 植入預設分類
    for (const cat of DEFAULT_CATEGORIES) {
      await db.insert(categories).values({
        name: cat.name,
        slug: cat.slug,
        order: cat.order,
        isActive: 1,
      });
    }

    console.log(`成功植入 ${DEFAULT_CATEGORIES.length} 個分類`);
  } catch (error) {
    console.error("植入分類失敗:", error);
    process.exit(1);
  }
}

seedCategories();
