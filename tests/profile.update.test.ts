import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { appRouter } from "../server/routers";
import { getDb } from "../server/db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

interface User {
  id: number;
  openId: string;
  email: string | null;
  name: string | null;
  loginMethod: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
  lastSignedIn: Date;
}

type AuthenticatedUser = User;

function createAuthContext(userId: number) {
  const user: AuthenticatedUser = {
    id: userId,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx = {
    user,
    req: {
      protocol: "https",
      headers: {},
    },
    res: {},
  };

  return ctx as any;
}

describe("auth.updateProfile", () => {
  let testUserId: number;
  let testOpenId: string;

  beforeAll(async () => {
    // Create a test user in the database
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    testOpenId = "test-profile-update-" + Date.now();

    await db
      .insert(users)
      .values({
        openId: testOpenId,
        name: "Test User",
        email: "test-profile-" + Date.now() + "@example.com",
        passwordHash: null,
        loginMethod: "test",
        googleId: null,
        facebookId: null,
        avatar: null,
        phone: null,
        address: null,
        city: null,
        district: null,
        zipCode: null,
        role: "user",
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      });

    // For MySQL, we need to query back the inserted user to get the ID
    await new Promise(resolve => setTimeout(resolve, 100)); // Small delay to ensure insert completes
    const insertedUsers = await db
      .select()
      .from(users)
      .where(eq(users.openId, testOpenId))
      .limit(1);

    testUserId = insertedUsers[0]?.id || 0;
    if (!testUserId) throw new Error("Failed to create test user");
  });

  afterAll(async () => {
    // Clean up test user
    if (testUserId) {
      const db = await getDb();
      if (db) {
        await db.delete(users).where(eq(users.id, testUserId));
      }
    }
  });

  it("updates user profile with valid data", async () => {
    const ctx = createAuthContext(testUserId);
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.updateProfile({
      userId: testUserId,
      nickname: "Updated Name",
      mobile: "0912345678",
      address: "123 Main St",
      city: "Taipei",
      district: "Zhongshan",
      zipCode: "10001",
    });

    expect(result).toEqual({ success: true });

    // Verify the update in the database
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const updatedUser = await db
      .select()
      .from(users)
      .where(eq(users.id, testUserId))
      .limit(1)
      .then((rows) => rows[0]);

    expect(updatedUser?.nickname).toBe("Updated Name");
    expect(updatedUser?.mobile).toBe("0912345678");
    expect(updatedUser?.address).toBe("123 Main St");
    expect(updatedUser?.city).toBe("Taipei");
    expect(updatedUser?.district).toBe("Zhongshan");
    expect(updatedUser?.zipCode).toBe("10001");
  });

  it("updates only specified fields", async () => {
    const ctx = createAuthContext(testUserId);
    const caller = appRouter.createCaller(ctx);

    // Reset nickname cooldown from previous test
    const dbPre = await getDb();
    if (!dbPre) throw new Error("Database not available");
    await dbPre.update(users).set({ nicknameUpdatedAt: new Date('2020-01-01') }).where(eq(users.id, testUserId));

    // First, set some initial values
    await caller.auth.updateProfile({
      userId: testUserId,
      nickname: "Initial Name",
      mobile: "0911111111",
    });

    // Reset nickname cooldown to allow second update
    const dbReset = await getDb();
    if (!dbReset) throw new Error("Database not available");
    await dbReset.update(users).set({ nicknameUpdatedAt: new Date('2020-01-01') }).where(eq(users.id, testUserId));

    // Then update only the nickname
    const result = await caller.auth.updateProfile({
      userId: testUserId,
      nickname: "New Name",
    });

    expect(result).toEqual({ success: true });

    // Verify only name was updated
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const updatedUser = await db
      .select()
      .from(users)
      .where(eq(users.id, testUserId))
      .limit(1)
      .then((rows) => rows[0]);

    expect(updatedUser?.nickname).toBe("New Name");
    expect(updatedUser?.mobile).toBe("0911111111"); // Should remain unchanged
  });
});
