import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  recordIpRequest,
  setCaptchaIdForIp,
  markCaptchaAsVerified,
  isCaptchaRequiredForIp,
  getIpTrackerInfo,
  clearIpTracker,
  clearAllTrackers,
  setCaptchaTrackerConfig,
  getCaptchaTrackerConfig,
  getTrackerStats,
} from "../server/services/captcha-tracker";

describe("CAPTCHA Tracker Service", () => {
  beforeEach(() => {
    clearAllTrackers();
    setCaptchaTrackerConfig({
      ipThreshold: 3,
      trackingWindow: 60 * 60 * 1000,
      resetAfterVerification: true,
    });
  });

  afterEach(() => {
    clearAllTrackers();
  });

  describe("IP Request Recording", () => {
    it("should record first request from new IP", () => {
      const result = recordIpRequest("192.168.1.100");

      expect(result.captchaRequired).toBe(false);
      expect(result.requestCount).toBe(1);
      expect(result.remaining).toBe(2); // threshold is 3
    });

    it("should increment request count", () => {
      recordIpRequest("192.168.1.100");
      const result2 = recordIpRequest("192.168.1.100");

      expect(result2.requestCount).toBe(2);
      expect(result2.remaining).toBe(1);
    });

    it("should require CAPTCHA after threshold", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      const result4 = recordIpRequest("192.168.1.100");

      expect(result4.captchaRequired).toBe(true);
      expect(result4.requestCount).toBe(4);
    });

    it("should track different IPs independently", () => {
      const result1 = recordIpRequest("192.168.1.100");
      const result2 = recordIpRequest("192.168.1.101");

      expect(result1.requestCount).toBe(1);
      expect(result2.requestCount).toBe(1);
    });
  });

  describe("CAPTCHA ID Management", () => {
    it("should set CAPTCHA ID for IP", () => {
      recordIpRequest("192.168.1.100");
      setCaptchaIdForIp("192.168.1.100", "captcha_123");

      const info = getIpTrackerInfo("192.168.1.100");

      expect(info?.lastCaptchaId).toBe("captcha_123");
    });

    it("should handle non-existent IP when setting CAPTCHA ID", () => {
      // Should not throw error
      setCaptchaIdForIp("192.168.1.100", "captcha_123");

      const info = getIpTrackerInfo("192.168.1.100");

      expect(info).toBeNull();
    });
  });

  describe("CAPTCHA Verification", () => {
    it("should mark CAPTCHA as verified", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(false); // Not yet at threshold

      recordIpRequest("192.168.1.100");

      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(true);

      markCaptchaAsVerified("192.168.1.100");

      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(false);
    });

    it("should reset request count after verification", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      markCaptchaAsVerified("192.168.1.100");

      const info = getIpTrackerInfo("192.168.1.100");

      expect(info?.requestCount).toBe(0);
      expect(info?.captchaVerified).toBe(true);
    });

    it("should not reset if resetAfterVerification is false", () => {
      setCaptchaTrackerConfig({
        ipThreshold: 3,
        trackingWindow: 60 * 60 * 1000,
        resetAfterVerification: false,
      });

      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      markCaptchaAsVerified("192.168.1.100");

      const info = getIpTrackerInfo("192.168.1.100");

      expect(info?.requestCount).toBe(4);
      expect(info?.captchaVerified).toBe(true);
    });
  });

  describe("CAPTCHA Requirement Checking", () => {
    it("should return false for IP below threshold", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(false);
    });

    it("should return true for IP above threshold", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(true);
    });

    it("should return false for non-existent IP", () => {
      expect(isCaptchaRequiredForIp("192.168.1.100")).toBe(false);
    });
  });

  describe("Tracker Information", () => {
    it("should get IP tracker info", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      const info = getIpTrackerInfo("192.168.1.100");

      expect(info).not.toBeNull();
      expect(info?.requestCount).toBe(2);
      expect(info?.captchaRequired).toBe(false);
      expect(info?.captchaVerified).toBe(false);
    });

    it("should return null for non-existent IP", () => {
      const info = getIpTrackerInfo("192.168.1.100");

      expect(info).toBeNull();
    });
  });

  describe("Tracker Management", () => {
    it("should clear specific IP tracker", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.101");

      clearIpTracker("192.168.1.100");

      expect(getIpTrackerInfo("192.168.1.100")).toBeNull();
      expect(getIpTrackerInfo("192.168.1.101")).not.toBeNull();
    });

    it("should clear all trackers", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.101");

      clearAllTrackers();

      expect(getIpTrackerInfo("192.168.1.100")).toBeNull();
      expect(getIpTrackerInfo("192.168.1.101")).toBeNull();
    });
  });

  describe("Configuration", () => {
    it("should get default configuration", () => {
      clearAllTrackers();
      const config = getCaptchaTrackerConfig();

      expect(config.ipThreshold).toBe(3);
      expect(config.trackingWindow).toBe(60 * 60 * 1000);
      expect(config.resetAfterVerification).toBe(true);
    });

    it("should set custom configuration", () => {
      setCaptchaTrackerConfig({
        ipThreshold: 5,
        trackingWindow: 30 * 60 * 1000,
        resetAfterVerification: false,
      });

      const config = getCaptchaTrackerConfig();

      expect(config.ipThreshold).toBe(5);
      expect(config.trackingWindow).toBe(30 * 60 * 1000);
      expect(config.resetAfterVerification).toBe(false);
    });
  });

  describe("Statistics", () => {
    it("should track statistics", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      recordIpRequest("192.168.1.101");
      recordIpRequest("192.168.1.101");

      const stats = getTrackerStats();

      expect(stats.totalTrackedIps).toBe(2);
      expect(stats.ipsRequiringCaptcha).toBe(1); // 192.168.1.100
      expect(stats.ipsWithVerifiedCaptcha).toBe(0);
    });

    it("should update statistics after verification", () => {
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      markCaptchaAsVerified("192.168.1.100");

      const stats = getTrackerStats();

      expect(stats.ipsRequiringCaptcha).toBe(0);
      expect(stats.ipsWithVerifiedCaptcha).toBe(1);
    });
  });

  describe("Tracking Window Expiry", () => {
    it("should reset tracking after window expires", async () => {
      setCaptchaTrackerConfig({
        ipThreshold: 3,
        trackingWindow: 100, // 100ms
        resetAfterVerification: true,
      });

      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");
      recordIpRequest("192.168.1.100");

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150));

      const result = recordIpRequest("192.168.1.100");

      expect(result.requestCount).toBe(1);
      expect(result.remaining).toBe(2);
    });
  });
});
