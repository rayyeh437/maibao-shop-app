import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  checkIpRateLimit,
  checkMobileRateLimit,
  checkGlobalRateLimit,
  checkAllRateLimits,
  clearIpRateLimit,
  clearMobileRateLimit,
  clearAllRateLimits,
  setRateLimitConfig,
  getRateLimitConfig,
  getRateLimitStats,
} from "../server/services/rate-limiter";

describe("Rate Limiter Service", () => {
  beforeEach(() => {
    // 清除所有限制記錄
    clearAllRateLimits();
    // 重設為預設配置
    setRateLimitConfig({
      ipLimit: 10,
      ipWindow: 60 * 60 * 1000,
      mobileLimit: 5,
      mobileWindow: 60 * 60 * 1000,
      globalLimit: 100,
      globalWindow: 60 * 1000,
    });
  });

  afterEach(() => {
    clearAllRateLimits();
  });

  describe("checkIpRateLimit", () => {
    it("should allow first request from new IP", () => {
      const result = checkIpRateLimit("192.168.1.1");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9); // 10 - 1
    });

    it("should track multiple requests from same IP", () => {
      for (let i = 0; i < 5; i++) {
        const result = checkIpRateLimit("192.168.1.1");
        expect(result.allowed).toBe(true);
        expect(result.remaining).toBe(10 - (i + 1));
      }
    });

    it("should block IP after exceeding limit", () => {
      // Use a smaller limit for testing
      setRateLimitConfig({ ipLimit: 3, ipWindow: 60 * 60 * 1000 });

      // First 3 requests should succeed
      for (let i = 0; i < 3; i++) {
        const result = checkIpRateLimit("192.168.1.1");
        expect(result.allowed).toBe(true);
      }

      // 4th request should fail
      const result = checkIpRateLimit("192.168.1.1");
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it("should track different IPs independently", () => {
      const result1 = checkIpRateLimit("192.168.1.1");
      const result2 = checkIpRateLimit("192.168.1.2");

      expect(result1.allowed).toBe(true);
      expect(result2.allowed).toBe(true);
      expect(result1.remaining).toBe(9);
      expect(result2.remaining).toBe(9);
    });
  });

  describe("checkMobileRateLimit", () => {
    it("should allow first request for new mobile", () => {
      const result = checkMobileRateLimit("0912345678");
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4); // 5 - 1
    });

    it("should block mobile after exceeding limit", () => {
      setRateLimitConfig({ mobileLimit: 2, mobileWindow: 60 * 60 * 1000 });

      // First 2 requests should succeed
      for (let i = 0; i < 2; i++) {
        const result = checkMobileRateLimit("0912345678");
        expect(result.allowed).toBe(true);
      }

      // 3rd request should fail
      const result = checkMobileRateLimit("0912345678");
      expect(result.allowed).toBe(false);
    });

    it("should track different mobiles independently", () => {
      const result1 = checkMobileRateLimit("0912345678");
      const result2 = checkMobileRateLimit("0987654321");

      expect(result1.allowed).toBe(true);
      expect(result2.allowed).toBe(true);
    });
  });

  describe("checkGlobalRateLimit", () => {
    it("should allow requests within global limit", () => {
      for (let i = 0; i < 10; i++) {
        const result = checkGlobalRateLimit();
        expect(result.allowed).toBe(true);
      }
    });

    it("should block requests exceeding global limit", () => {
      setRateLimitConfig({ globalLimit: 5, globalWindow: 60 * 1000 });

      // First 5 requests should succeed
      for (let i = 0; i < 5; i++) {
        const result = checkGlobalRateLimit();
        expect(result.allowed).toBe(true);
      }

      // 6th request should fail
      const result = checkGlobalRateLimit();
      expect(result.allowed).toBe(false);
    });
  });

  describe("checkAllRateLimits", () => {
    it("should allow request when all limits are OK", () => {
      const result = checkAllRateLimits("192.168.1.1", "0912345678");
      expect(result.allowed).toBe(true);
      expect(result.limits).toBeDefined();
      expect(result.limits?.ip.allowed).toBe(true);
      expect(result.limits?.mobile.allowed).toBe(true);
      expect(result.limits?.global.allowed).toBe(true);
    });

    it("should block when IP limit exceeded", () => {
      setRateLimitConfig({ ipLimit: 2, ipWindow: 60 * 60 * 1000 });

      // Use up IP limit
      for (let i = 0; i < 2; i++) {
        checkAllRateLimits("192.168.1.1", "0912345678");
      }

      // Next request should be blocked
      const result = checkAllRateLimits("192.168.1.1", "0912345678");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("IP");
    });

    it("should block when mobile limit exceeded", () => {
      setRateLimitConfig({ mobileLimit: 2, mobileWindow: 60 * 60 * 1000 });

      // Use up mobile limit
      for (let i = 0; i < 2; i++) {
        checkAllRateLimits("192.168.1.1", "0912345678");
      }

      // Next request should be blocked
      const result = checkAllRateLimits("192.168.1.2", "0912345678");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("手機號碼");
    });

    it("should block when global limit exceeded", () => {
      setRateLimitConfig({ globalLimit: 3, globalWindow: 60 * 1000 });

      // Use up global limit
      for (let i = 0; i < 3; i++) {
        checkAllRateLimits("192.168.1.1", "0912345678");
      }

      // Next request should be blocked
      const result = checkAllRateLimits("192.168.1.2", "0987654321");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("系統繁忙");
    });
  });

  describe("clearIpRateLimit", () => {
    it("should clear specific IP limit", () => {
      setRateLimitConfig({ ipLimit: 2, ipWindow: 60 * 60 * 1000 });

      // Use up limit
      for (let i = 0; i < 2; i++) {
        checkIpRateLimit("192.168.1.1");
      }

      // Should be blocked
      let result = checkIpRateLimit("192.168.1.1");
      expect(result.allowed).toBe(false);

      // Clear and try again
      clearIpRateLimit("192.168.1.1");
      result = checkIpRateLimit("192.168.1.1");
      expect(result.allowed).toBe(true);
    });
  });

  describe("clearMobileRateLimit", () => {
    it("should clear specific mobile limit", () => {
      setRateLimitConfig({ mobileLimit: 2, mobileWindow: 60 * 60 * 1000 });

      // Use up limit
      for (let i = 0; i < 2; i++) {
        checkMobileRateLimit("0912345678");
      }

      // Should be blocked
      let result = checkMobileRateLimit("0912345678");
      expect(result.allowed).toBe(false);

      // Clear and try again
      clearMobileRateLimit("0912345678");
      result = checkMobileRateLimit("0912345678");
      expect(result.allowed).toBe(true);
    });
  });

  describe("getRateLimitStats", () => {
    it("should return correct statistics", () => {
      // Make some requests
      checkIpRateLimit("192.168.1.1");
      checkIpRateLimit("192.168.1.2");
      checkMobileRateLimit("0912345678");
      checkGlobalRateLimit();

      const stats = getRateLimitStats();
      expect(stats.ipRecords).toBe(2);
      expect(stats.mobileRecords).toBe(1);
      expect(stats.globalRecords).toBe(1);
    });
  });

  describe("setRateLimitConfig", () => {
    it("should update configuration", () => {
      const newConfig = {
        ipLimit: 20,
        mobileLimit: 10,
        globalLimit: 200,
      };

      setRateLimitConfig(newConfig);
      const config = getRateLimitConfig();

      expect(config.ipLimit).toBe(20);
      expect(config.mobileLimit).toBe(10);
      expect(config.globalLimit).toBe(200);
    });
  });
});
