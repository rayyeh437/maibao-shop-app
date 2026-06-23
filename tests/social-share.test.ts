import { describe, it, expect } from "vitest";
import {
  generateInstagramShareText,
  generateFacebookShareText,
  generateThreadsShareText,
  generateWhatsAppShareText,
  getProductShareUrl,
  getFacebookShareUrl,
  getWhatsAppShareUrl,
  SHARE_OPTIONS,
  type ShareableProduct,
} from "../lib/social-share";

const mockProduct: ShareableProduct = {
  id: "1",
  name: "限定版精靈寶可夢卡牌盒",
  price: 1299,
  description: "這是一個限定版的精靈寶可夢卡牌收藏盒",
};

describe("Social Share Service", () => {
  describe("Share Text Generation", () => {
    it("should generate Instagram share text", () => {
      const text = generateInstagramShareText(mockProduct);
      expect(text).toContain(mockProduct.name);
      expect(text).toContain("NT$1,299");
      expect(text).toContain("#SIMENG");
      expect(text).toContain("#寶可夢");
    });

    it("should generate Facebook share text", () => {
      const text = generateFacebookShareText(mockProduct);
      expect(text).toContain(mockProduct.name);
      expect(text).toContain("NT$1,299");
      expect(text).toContain("SIMENG");
    });

    it("should generate Threads share text", () => {
      const text = generateThreadsShareText(mockProduct);
      expect(text).toContain(mockProduct.name);
      expect(text).toContain("NT$1,299");
      expect(text).toContain("SIMENG");
    });

    it("should generate WhatsApp share text with URL", () => {
      const text = generateWhatsAppShareText(mockProduct);
      expect(text).toContain(mockProduct.name);
      expect(text).toContain("NT$1,299");
      expect(text).toContain("https://simeng.shop/product/");
    });
  });

  describe("URL Generation", () => {
    it("should generate product share URL", () => {
      const url = getProductShareUrl(mockProduct.id);
      expect(url).toContain("simeng.shop/product/1");
      expect(url).toMatch(/^https:\/\//);
    });

    it("should generate Facebook share URL with encoded parameters", () => {
      const url = getFacebookShareUrl(mockProduct);
      expect(url).toContain("facebook.com/sharer/sharer.php");
      expect(url).toContain("u=");
      expect(url).toContain("quote=");
    });

    it("should generate WhatsApp share URL", () => {
      const url = getWhatsAppShareUrl(mockProduct);
      expect(url).toContain("wa.me");
      expect(url).toContain("text=");
    });
  });

  describe("Share Options", () => {
    it("should have all required share options", () => {
      expect(SHARE_OPTIONS.length).toBeGreaterThan(0);
      const optionIds = SHARE_OPTIONS.map((opt) => opt.id);
      expect(optionIds).toContain("instagram");
      expect(optionIds).toContain("facebook");
      expect(optionIds).toContain("threads");
      expect(optionIds).toContain("whatsapp");
    });

    it("should have valid share option structure", () => {
      SHARE_OPTIONS.forEach((option) => {
        expect(option.id).toBeDefined();
        expect(option.name).toBeDefined();
        expect(option.icon).toBeDefined();
        expect(option.color).toBeDefined();
        expect(typeof option.getUrl).toBe("function");
      });
    });

    it("should have valid color codes", () => {
      SHARE_OPTIONS.forEach((option) => {
        expect(option.color).toMatch(/^#[0-9A-F]{6}$/i);
      });
    });

    it("should generate URLs for all share options", () => {
      SHARE_OPTIONS.forEach((option) => {
        const url = option.getUrl(mockProduct);
        expect(url).toBeDefined();
        expect(typeof url).toBe("string");
        expect(url.length).toBeGreaterThan(0);
      });
    });
  });

  describe("Price Formatting", () => {
    it("should format prices with commas", () => {
      const text = generateInstagramShareText(mockProduct);
      expect(text).toContain("NT$1,299");
    });

    it("should handle large prices", () => {
      const expensiveProduct: ShareableProduct = {
        ...mockProduct,
        price: 99999,
      };
      const text = generateFacebookShareText(expensiveProduct);
      expect(text).toContain("NT$99,999");
    });
  });

  describe("Edge Cases", () => {
    it("should handle products with special characters in name", () => {
      const specialProduct: ShareableProduct = {
        ...mockProduct,
        name: "寶可夢 & 精靈 \"限定版\"",
      };
      const text = generateInstagramShareText(specialProduct);
      expect(text).toContain(specialProduct.name);
    });

    it("should handle long descriptions", () => {
      const longProduct: ShareableProduct = {
        ...mockProduct,
        description: "A".repeat(500),
      };
      const text = generateFacebookShareText(longProduct);
      expect(text).toContain(longProduct.description);
    });
  });
});
