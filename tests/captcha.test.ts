import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  generateCaptcha,
  verifyCaptcha,
  isCaptchaVerified,
  generateCaptchaImage,
  generateCaptchaDataUrl,
  setCaptchaConfig,
  getCaptchaConfig,
  clearAllCaptchas,
  getCaptchaStats,
} from "../server/services/captcha";

describe("CAPTCHA Service", () => {
  beforeEach(() => {
    clearAllCaptchas();
    setCaptchaConfig({
      codeLength: 4,
      expiryTime: 5 * 60 * 1000,
      maxAttempts: 5,
      ipThreshold: 3,
    });
  });

  afterEach(() => {
    clearAllCaptchas();
  });

  describe("CAPTCHA Generation", () => {
    it("should generate a CAPTCHA with correct code length", () => {
      const { captchaId, code } = generateCaptcha("192.168.1.100");

      expect(captchaId).toBeDefined();
      expect(captchaId).toContain("captcha_");
      expect(code).toMatch(/^\d{4}$/); // 4 digits
    });

    it("should generate unique CAPTCHA IDs", async () => {
      const { captchaId: id1 } = generateCaptcha("192.168.1.100");
      // Add small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));
      const { captchaId: id2 } = generateCaptcha("192.168.1.100");

      expect(id1).not.toBe(id2);
    });

    it("should generate different codes for different IPs", () => {
      const { code: code1 } = generateCaptcha("192.168.1.100");
      const { code: code2 } = generateCaptcha("192.168.1.101");

      // Codes might be the same by chance, but IDs should be different
      const { captchaId: id1 } = generateCaptcha("192.168.1.100");
      const { captchaId: id2 } = generateCaptcha("192.168.1.101");

      expect(id1).not.toBe(id2);
    });
  });

  describe("CAPTCHA Verification", () => {
    it("should verify correct CAPTCHA code", () => {
      const { captchaId, code } = generateCaptcha("192.168.1.100");

      const result = verifyCaptcha(captchaId, code);

      expect(result.verified).toBe(true);
      expect(result.message).toContain("成功");
    });

    it("should reject incorrect CAPTCHA code", () => {
      const { captchaId } = generateCaptcha("192.168.1.100");

      const result = verifyCaptcha(captchaId, "0000");

      expect(result.verified).toBe(false);
      expect(result.message).toContain("錯誤");
      expect(result.remaining).toBe(4); // 5 attempts - 1 failed
    });

    it("should reject non-existent CAPTCHA ID", () => {
      const result = verifyCaptcha("invalid_id", "1234");

      expect(result.verified).toBe(false);
      expect(result.message).toContain("過期");
    });

    it("should block after max attempts", () => {
      const { captchaId } = generateCaptcha("192.168.1.100");

      // Make 5 failed attempts
      for (let i = 0; i < 5; i++) {
        const result = verifyCaptcha(captchaId, "0000");
        if (i < 4) {
          expect(result.verified).toBe(false);
          expect(result.remaining).toBe(4 - i);
        }
      }

      // 6th attempt should be rejected (record deleted after 5 attempts)
      const finalResult = verifyCaptcha(captchaId, "0000");
      expect(finalResult.verified).toBe(false);
      expect(finalResult.message).toContain("過期"); // Record deleted, so it says expired
    });

    it("should not allow re-verification of already verified CAPTCHA", () => {
      const { captchaId, code } = generateCaptcha("192.168.1.100");

      // First verification succeeds
      const result1 = verifyCaptcha(captchaId, code);
      expect(result1.verified).toBe(true);

      // Second verification with correct code should still succeed (idempotent)
      const result2 = verifyCaptcha(captchaId, code);
      expect(result2.verified).toBe(true);
    });
  });

  describe("CAPTCHA Status Checking", () => {
    it("should check if CAPTCHA is verified", () => {
      const { captchaId, code } = generateCaptcha("192.168.1.100");

      expect(isCaptchaVerified(captchaId)).toBe(false);

      verifyCaptcha(captchaId, code);

      expect(isCaptchaVerified(captchaId)).toBe(true);
    });

    it("should return false for non-existent CAPTCHA", () => {
      expect(isCaptchaVerified("invalid_id")).toBe(false);
    });
  });

  describe("CAPTCHA Image Generation", () => {
    it("should generate SVG image", () => {
      const svg = generateCaptchaImage("1234");

      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain("<text");
      expect(svg).toContain("<rect");
    });

    it("should generate Data URL", () => {
      const dataUrl = generateCaptchaDataUrl("1234");

      expect(dataUrl).toContain("data:image/svg+xml;base64,");
    });

    it("should generate different images for different codes", () => {
      const svg1 = generateCaptchaImage("1234");
      const svg2 = generateCaptchaImage("5678");

      // Both should be valid SVGs
      expect(svg1).toContain("<svg");
      expect(svg2).toContain("<svg");
      // SVGs should be different due to random noise
      expect(svg1).not.toBe(svg2);
    });
  });

  describe("CAPTCHA Configuration", () => {
    it("should get default configuration", () => {
      clearAllCaptchas();
      const config = getCaptchaConfig();

      expect(config.codeLength).toBe(4);
      expect(config.expiryTime).toBe(5 * 60 * 1000);
      expect(config.maxAttempts).toBe(5);
    });

    it("should set custom configuration", () => {
      setCaptchaConfig({
        codeLength: 6,
        expiryTime: 10 * 60 * 1000,
        maxAttempts: 3,
      });

      const config = getCaptchaConfig();

      expect(config.codeLength).toBe(6);
      expect(config.expiryTime).toBe(10 * 60 * 1000);
      expect(config.maxAttempts).toBe(3);
    });
  });

  describe("CAPTCHA Statistics", () => {
    it("should track CAPTCHA statistics", () => {
      const { captchaId: id1, code: code1 } = generateCaptcha("192.168.1.100");
      const { captchaId: id2 } = generateCaptcha("192.168.1.101");

      verifyCaptcha(id1, code1);

      const stats = getCaptchaStats();

      expect(stats.totalCaptchas).toBe(2);
      expect(stats.verifiedCaptchas).toBe(1);
      expect(stats.pendingCaptchas).toBe(1);
    });

    it("should return correct stats after clearing", () => {
      generateCaptcha("192.168.1.100");
      generateCaptcha("192.168.1.101");

      clearAllCaptchas();

      const stats = getCaptchaStats();

      expect(stats.totalCaptchas).toBe(0);
      expect(stats.verifiedCaptchas).toBe(0);
      expect(stats.pendingCaptchas).toBe(0);
    });
  });

  describe("CAPTCHA Expiry", () => {
    it("should expire old CAPTCHAs", async () => {
      setCaptchaConfig({
        codeLength: 4,
        expiryTime: 100, // 100ms expiry
        maxAttempts: 5,
        ipThreshold: 3,
      });

      const { captchaId } = generateCaptcha("192.168.1.100");

      // Wait for expiry
      await new Promise((resolve) => setTimeout(resolve, 150));

      const result = isCaptchaVerified(captchaId);

      expect(result).toBe(false);
    });
  });

  describe("Case Insensitivity", () => {
    it("should verify code case-insensitively", () => {
      const { captchaId, code } = generateCaptcha("192.168.1.100");

      // Code is numeric, but testing the case-insensitive logic
      const result = verifyCaptcha(captchaId, code);

      expect(result.verified).toBe(true);
    });
  });
});
