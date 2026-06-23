/**
 * Utility functions for handling referral links and codes
 */

/**
 * Extract referral code from URL search parameters
 * Supports both web and deep link formats
 */
export function extractReferralCodeFromUrl(url?: string): string | null {
  if (!url) return null;

  try {
    // Handle web URLs (e.g., https://app.example.com/register?ref=SM482037)
    if (url.includes("?")) {
      const urlObj = new URL(url);
      const ref = urlObj.searchParams.get("ref");
      if (ref) return ref.toUpperCase();
    }

    // Handle deep links (e.g., app://register?ref=SM482037)
    if (url.includes("?ref=")) {
      const match = url.match(/\?ref=([^&]+)/);
      if (match && match[1]) return match[1].toUpperCase();
    }

    // Handle fragment-based URLs (e.g., app://register#ref=SM482037)
    if (url.includes("#ref=")) {
      const match = url.match(/#ref=([^&]+)/);
      if (match && match[1]) return match[1].toUpperCase();
    }
  } catch (error) {
    console.warn("[ReferralUtils] Error parsing URL:", error);
  }

  return null;
}

/**
 * Get referral code from current route
 * Works with expo-router
 */
export function getReferralCodeFromRoute(routeParams?: Record<string, any>): string | null {
  if (!routeParams) return null;

  const ref = routeParams.ref || routeParams.referral || routeParams.referralCode;
  if (ref && typeof ref === "string") {
    return ref.toUpperCase();
  }

  return null;
}

/**
 * Validate referral code format
 * Referral codes should be member codes like SM482037
 */
export function isValidReferralCode(code: string): boolean {
  if (!code || typeof code !== "string") return false;

  // Member code format: 2 letters + 6 digits (e.g., SM482037)
  const memberCodeRegex = /^[A-Z]{2}\d{6}$/;
  return memberCodeRegex.test(code.toUpperCase());
}

/**
 * Format referral code to uppercase
 */
export function formatReferralCode(code: string): string {
  return code.toUpperCase().trim();
}

/**
 * Generate referral link with code
 */
export function generateReferralLinkWithCode(baseUrl: string, referralCode: string): string {
  const url = new URL(baseUrl);
  url.searchParams.set("ref", referralCode);
  return url.toString();
}
