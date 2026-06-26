import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  /** 本地帳戶密碼（加密存儲） */
  passwordHash: varchar("passwordHash", { length: 255 }),
  /** 登入方式：local、google、facebook */
  loginMethod: varchar("loginMethod", { length: 64 }).default("local").notNull(),
  /** Google OAuth ID */
  googleId: varchar("googleId", { length: 255 }).unique(),
  /** Facebook OAuth ID */
  facebookId: varchar("facebookId", { length: 255 }).unique(),
  /** 用戶頭像 URL */
  avatar: varchar("avatar", { length: 500 }),
  /** 用戶角色 */
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  /** 帳戶是否已驗證 */
  isVerified: int("isVerified").default(0),
  /** 帳戶是否被禁用 */
  isDisabled: int("isDisabled").default(0),
  /** 用戶暱稱（可編輯，每次修改後需等待兩週） */
  nickname: varchar("nickname", { length: 50 }),
  /** 暱稱最後修改時間 */
  nicknameUpdatedAt: timestamp("nicknameUpdatedAt"),
  /** 真實姓名（保存後鎖定無法再次修改） */
  realName: varchar("realName", { length: 50 }),
  /** 真實姓名是否已鎖定 */
  realNameLocked: int("realNameLocked").default(0),
  /** 用戶手機（必填，未填寫無法購買預購商品） */
  mobile: varchar("mobile", { length: 20 }),
  /** 手機號碼是否已通過 OTP 驗證 */
  mobileVerified: int("mobileVerified").default(0),
  /** 用戶電話（舊欄位保留相容） */
  phone: varchar("phone", { length: 20 }),
  /** 用戶地址 */
  address: text("address"),
  /** 城市 */
  city: varchar("city", { length: 50 }),
  /** 鄉鎮市區 */
  district: varchar("district", { length: 50 }),
  /** 郵遞區號 */
  zipCode: varchar("zipCode", { length: 10 }),
  /** 會員編號（SM + 6位隨機數字，例如 SM482037） */
  memberCode: varchar("memberCode", { length: 10 }).unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// 商品分類表
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  icon: varchar("icon", { length: 255 }),
  order: int("order").default(0),
  isActive: int("isActive").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

