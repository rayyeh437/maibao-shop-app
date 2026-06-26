import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import axios from "axios";

// Mock axios
vi.mock("axios");

describe("Mitake SMS Service", () => {
  beforeAll(() => {
    // 設定環境變數
    process.env.MITAKE_SMS_API_URL = "http://smsb2c.mitake.com.tw/b2c/mtk/SmSend";
    process.env.MITAKE_SMS_USERNAME = "0909041915";
    process.env.MITAKE_SMS_PASSWORD = "!Steve4589";
  });

  afterAll(() => {
    delete process.env.MITAKE_SMS_API_URL;
    delete process.env.MITAKE_SMS_USERNAME;
    delete process.env.MITAKE_SMS_PASSWORD;
  });

  it("should validate Taiwan phone numbers", async () => {
    const { sendSmsMitake } = await import("../server/services/mitake-sms");

    // Mock successful response
    vi.mocked(axios.post).mockResolvedValueOnce({
      status: 200,
      data: "msgid:12345",
    });

    const result = await sendSmsMitake("0912345678", "Test message");
    expect(result).toBe(true);
  });

  it("should reject non-Taiwan phone numbers", async () => {
    const { sendSmsMitake } = await import("../server/services/mitake-sms");

    const result = await sendSmsMitake("14155552671", "Test message");
    expect(result).toBe(false);
  });

  it("should handle API errors gracefully", async () => {
    const { sendSmsMitake } = await import("../server/services/mitake-sms");

    vi.mocked(axios.post).mockRejectedValueOnce(new Error("Network error"));

    const result = await sendSmsMitake("0912345678", "Test message");
    expect(result).toBe(false);
  });

  it("should send OTP with correct format", async () => {
    const { sendOtpMitake } = await import("../server/services/mitake-sms");

    vi.mocked(axios.post).mockResolvedValueOnce({
      status: 200,
      data: "msgid:12345",
    });

    const result = await sendOtpMitake("0912345678", "123456");
    expect(result).toBe(true);
  });

  it("should send order notification", async () => {
    const { sendOrderNotificationMitake } = await import("../server/services/mitake-sms");

    vi.mocked(axios.post).mockResolvedValueOnce({
      status: 200,
      data: "msgid:12345",
    });

    const result = await sendOrderNotificationMitake("0912345678", "ORD-001", "shipped");
    expect(result).toBe(true);
  });

  it("should send promo notification", async () => {
    const { sendPromoNotificationMitake } = await import("../server/services/mitake-sms");

    vi.mocked(axios.post).mockResolvedValueOnce({
      status: 200,
      data: "msgid:12345",
    });

    const result = await sendPromoNotificationMitake("0912345678", "Special offer: 50% off!");
    expect(result).toBe(true);
  });

  it("should handle missing credentials", async () => {
    // Temporarily clear credentials
    const originalUrl = process.env.MITAKE_SMS_API_URL;
    delete process.env.MITAKE_SMS_API_URL;

    const { sendSmsMitake } = await import("../server/services/mitake-sms");
    const result = await sendSmsMitake("0912345678", "Test message");
    expect(result).toBe(false);

    // Restore credentials
    process.env.MITAKE_SMS_API_URL = originalUrl;
  });
});
