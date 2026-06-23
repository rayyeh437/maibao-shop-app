import { describe, it, expect } from "vitest";
import { SOCIAL_MEDIA_LINKS } from "../constants/const";

describe("Social Media Links", () => {
  it("should have all required social media links", () => {
    expect(SOCIAL_MEDIA_LINKS).toBeDefined();
    expect(SOCIAL_MEDIA_LINKS.instagram).toBeDefined();
    expect(SOCIAL_MEDIA_LINKS.facebook).toBeDefined();
    expect(SOCIAL_MEDIA_LINKS.threads).toBeDefined();
  });

  it("should have valid Instagram URL", () => {
    expect(SOCIAL_MEDIA_LINKS.instagram).toContain("instagram.com/simengco");
    expect(SOCIAL_MEDIA_LINKS.instagram).toMatch(/^https:\/\//);
  });

  it("should have valid Facebook URL", () => {
    expect(SOCIAL_MEDIA_LINKS.facebook).toContain("facebook.com");
    expect(SOCIAL_MEDIA_LINKS.facebook).toContain("61590990701683");
    expect(SOCIAL_MEDIA_LINKS.facebook).toMatch(/^https:\/\//);
  });

  it("should have valid Threads URL", () => {
    expect(SOCIAL_MEDIA_LINKS.threads).toContain("threads.com/@simengco");
    expect(SOCIAL_MEDIA_LINKS.threads).toMatch(/^https:\/\//);
  });

  it("should have all URLs as strings", () => {
    expect(typeof SOCIAL_MEDIA_LINKS.instagram).toBe("string");
    expect(typeof SOCIAL_MEDIA_LINKS.facebook).toBe("string");
    expect(typeof SOCIAL_MEDIA_LINKS.threads).toBe("string");
  });

  it("should have non-empty URLs", () => {
    expect(SOCIAL_MEDIA_LINKS.instagram.length).toBeGreaterThan(0);
    expect(SOCIAL_MEDIA_LINKS.facebook.length).toBeGreaterThan(0);
    expect(SOCIAL_MEDIA_LINKS.threads.length).toBeGreaterThan(0);
  });

  it("should be a const object", () => {
    // Verify it's an object with the expected keys
    const keys = Object.keys(SOCIAL_MEDIA_LINKS);
    expect(keys).toContain("instagram");
    expect(keys).toContain("facebook");
    expect(keys).toContain("threads");
  });
});
