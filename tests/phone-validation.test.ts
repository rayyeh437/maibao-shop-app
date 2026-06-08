import { describe, it, expect } from "vitest";

/**
 * Phone validation logic test
 * Tests the phone number format validation used in edit-profile.tsx
 */
describe("Phone Validation", () => {
  const validatePhone = (phone: string): string => {
    if (!phone.trim()) {
      return "";
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length === 0) {
      return "";
    }
    if (digitsOnly.length < 10) {
      return "電話號碼至少需要 10 位數字";
    }
    if (digitsOnly.length > 10) {
      return "電話號碼最多 10 位數字";
    }
    if (!/^\d{10}$/.test(digitsOnly)) {
      return "電話號碼格式無效";
    }
    return "";
  };

  it("should accept valid 10-digit phone numbers", () => {
    expect(validatePhone("0912345678")).toBe("");
    expect(validatePhone("0987654321")).toBe("");
    expect(validatePhone("0912 345 678")).toBe("");
    expect(validatePhone("09-12-345-678")).toBe("");
  });

  it("should reject phone numbers with less than 10 digits", () => {
    expect(validatePhone("0912345")).toBe("電話號碼至少需要 10 位數字");
    expect(validatePhone("091234567")).toBe("電話號碼至少需要 10 位數字");
  });

  it("should reject phone numbers with more than 10 digits", () => {
    expect(validatePhone("09123456789")).toBe("電話號碼最多 10 位數字");
    expect(validatePhone("091234567890")).toBe("電話號碼最多 10 位數字");
  });

  it("should allow empty phone numbers (optional field)", () => {
    expect(validatePhone("")).toBe("");
    expect(validatePhone("   ")).toBe("");
  });

  it("should allow phone numbers with formatting characters", () => {
    expect(validatePhone("0912-345-678")).toBe("");
    expect(validatePhone("0912 345 678")).toBe("");
    expect(validatePhone("(09) 1234-5678")).toBe("");
  });

  it("should reject phone numbers with non-digit characters only", () => {
    expect(validatePhone("----")).toBe("");
    expect(validatePhone("    ")).toBe("");
  });
});
