import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { SecureStorageManager, SECURE_KEYS } from "@/lib/secure-storage";

// Mock sessionStorage for Node.js environment
const mockSessionStorage = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

// Mock global sessionStorage
Object.defineProperty(global, "sessionStorage", {
  value: mockSessionStorage,
  writable: true,
});

describe("Secure Storage Service", () => {
  beforeEach(() => {
    mockSessionStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    mockSessionStorage.clear();
  });

  describe("SecureStorageManager", () => {
    describe("Auth Token Management", () => {
      it("should save and retrieve auth token", async () => {
        const token = "test-auth-token-12345";
        const saved = await SecureStorageManager.saveAuthToken(token);
        expect(saved).toBe(true);

        const retrieved = await SecureStorageManager.getAuthToken();
        expect(retrieved).toBe(token);
      });

      it("should clear auth token", async () => {
        await SecureStorageManager.saveAuthToken("test-token");
        const cleared = await SecureStorageManager.clearAuthToken();
        expect(cleared).toBe(true);

        const retrieved = await SecureStorageManager.getAuthToken();
        expect(retrieved).toBeNull();
      });
    });

    describe("Refresh Token Management", () => {
      it("should save and retrieve refresh token", async () => {
        const token = "test-refresh-token-67890";
        const saved = await SecureStorageManager.saveRefreshToken(token);
        expect(saved).toBe(true);

        const retrieved = await SecureStorageManager.getRefreshToken();
        expect(retrieved).toBe(token);
      });

      it("should clear refresh token", async () => {
        await SecureStorageManager.saveRefreshToken("test-refresh");
        const cleared = await SecureStorageManager.clearRefreshToken();
        expect(cleared).toBe(true);

        const retrieved = await SecureStorageManager.getRefreshToken();
        expect(retrieved).toBeNull();
      });
    });

    describe("User ID Management", () => {
      it("should save and retrieve user ID", async () => {
        const userId = "user-123";
        const saved = await SecureStorageManager.saveUserId(userId);
        expect(saved).toBe(true);

        const retrieved = await SecureStorageManager.getUserId();
        expect(retrieved).toBe(userId);
      });

      it("should clear user ID", async () => {
        await SecureStorageManager.saveUserId("user-123");
        const cleared = await SecureStorageManager.clearUserId();
        expect(cleared).toBe(true);

        const retrieved = await SecureStorageManager.getUserId();
        expect(retrieved).toBeNull();
      });
    });

    describe("Payment Token Management", () => {
      it("should save and retrieve payment token", async () => {
        const token = "test-payment-token";
        const saved = await SecureStorageManager.savePaymentToken(token);
        expect(saved).toBe(true);

        const retrieved = await SecureStorageManager.getPaymentToken();
        expect(retrieved).toBe(token);
      });

      it("should clear payment token", async () => {
        await SecureStorageManager.savePaymentToken("test-payment");
        const cleared = await SecureStorageManager.clearPaymentToken();
        expect(cleared).toBe(true);

        const retrieved = await SecureStorageManager.getPaymentToken();
        expect(retrieved).toBeNull();
      });
    });

    describe("Logout", () => {
      it("should clear all auth data on logout", async () => {
        // Setup
        await SecureStorageManager.saveAuthToken("auth-token");
        await SecureStorageManager.saveRefreshToken("refresh-token");
        await SecureStorageManager.saveUserId("user-123");

        // Logout
        const result = await SecureStorageManager.logout();
        expect(result).toBe(true);

        // Verify all cleared
        expect(await SecureStorageManager.getAuthToken()).toBeNull();
        expect(await SecureStorageManager.getRefreshToken()).toBeNull();
        expect(await SecureStorageManager.getUserId()).toBeNull();
      });
    });
  });

  describe("SECURE_KEYS Constants", () => {
    it("should have all required keys defined", () => {
      expect(SECURE_KEYS.AUTH_TOKEN).toBe("auth_token");
      expect(SECURE_KEYS.REFRESH_TOKEN).toBe("refresh_token");
      expect(SECURE_KEYS.USER_ID).toBe("user_id");
      expect(SECURE_KEYS.SESSION_ID).toBe("session_id");
      expect(SECURE_KEYS.USER_PASSWORD).toBe("user_password");
      expect(SECURE_KEYS.BIOMETRIC_ENABLED).toBe("biometric_enabled");
      expect(SECURE_KEYS.PAYMENT_TOKEN).toBe("payment_token");
      expect(SECURE_KEYS.PAYMENT_KEY).toBe("payment_key");
      expect(SECURE_KEYS.ENCRYPTION_KEY).toBe("encryption_key");
      expect(SECURE_KEYS.API_KEY).toBe("api_key");
    });
  });

  describe("Multiple Tokens", () => {
    it("should handle multiple tokens independently", async () => {
      const authToken = "auth-12345";
      const refreshToken = "refresh-67890";
      const paymentToken = "payment-abcde";

      // Save all tokens
      await SecureStorageManager.saveAuthToken(authToken);
      await SecureStorageManager.saveRefreshToken(refreshToken);
      await SecureStorageManager.savePaymentToken(paymentToken);

      // Verify all exist
      expect(await SecureStorageManager.getAuthToken()).toBe(authToken);
      expect(await SecureStorageManager.getRefreshToken()).toBe(refreshToken);
      expect(await SecureStorageManager.getPaymentToken()).toBe(paymentToken);

      // Clear one token
      await SecureStorageManager.clearAuthToken();

      // Verify only auth token is cleared
      expect(await SecureStorageManager.getAuthToken()).toBeNull();
      expect(await SecureStorageManager.getRefreshToken()).toBe(refreshToken);
      expect(await SecureStorageManager.getPaymentToken()).toBe(paymentToken);
    });
  });

  describe("Token Updates", () => {
    it("should update existing token", async () => {
      const oldToken = "old-token";
      const newToken = "new-token";

      // Save old token
      await SecureStorageManager.saveAuthToken(oldToken);
      expect(await SecureStorageManager.getAuthToken()).toBe(oldToken);

      // Update with new token
      await SecureStorageManager.saveAuthToken(newToken);
      expect(await SecureStorageManager.getAuthToken()).toBe(newToken);
    });
  });
});
