import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { clearAllRateLimits, setRateLimitConfig } from "../server/services/rate-limiter";
import { checkAllRateLimits } from "../server/services/rate-limiter";

/**
 * Integration tests for rate limiting in OTP flow
 * 
 * These tests simulate the rate limiting behavior when sending OTP codes
 */

describe("OTP Rate Limiting Integration", () => {
  beforeEach(() => {
    clearAllRateLimits();
    // Use smaller limits for testing
    setRateLimitConfig({
      ipLimit: 3,
      ipWindow: 60 * 60 * 1000,
      mobileLimit: 2,
      mobileWindow: 60 * 60 * 1000,
      globalLimit: 1000, // Very high to not interfere with tests
      globalWindow: 60 * 1000,
    });
  })

  afterEach(() => {
    clearAllRateLimits();
  });

  describe("IP-based rate limiting", () => {
    it("should allow 3 OTP requests from same IP within 1 hour", () => {
      const ip = "192.168.1.100";

      // Use different mobiles to avoid hitting mobile limit
      for (let i = 0; i < 3; i++) {
        const result = checkAllRateLimits(ip, `091234567${i}`);
        expect(result.allowed).toBe(true);
      }
    })

    it("should block 4th OTP request from same IP", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      // Use up the limit
      for (let i = 0; i < 3; i++) {
        checkAllRateLimits(ip, mobile);
      }

      // 4th request should be blocked
      const result = checkAllRateLimits(ip, mobile);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("IP");
    });

    it("should allow requests from different IPs independently", () => {
      // IP 1: 3 requests with different mobiles
      for (let i = 0; i < 3; i++) {
        const result = checkAllRateLimits("192.168.1.100", `091234567${i}`);
        expect(result.allowed).toBe(true);
      }

      // IP 2: 3 requests with different mobiles
      for (let i = 0; i < 3; i++) {
        const result = checkAllRateLimits("192.168.1.101", `098765432${i}`);
        expect(result.allowed).toBe(true);
      }
    })
  });

  describe("Mobile-based rate limiting", () => {
    it("should allow 2 OTP requests for same mobile within 1 hour", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      for (let i = 0; i < 2; i++) {
        const result = checkAllRateLimits(ip, mobile);
        expect(result.allowed).toBe(true);
      }
    });

    it("should block 3rd OTP request for same mobile", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      // Use up the limit
      for (let i = 0; i < 2; i++) {
        checkAllRateLimits(ip, mobile);
      }

      // 3rd request should be blocked
      const result = checkAllRateLimits(ip, mobile);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("手機號碼");
    });

    it("should allow requests for different mobiles independently", () => {
      // Use different IPs to avoid hitting IP limit
      // Mobile 1: 2 requests from IP 1
      for (let i = 0; i < 2; i++) {
        const result = checkAllRateLimits("192.168.1.100", "0912345678");
        expect(result.allowed).toBe(true);
      }

      // Mobile 2: 2 requests from IP 2
      for (let i = 0; i < 2; i++) {
        const result = checkAllRateLimits("192.168.1.101", "0987654321");
        expect(result.allowed).toBe(true);
      }
    })
  });

  describe("Global rate limiting", () => {
    it("should block requests when global limit is exceeded", () => {
      setRateLimitConfig({
        ipLimit: 100,
        mobileLimit: 100,
        globalLimit: 5,
        globalWindow: 60 * 1000,
      });

      // Make 5 requests from different IPs and mobiles
      for (let i = 0; i < 5; i++) {
        const result = checkAllRateLimits(`192.168.1.${i}`, `091234567${i}`);
        expect(result.allowed).toBe(true);
      }

      // 6th request should be blocked
      const result = checkAllRateLimits("192.168.1.100", "0912345678");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("系統繁忙");
    });
  });

  describe("Combined rate limiting scenarios", () => {
    it("should enforce IP limit when same IP makes multiple requests", () => {
      const ip = "192.168.1.100";

      // Make 3 requests from same IP with different mobiles
      for (let i = 0; i < 3; i++) {
        const result = checkAllRateLimits(ip, `091234567${i}`);
        expect(result.allowed).toBe(true);
      }

      // 4th request from same IP should be blocked
      const result = checkAllRateLimits(ip, "0912345678");
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("IP");
    });

    it("should enforce mobile limit when same mobile receives multiple requests", () => {
      const mobile = "0912345678";

      // Make 2 requests to same mobile from different IPs
      for (let i = 0; i < 2; i++) {
        const result = checkAllRateLimits(`192.168.1.${i}`, mobile);
        expect(result.allowed).toBe(true);
      }

      // 3rd request to same mobile should be blocked
      const result = checkAllRateLimits("192.168.1.100", mobile);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("手機號碼");
    });

    it("should provide reset time information", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      // Use up the limit
      for (let i = 0; i < 3; i++) {
        checkAllRateLimits(ip, mobile);
      }

      // Next request should be blocked with reset time
      const result = checkAllRateLimits(ip, mobile);
      expect(result.allowed).toBe(false);
      expect(result.resetTime).toBeDefined();
      expect(result.resetTime).toBeGreaterThan(Date.now());
    });
  });

  describe("Rate limit error messages", () => {
    it("should provide helpful error messages for IP limit", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      for (let i = 0; i < 3; i++) {
        checkAllRateLimits(ip, mobile);
      }

      const result = checkAllRateLimits(ip, mobile);
      expect(result.reason).toContain("IP");
      expect(result.reason).toContain("1 小時");
    });

    it("should provide helpful error messages for mobile limit", () => {
      const ip = "192.168.1.100";
      const mobile = "0912345678";

      for (let i = 0; i < 2; i++) {
        checkAllRateLimits(ip, mobile);
      }

      const result = checkAllRateLimits(ip, mobile);
      expect(result.reason).toContain("手機號碼");
      expect(result.reason).toContain("1 小時");
    });

    it("should provide helpful error messages for global limit", () => {
      setRateLimitConfig({
        ipLimit: 100,
        mobileLimit: 100,
        globalLimit: 3,
        globalWindow: 60 * 1000,
      });

      for (let i = 0; i < 3; i++) {
        checkAllRateLimits(`192.168.1.${i}`, `091234567${i}`);
      }

      const result = checkAllRateLimits("192.168.1.100", "0912345678");
      expect(result.reason).toContain("系統繁忙");
    });
  });
});
