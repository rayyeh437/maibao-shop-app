import { describe, it, expect } from "vitest";

describe("SendGrid Integration", () => {
  it("should have SendGrid API key configured", () => {
    const apiKey = process.env.SENDGRID_API_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).toMatch(/^SG\./);
  });

  it("should have SendGrid from email configured", () => {
    const fromEmail = process.env.SENDGRID_FROM_EMAIL;
    expect(fromEmail).toBeDefined();
    expect(fromEmail).toMatch(/@/);
  });

  it("should have valid email format", () => {
    const fromEmail = process.env.SENDGRID_FROM_EMAIL;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test(fromEmail || "")).toBe(true);
  });
});