// 商品表
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: int("price").notNull(), // 以分為單位
  originalPrice: int("originalPrice"), // 原價
  image: varchar("image", { length: 255 }),
  images: text("images"), // JSON 格式的多張圖片
  stock: int("stock").default(0),
  sku: varchar("sku", { length: 100 }).unique(),
  status: mysqlEnum("status", ["draft", "published", "archived"]).default("published"),
  isFeatured: int("isFeatured").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// 訂單表
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  orderNumber: varchar("orderNumber", { length: 50 }).notNull().unique(),
  totalAmount: int("totalAmount").notNull(),
  transferAmount: int("transferAmount"), // 需匯款金額（總金額 - 100）
  status: mysqlEnum("status", ["pending", "confirmed", "shipped", "delivered", "cancelled"]).default("pending"),
  paymentStatus: mysqlEnum("paymentStatus", ["awaiting_payment", "payment_submitted", "payment_verified", "payment_rejected"]).default("awaiting_payment"),
  paymentMethod: varchar("paymentMethod", { length: 50 }),
  bankLastFiveDigits: varchar("bankLastFiveDigits", { length: 5 }), // 匯款帳號末五碼
  paymentTime: varchar("paymentTime", { length: 100 }), // 無卡存款時間點
  paymentSubmittedAt: timestamp("paymentSubmittedAt"), // 買家回傳匯款資訊的時間
  paymentVerifiedAt: timestamp("paymentVerifiedAt"), // 管理員核准的時間
  shippingAddress: text("shippingAddress"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

// 訂單項目表
export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  price: int("price").notNull(), // 購買時的價格
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

// 輪播圖表
export const carousels = mysqlTable("carousels", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  image: varchar("image", { length: 255 }).notNull(),
  link: varchar("link", { length: 255 }),
  order: int("order").default(0),
  isActive: int("isActive").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Carousel = typeof carousels.$inferSelect;
export type InsertCarousel = typeof carousels.$inferInsert;

// 廣告/公告表
export const announcements = mysqlTable("announcements", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  type: mysqlEnum("type", ["announcement", "promotion", "notice"]).default("announcement"),
  image: varchar("image", { length: 255 }),
  isActive: int("isActive").default(1),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Announcement = typeof announcements.$inferSelect;
export type InsertAnnouncement = typeof announcements.$inferInsert;

// 用戶地址表
export const addresses = mysqlTable("addresses", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 100 }).notNull(), // 地址標籤（家裡、公司等）
  phone: varchar("phone", { length: 20 }).notNull(),
  city: varchar("city", { length: 50 }).notNull(),
  district: varchar("district", { length: 50 }).notNull(),
  zipCode: varchar("zipCode", { length: 10 }),
  address: text("address").notNull(), // 詳細地址
  isDefault: int("isDefault").default(0), // 是否為預設地址
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = typeof addresses.$inferInsert;

// 推播通知表（伺服器端發送的通知）
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["orders", "promotions", "messages", "reminders"]).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  /** Optional JSON data for navigation (e.g., {"orderId": "123"}) */
  data: text("data"),
  /** If null, notification is sent to all users (broadcast) */
  targetUserId: int("targetUserId"),
  /** Scheduled send time (null = immediate) */
  scheduledAt: timestamp("scheduledAt"),
  /** Whether the scheduled notification has been sent */
  isSent: int("isSent").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// 用戶通知已讀狀態
export const notificationReads = mysqlTable("notification_reads", {
  id: int("id").autoincrement().primaryKey(),
  notificationId: int("notificationId").notNull(),
  userId: int("userId").notNull(),
  readAt: timestamp("readAt").defaultNow().notNull(),
});

export type NotificationRead = typeof notificationReads.$inferSelect;
export type InsertNotificationRead = typeof notificationReads.$inferInsert;

// 推播 Token 表（用於 Expo Push Notifications）
export const pushTokens = mysqlTable("push_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  token: varchar("token", { length: 255 }).notNull(),
  platform: mysqlEnum("platform", ["ios", "android", "web"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PushToken = typeof pushTokens.$inferSelect;
export type InsertPushToken = typeof pushTokens.$inferInsert;

// 分享追蹤表
export const shares = mysqlTable("shares", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  productId: int("productId").notNull(),
  platform: varchar("platform", { length: 50 }).notNull(), // instagram, facebook, threads, whatsapp
  rewardGiven: int("rewardGiven").default(0), // 是否已發放獎勵
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Share = typeof shares.$inferSelect;
export type InsertShare = typeof shares.$inferInsert;

// 獎勵配置表（後台管理）
export const rewardConfigs = mysqlTable("reward_configs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(), // 獎勵名稱
  description: text("description"),
  rewardType: mysqlEnum("rewardType", ["points", "coupon"]).notNull(), // 獎勵類型
  rewardValue: int("rewardValue").notNull(), // 積分數或優惠券折扣
  rewardQuantity: int("rewardQuantity"), // 優惠券數量（如果是優惠券類型）
  couponCode: varchar("couponCode", { length: 100 }), // 優惠券代碼（如果是優惠券類型）
  couponType: mysqlEnum("couponType", ["app", "myship"]), // 優惠券使用平台
  isActive: int("isActive").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RewardConfig = typeof rewardConfigs.$inferSelect;
export type InsertRewardConfig = typeof rewardConfigs.$inferInsert;

// 用戶獲得的獎勵表
export const userRewards = mysqlTable("user_rewards", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  rewardConfigId: int("rewardConfigId").notNull(),
  shareId: int("shareId"), // 關聯的分享記錄
  points: int("points").default(0), // 獲得的積分
  couponId: int("couponId"), // 關聯的優惠券
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UserReward = typeof userRewards.$inferSelect;
export type InsertUserReward = typeof userRewards.$inferInsert;

// 優惠券表
export const coupons = mysqlTable("coupons", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  code: varchar("code", { length: 100 }).notNull(),
  description: text("description"),
  discount: int("discount").notNull(), // 折扣金額或百分比
  discountType: mysqlEnum("discountType", ["fixed", "percentage"]).default("fixed"), // 固定金額或百分比
  couponType: mysqlEnum("couponType", ["app", "myship"]).notNull(), // 優惠券使用平台
  expiryDate: timestamp("expiryDate"),
  isUsed: int("isUsed").default(0),
  usedAt: timestamp("usedAt"),
  usedOrderId: int("usedOrderId"), // 使用該優惠券的訂單
  source: mysqlEnum("source", ["share_reward", "promotion", "admin"]).default("share_reward"), // 優惠券來源
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = typeof coupons.$inferInsert;

// 用戶積分表
export const userPoints = mysqlTable("user_points", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  totalPoints: int("totalPoints").default(0),
  usedPoints: int("usedPoints").default(0),
  availablePoints: int("availablePoints").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserPoints = typeof userPoints.$inferSelect;
export type InsertUserPoints = typeof userPoints.$inferInsert;

// 積分交易記錄表
export const pointsTransactions = mysqlTable("points_transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  points: int("points").notNull(),
  transactionType: mysqlEnum("transactionType", ["earn", "spend", "expire"]).notNull(),
  description: varchar("description", { length: 255 }),
  relatedShareId: int("relatedShareId"), // 關聯的分享記錄
  relatedOrderId: int("relatedOrderId"), // 關聯的訂單
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PointsTransaction = typeof pointsTransactions.$inferSelect;
export type InsertPointsTransaction = typeof pointsTransactions.$inferInsert;

// 推薦獎勵配置表
export const referralRewardConfigs = mysqlTable("referral_reward_configs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(), // 獎勵名稱
  description: text("description"),
  rewardType: mysqlEnum("rewardType", ["points", "coupon"]).notNull(), // 獎勵類型
  rewardValue: int("rewardValue").notNull(), // 積分數或優惠券折扣
  rewardFor: mysqlEnum("rewardFor", ["referrer", "referee"]).notNull(), // 獎勵給推薦人或被推薦人
  couponCode: varchar("couponCode", { length: 100 }), // 優惠券代碼（如果是優惠券類型）
  couponType: mysqlEnum("couponType", ["app", "myship"]), // 優惠券使用平台
  validityDays: int("validityDays").default(30), // 優惠券有效期（天）
  isActive: int("isActive").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ReferralRewardConfig = typeof referralRewardConfigs.$inferSelect;
export type InsertReferralRewardConfig = typeof referralRewardConfigs.$inferInsert;

// 推薦記錄表
export const referrals = mysqlTable("referrals", {
  id: int("id").autoincrement().primaryKey(),
  referrerId: int("referrerId").notNull(), // 推薦人 ID
  refereeId: int("refereeId").notNull(), // 被推薦人 ID
  referralCode: varchar("referralCode", { length: 20 }).notNull(), // 推薦代碼（會員編號）
  referralLink: varchar("referralLink", { length: 500 }), // 推薦連結
  status: mysqlEnum("status", ["pending", "completed", "expired"]).default("pending"), // 推薦狀態
  referrerRewardId: int("referrerRewardId"), // 推薦人獲得的獎勵 ID
  refereeRewardId: int("refereeRewardId"), // 被推薦人獲得的獎勵 ID
  completedAt: timestamp("completedAt"), // 推薦完成時間
  expiryDate: timestamp("expiryDate"), // 推薦過期時間
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = typeof referrals.$inferInsert;

// 用戶推薦統計表
export const userReferralStats = mysqlTable("user_referral_stats", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(), // 用戶 ID
  totalReferrals: int("totalReferrals").default(0), // 總推薦人數
  successfulReferrals: int("successfulReferrals").default(0), // 成功推薦人數
  totalReferralRewards: int("totalReferralRewards").default(0), // 獲得的推薦獎勵總額（積分或金額）
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type UserReferralStats = typeof userReferralStats.$inferSelect;
export type InsertUserReferralStats = typeof userReferralStats.$inferInsert;

// 簡訊範本表
export const smsTemplates = mysqlTable("sms_templates", {
  id: int("id").autoincrement().primaryKey(),
  // 範本類型：otp、order_pending、order_shipped、order_delivered、order_cancelled、promo
  type: varchar("type", { length: 50 }).notNull(),
  // 範本名稱（用於後台顯示）
  name: varchar("name", { length: 100 }).notNull(),
  // 範本內容（支援變數如 {{otp}}、{{orderNumber}}、{{customerName}} 等）
  content: text("content").notNull(),
  // 範本描述
  description: text("description"),
  // 支援的變數列表（JSON 格式）
  variables: text("variables"), // e.g., ["{{otp}}", "{{expiryTime}}"]
  // 是否為預設範本（不可刪除）
  isDefault: int("isDefault").default(0),
  // 是否啟用
  isActive: int("isActive").default(1),
  // 建立時間
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  // 更新時間
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SmsTemplate = typeof smsTemplates.$inferSelect;
export type InsertSmsTemplate = typeof smsTemplates.$inferInsert;

// 簡訊範本版本歷史表
export const smsTemplateHistory = mysqlTable("sms_template_history", {
  id: int("id").autoincrement().primaryKey(),
  // 範本 ID
  templateId: int("templateId").notNull(),
  // 版本號
  version: int("version").notNull(),
  // 舊內容
  previousContent: text("previousContent").notNull(),
  // 新內容
  newContent: text("newContent").notNull(),
  // 修改者（管理員 ID）
  modifiedBy: int("modifiedBy").notNull(),
  // 修改原因
  reason: text("reason"),
  // 建立時間
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type SmsTemplateHistory = typeof smsTemplateHistory.$inferSelect;
export type InsertSmsTemplateHistory = typeof smsTemplateHistory.$inferInsert;


// 簡訊發送日誌表
export const smsLogs = mysqlTable("sms_logs", {
  id: int("id").autoincrement().primaryKey(),
  // 收件人電話號碼
  phoneNumber: varchar("phoneNumber", { length: 20 }).notNull(),
  // 簡訊內容
  content: text("content").notNull(),
  // 簡訊類型：otp、order、promo、notification
  type: mysqlEnum("type", ["otp", "order", "promo", "notification"]).notNull(),
  // 發送狀態：pending、sent、failed、delivered
  status: mysqlEnum("status", ["pending", "sent", "failed", "delivered"]).default("pending").notNull(),
  // 失敗原因
  failureReason: text("failureReason"),
  // 三竹簡訊 API 回應
  apiResponse: text("apiResponse"),
  // 簡訊 ID（三竹 API 返回）
  smsId: varchar("smsId", { length: 100 }),
  // 相關用戶 ID（如果有）
  userId: int("userId"),
  // 相關訂單 ID（如果是訂單通知）
  orderId: int("orderId"),
  // 發送時間
  sentAt: timestamp("sentAt"),
  // 投遞時間（確認已投遞）
  deliveredAt: timestamp("deliveredAt"),
  // 建立時間
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  // 更新時間
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SmsLog = typeof smsLogs.$inferSelect;
export type InsertSmsLog = typeof smsLogs.$inferInsert;
