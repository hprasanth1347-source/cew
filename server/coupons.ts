import { prisma } from "@/lib/prisma";

export interface CouponValidationResult {
  valid: boolean;
  message?: string;
  discountAmount?: number;
  coupon?: {
    id: string;
    code: string;
    type: string;
    value: number;
  };
}

export async function validateCoupon(
  code: string,
  subtotal: number,
  userId?: string
): Promise<CouponValidationResult> {
  const normalizedCode = code.trim().toUpperCase();

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalizedCode },
  });

  if (!coupon || !coupon.isActive) {
    return { valid: false, message: "Invalid or inactive coupon code." };
  }

  // Check expiration
  if (coupon.expiresAt && new Date() > coupon.expiresAt) {
    return { valid: false, message: "This coupon has expired." };
  }

  // Check total usage limit
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, message: "Coupon usage limit has been reached." };
  }

  // Check minimum order amount
  if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString("en-IN")} required for this coupon.`,
    };
  }

  // Check per-user limit
  if (userId && coupon.perUserLimit) {
    const userUsages = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId },
    });

    if (userUsages >= coupon.perUserLimit) {
      return { valid: false, message: "You have already used this coupon maximum times." };
    }
  }

  // Calculate discount amount (clamped to [0, subtotal])
  let discountAmount = 0;
  if (coupon.type === "PERCENTAGE") {
    discountAmount = (subtotal * coupon.value) / 100;
    if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    // FIXED
    discountAmount = Math.min(coupon.value, subtotal);
  }

  const clampedDiscount = Math.min(Math.max(0, Math.round(discountAmount)), subtotal);

  return {
    valid: true,
    discountAmount: clampedDiscount,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
    },
  };
}
