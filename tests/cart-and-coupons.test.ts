import { describe, it } from "node:test";
import assert from "node:assert";

// Server-side calculation logic verification
function calculateOrderDiscount(subtotal: number, coupon: { type: "PERCENTAGE" | "FIXED"; value: number; maxDiscount?: number; minOrder?: number }) {
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    throw new Error(`Minimum order of ₹${coupon.minOrder} required.`);
  }

  let discount = 0;
  if (coupon.type === "PERCENTAGE") {
    discount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount) {
      discount = Math.min(discount, coupon.maxDiscount);
    }
  } else {
    discount = Math.min(coupon.value, subtotal);
  }

  return discount;
}

function calculateShipping(subtotalAfterDiscount: number, freeShippingThreshold = 1999, flatRate = 99) {
  return subtotalAfterDiscount >= freeShippingThreshold ? 0 : flatRate;
}

describe("SIDZIL E-Commerce Engine Tests", () => {
  it("Percentage coupon calculates correct discount", () => {
    const subtotal = 2000;
    const discount = calculateOrderDiscount(subtotal, { type: "PERCENTAGE", value: 10 });
    assert.strictEqual(discount, 200);
  });

  it("Percentage coupon strictly respects max discount cap", () => {
    const subtotal = 10000;
    const discount = calculateOrderDiscount(subtotal, { type: "PERCENTAGE", value: 20, maxDiscount: 500 });
    assert.strictEqual(discount, 500);
  });

  it("Fixed coupon applies exact rupee deduction", () => {
    const subtotal = 3000;
    const discount = calculateOrderDiscount(subtotal, { type: "FIXED", value: 200 });
    assert.strictEqual(discount, 200);
  });

  it("Coupon rejects if minimum order is not met", () => {
    assert.throws(() => {
      calculateOrderDiscount(800, { type: "PERCENTAGE", value: 10, minOrder: 999 });
    }, /Minimum order/);
  });

  it("Shipping is free above ₹1999 threshold", () => {
    const shipping = calculateShipping(2499);
    assert.strictEqual(shipping, 0);
  });

  it("Shipping charges flat ₹99 below ₹1999 threshold", () => {
    const shipping = calculateShipping(1499);
    assert.strictEqual(shipping, 99);
  });
});
