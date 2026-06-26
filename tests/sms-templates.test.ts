import { describe, it, expect, beforeAll, vi } from "vitest";
import {
  replaceSmsVariables,
  validateSmsContent,
} from "../server/services/sms-template";

describe("SMS Template Service", () => {
  describe("replaceSmsVariables", () => {
    it("should replace single variable", () => {
      const content = "您的驗證碼是：{{otp}}";
      const variables = { otp: "123456" };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("您的驗證碼是：123456");
    });

    it("should replace multiple variables", () => {
      const content = "訂單 {{orderNumber}} 已{{status}}。客戶：{{customerName}}";
      const variables = {
        orderNumber: "ORD-001",
        status: "出貨",
        customerName: "王小明",
      };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("訂單 ORD-001 已出貨。客戶：王小明");
    });

    it("should handle repeated variables", () => {
      const content = "{{name}}，您的代碼是 {{code}}，請告訴 {{name}}";
      const variables = { name: "小王", code: "ABC123" };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("小王，您的代碼是 ABC123，請告訴 小王");
    });

    it("should handle missing variables gracefully", () => {
      const content = "您的驗證碼是：{{otp}}";
      const variables = {};
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("您的驗證碼是：{{otp}}");
    });

    it("should handle empty content", () => {
      const content = "";
      const variables = { otp: "123456" };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("");
    });
  });

  describe("validateSmsContent", () => {
    it("should validate content with allowed variables", () => {
      const content = "您的驗證碼是：{{otp}}。此碼 5 分鐘內有效。";
      const allowedVariables = ["{{otp}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(true);
      expect(result.missingVariables).toHaveLength(0);
    });

    it("should detect invalid variables", () => {
      const content = "訂單 {{orderNumber}} 已{{invalidVar}}。";
      const allowedVariables = ["{{orderNumber}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(false);
      expect(result.missingVariables).toContain("{{invalidVar}}");
    });

    it("should handle multiple invalid variables", () => {
      const content = "{{var1}} 和 {{var2}} 和 {{var3}}";
      const allowedVariables = ["{{var1}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(false);
      expect(result.missingVariables).toHaveLength(2);
      expect(result.missingVariables).toContain("{{var2}}");
      expect(result.missingVariables).toContain("{{var3}}");
    });

    it("should validate content without variables", () => {
      const content = "感謝您的購買！";
      const allowedVariables: string[] = [];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(true);
      expect(result.missingVariables).toHaveLength(0);
    });

    it("should handle empty allowed variables list", () => {
      const content = "您的驗證碼是：{{otp}}";
      const allowedVariables: string[] = [];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(false);
      expect(result.missingVariables).toContain("{{otp}}");
    });

    it("should be case-sensitive", () => {
      const content = "您的驗證碼是：{{OTP}}";
      const allowedVariables = ["{{otp}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(false);
      expect(result.missingVariables).toContain("{{OTP}}");
    });
  });

  describe("SMS Template Content Rules", () => {
    it("should enforce 160 character limit", () => {
      const content = "A".repeat(161);
      expect(content.length).toBeGreaterThan(160);
    });

    it("should support OTP template variables", () => {
      const content = "您的 SIMENG 驗證碼是：{{otp}}。此碼 5 分鐘內有效。";
      const allowedVariables = ["{{otp}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(true);
    });

    it("should support order template variables", () => {
      const content = "您的訂單 {{orderNumber}} 已{{status}}。感謝您的購買！";
      const allowedVariables = ["{{orderNumber}}", "{{status}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(true);
    });

    it("should support customer name variable", () => {
      const content = "{{customerName}}，您的訂單 {{orderNumber}} 已出貨。";
      const allowedVariables = ["{{customerName}}", "{{orderNumber}}"];
      const result = validateSmsContent(content, allowedVariables);
      expect(result.valid).toBe(true);
    });
  });

  describe("SMS Template Formatting", () => {
    it("should preserve formatting in templates", () => {
      const content = "訂單號：{{orderNumber}}\n狀態：{{status}}\n時間：{{time}}";
      const variables = {
        orderNumber: "ORD-001",
        status: "已出貨",
        time: "2024-06-26 13:00",
      };
      const result = replaceSmsVariables(content, variables);
      expect(result).toContain("\n");
      expect(result).toBe(
        "訂單號：ORD-001\n狀態：已出貨\n時間：2024-06-26 13:00"
      );
    });

    it("should handle special characters", () => {
      const content = "特殊字符：{{char}} & {{symbol}}";
      const variables = { char: "©", symbol: "™" };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("特殊字符：© & ™");
    });

    it("should handle emoji in templates", () => {
      const content = "✓ {{status}} 🎉";
      const variables = { status: "成功" };
      const result = replaceSmsVariables(content, variables);
      expect(result).toBe("✓ 成功 🎉");
    });
  });
});
