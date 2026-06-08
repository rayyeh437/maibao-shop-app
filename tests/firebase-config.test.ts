import { describe, it, expect } from "vitest";

describe("Firebase Configuration", () => {
  it("should have Firebase API key configured", () => {
    const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).toMatch(/^AIzaSy/);
  });

  it("should have Firebase Auth Domain configured", () => {
    const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
    expect(authDomain).toBeDefined();
    expect(authDomain).toMatch(/\.firebaseapp\.com$/);
  });

  it("should have Firebase Project ID configured", () => {
    const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
    expect(projectId).toBeDefined();
    expect(projectId).toBe("simeng-app");
  });

  it("should have Firebase Storage Bucket configured", () => {
    const storageBucket = process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET;
    expect(storageBucket).toBeDefined();
    expect(storageBucket).toMatch(/\.firebasestorage\.app$/);
  });

  it("should have Firebase Messaging Sender ID configured", () => {
    const messagingSenderId = process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
    expect(messagingSenderId).toBeDefined();
    expect(messagingSenderId).toMatch(/^\d+$/);
  });

  it("should have Firebase App ID configured", () => {
    const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
    expect(appId).toBeDefined();
    expect(appId).toMatch(/^1:\d+:web:/);
  });

  it("should have Firebase Measurement ID configured", () => {
    const measurementId = process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID;
    expect(measurementId).toBeDefined();
    expect(measurementId).toMatch(/^G-/);
  });
});
