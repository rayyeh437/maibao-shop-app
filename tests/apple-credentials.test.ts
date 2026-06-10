import { describe, it, expect } from "vitest";

describe("Apple Developer Credentials", () => {
  it("should have APPLE_ID set as email", () => {
    const appleId = process.env.APPLE_ID;
    expect(appleId).toBeDefined();
    expect(appleId).not.toBe("");
    expect(appleId).toContain("@");
  });

  it("should have APPLE_APP_SPECIFIC_PASSWORD set", () => {
    const password = process.env.APPLE_APP_SPECIFIC_PASSWORD;
    expect(password).toBeDefined();
    expect(password).not.toBe("");
    expect(password).toMatch(/^[a-z]{4}-[a-z]{4}-[a-z]{4}-[a-z]{4}$/);
  });

  it("should have APPLE_APP_ID set as numeric ID", () => {
    const appId = process.env.APPLE_APP_ID;
    expect(appId).toBeDefined();
    expect(appId).not.toBe("");
    expect(appId).toMatch(/^\d+$/);
  });

  it("should have APPLE_TEAM_ID set as 10-char alphanumeric", () => {
    const teamId = process.env.APPLE_TEAM_ID;
    expect(teamId).toBeDefined();
    expect(teamId).not.toBe("");
    expect(teamId).toMatch(/^[A-Z0-9]{10}$/);
  });
});
