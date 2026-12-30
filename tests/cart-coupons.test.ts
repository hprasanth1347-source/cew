import { describe, it } from "node:test";
import assert from "node:assert";
import { calculateCartTotals } from "../server/cart";

describe("Cart Totals, Coupon Caps & Free Shipping Engine Tests", () => {
  const dummyItems = [
    {
      id: "item_1",
      variantId: "var_1",
      quantity: 2,
      variant: {
        price: 1200,
        size: "M",
        color: "Espresso",
        sku: "HD-ESP-M",
        stock: 10,
        product: {
          name: "Signature Oversized Hoodie",
          slug: "signature-oversized-hoodie",
          images: [{ url: "https://example.com/hoodie.jpg" }],
        },
      },
    },
    {
      id: "item_2",
      variantId: "var_2",
      quantity: 1,
      variant: {
        price: 800,
        size: "L",
        color: "Taupe",
        sku: "TS-TAU-L",
        stock: 5,
        product: {
          name: "Minimalist Heavyweight Tee",
          slug: "minimalist-heavyweight-tee",
          images: [{ url: "https://example.com/tee.jpg" }],
        },
      },
    },
  ];

  it("Accurately sums item subtotals and quantities", () => {
    // 2 * 1200 + 1 * 800 = 3200
    const result = calculateCartTotals(dummyItems, 0);
    assert.strictEqual(result.subtotal, 3200);
    assert.strictEqual(result.itemCount, 3);
  });

  it("Applies free shipping when subtotal exceeds threshold ₹1499", () => {
    const result = calculateCartTotals(dummyItems, 0);
    assert.strictEqual(result.subtotal, 3200);
    assert.strictEqual(result.shipping, 0);
    assert.strictEqual(result.freeShippingShortfall, 0);
    assert.strictEqual(result.total, 3200);
  });

  it("Charges standard shipping ₹99 when below free shipping threshold", () => {
    const smallCart = [
      {
        id: "item_small",
        variantId: "var_small",
        quantity: 1,
        variant: {
          price: 800,
          size: "S",
          color: "Cream",
          sku: "TS-CRM-S",
          stock: 4,
          product: {
            name: "Classic Tee",
            slug: "classic-tee",
            images: [{ url: "https://example.com/tee.jpg" }],
          },
        },
      },
    ];

    const result = calculateCartTotals(smallCart, 0);
    assert.strictEqual(result.subtotal, 800);
    assert.strictEqual(result.shipping, 99);
    assert.strictEqual(result.freeShippingShortfall, 1499 - 800);
    assert.strictEqual(result.total, 800 + 99);
  });

  it("Limits coupon discount to the subtotal amount", () => {
    // Subtotal is 3200, discount requested 5000 -> clamped to 3200
    const result = calculateCartTotals(dummyItems, 5000);
    assert.strictEqual(result.discount, 3200);
    assert.strictEqual(result.total, 0);
  });
});
