import { describe, it, expect, beforeEach } from "vitest";
import {
  validateHttpsUrl,
  isAllowedDomain,
  validateSecurityConfig,
  getSecurityConfigSummary,
  CERTIFICATE_PINS,
  TLS_CONFIG,
  SECURE_HTTP_CONFIG,
} from "@/lib/https-security";

describe("HTTPS/TLS 1.3 Security", () => {
  describe("validateHttpsUrl", () => {
    it("should accept valid HTTPS URLs", () => {
      expect(validateHttpsUrl("https://api.manus.im/endpoint")).toBe(true);
      expect(validateHttpsUrl("https://app-api.example.com/v1/users")).toBe(
        true
      );
    });

    it("should reject HTTP URLs", () => {
      expect(validateHttpsUrl("http://api.manus.im/endpoint")).toBe(false);
      expect(validateHttpsUrl("http://localhost:3000")).toBe(false);
    });

    it("should reject invalid URLs", () => {
      expect(validateHttpsUrl("not a url")).toBe(false);
      expect(validateHttpsUrl("")).toBe(false);
    });

    it("should handle URLs with ports", () => {
      expect(validateHttpsUrl("https://api.manus.im:443/endpoint")).toBe(true);
      expect(validateHttpsUrl("https://api.manus.im:8443/endpoint")).toBe(true);
    });

    it("should handle URLs with query parameters", () => {
      expect(validateHttpsUrl("https://api.manus.im/endpoint?key=value")).toBe(
        true
      );
    });
  });

  describe("isAllowedDomain", () => {
    it("should allow configured domains", () => {
      expect(isAllowedDomain("api.manus.im")).toBe(true);
      expect(isAllowedDomain("app-api.example.com")).toBe(true);
    });

    it("should reject unconfigured domains", () => {
      expect(isAllowedDomain("unknown.com")).toBe(false);
      expect(isAllowedDomain("localhost")).toBe(false);
    });
  });

  describe("validateSecurityConfig", () => {
    it("should validate TLS configuration", () => {
      expect(TLS_CONFIG.minVersion).toContain("1.3");
      expect(TLS_CONFIG.allowedVersions).toContain("TLSv1.3");
    });

    it("should enforce HTTPS", () => {
      expect(SECURE_HTTP_CONFIG.enforceHttps).toBe(true);
      expect(SECURE_HTTP_CONFIG.allowHttp).toBe(false);
    });

    it("should enable certificate pinning", () => {
      expect(SECURE_HTTP_CONFIG.enablePinning).toBe(true);
      expect(SECURE_HTTP_CONFIG.verifyCertificate).toBe(true);
    });

    it("should enable HSTS", () => {
      expect(TLS_CONFIG.enableHSTS).toBe(true);
      expect(SECURE_HTTP_CONFIG.enableOCSP).toBe(true);
    });

    it("should pass overall validation", () => {
      const result = validateSecurityConfig();
      expect(result).toBe(true);
    });
  });

  describe("Certificate Pinning Configuration", () => {
    it("should have certificate pins configured", () => {
      expect(Object.keys(CERTIFICATE_PINS).length).toBeGreaterThan(0);
    });

    it("should have public key hashes for Manus API", () => {
      const manusPins = CERTIFICATE_PINS["api.manus.im"];
      expect(manusPins).toBeDefined();
      expect(manusPins.publicKeyHashes.length).toBeGreaterThan(0);
      expect(manusPins.publicKeyHashes[0]).toMatch(/^sha256\//);
    });

    it("should have backup domains configured", () => {
      const manusPins = CERTIFICATE_PINS["api.manus.im"];
      expect(Array.isArray(manusPins.backupDomains)).toBe(true);
    });
  });

  describe("TLS Configuration", () => {
    it("should require TLS 1.3 as minimum", () => {
      expect(TLS_CONFIG.minVersion).toBe("TLSv1.3");
    });

    it("should only allow TLS 1.3", () => {
      expect(TLS_CONFIG.allowedVersions).toEqual(["TLSv1.3"]);
    });

    it("should have secure cipher suites", () => {
      expect(TLS_CONFIG.cipherSuites).toContain("TLS_AES_256_GCM_SHA384");
      expect(TLS_CONFIG.cipherSuites).toContain("TLS_CHACHA20_POLY1305_SHA256");
    });

    it("should enable HSTS with appropriate max age", () => {
      expect(TLS_CONFIG.enableHSTS).toBe(true);
      expect(TLS_CONFIG.hstsMaxAge).toBe(31536000); // 1 year
    });
  });

  describe("Security Configuration Summary", () => {
    it("should generate configuration summary", () => {
      const summary = getSecurityConfigSummary();
      expect(summary).toContain("HTTPS/TLS 1.3");
      expect(summary).toContain("TLSv1.3");
      expect(summary).toContain("Certificate Pinning");
    });

    it("should include all security settings in summary", () => {
      const summary = getSecurityConfigSummary();
      expect(summary).toContain("HSTS Enabled");
      expect(summary).toContain("Certificate Verification");
      expect(summary).toContain("OCSP Revocation Check");
    });
  });

  describe("HTTP Configuration", () => {
    it("should not allow HTTP", () => {
      expect(SECURE_HTTP_CONFIG.allowHttp).toBe(false);
    });

    it("should enforce HTTPS", () => {
      expect(SECURE_HTTP_CONFIG.enforceHttps).toBe(true);
    });

    it("should verify certificates", () => {
      expect(SECURE_HTTP_CONFIG.verifyCertificate).toBe(true);
    });

    it("should enable OCSP revocation check", () => {
      expect(SECURE_HTTP_CONFIG.enableOCSP).toBe(true);
    });
  });

  describe("Security Best Practices", () => {
    it("should enforce HTTPS for all requests", () => {
      const testUrls = [
        "https://api.manus.im/users",
        "https://app-api.example.com/orders",
      ];

      testUrls.forEach((url) => {
        expect(validateHttpsUrl(url)).toBe(true);
      });
    });

    it("should reject HTTP for all requests", () => {
      const testUrls = [
        "http://api.manus.im/users",
        "http://app-api.example.com/orders",
      ];

      testUrls.forEach((url) => {
        expect(validateHttpsUrl(url)).toBe(false);
      });
    });

    it("should have certificate pinning enabled", () => {
      expect(SECURE_HTTP_CONFIG.enablePinning).toBe(true);
    });

    it("should have HSTS enabled", () => {
      expect(TLS_CONFIG.enableHSTS).toBe(true);
    });
  });
});
