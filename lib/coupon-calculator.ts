/**
 * Coupon discount calculation utilities
 */

export interface CouponDiscount {
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  couponCode: string;
  couponName: string;
}

export interface AppCoupon {
  id: number;
  code: string;
  name: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  platform: "app" | "sanchu";
  maxUses: number;
  usedCount: number;
  expiryDate: Date;
}

/**
 * Calculate discount for a given coupon and price
 */
export function calculateDiscount(
  coupon: AppCoupon,
  originalPrice: number
): CouponDiscount {
  let discountAmount = 0;

  if (coupon.discountType === "percentage") {
    discountAmount = (originalPrice * coupon.discountValue) / 100;
  } else {
    discountAmount = coupon.discountValue;
  }

  // Ensure discount doesn't exceed original price
  discountAmount = Math.min(discountAmount, originalPrice);

  return {
    originalPrice,
    discountAmount,
    finalPrice: Math.max(0, originalPrice - discountAmount),
    couponCode: coupon.code,
    couponName: coupon.name,
  };
}

/**
 * Format discount display text
 */
export function formatDiscountDisplay(coupon: AppCoupon): string {
  if (coupon.discountType === "percentage") {
    return `${coupon.discountValue}% 折扣`;
  } else {
    return `NT$${coupon.discountValue} 折扣`;
  }
}

/**
 * Check if coupon is valid for use
 */
export function isCouponValid(coupon: AppCoupon): boolean {
  const now = new Date();
  const expiryDate = new Date(coupon.expiryDate);

  return (
    coupon.usedCount < coupon.maxUses &&
    expiryDate > now
  );
}

/**
 * Get coupon status message
 */
export function getCouponStatusMessage(coupon: AppCoupon): string {
  const now = new Date();
  const expiryDate = new Date(coupon.expiryDate);

  if (expiryDate <= now) {
    return "已過期";
  }

  if (coupon.usedCount >= coupon.maxUses) {
    return "已用盡";
  }

  const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft <= 7) {
    return `即將過期 (${daysLeft} 天)`;
  }

  return "可使用";
}
