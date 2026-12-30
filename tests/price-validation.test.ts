import { describe, it } from "node:test";
import assert from "node:assert";
import { calculateCartTotals } from "../server/cart";
import { createOrder } from "../server/orders";

describe("Server-Side Price Validation Engine Tests", () => {
  it("Rejects empty or non-positive item quantities in createOrder", async () => {
    await assert.rejects(
      async () => {
        await createOrder({
          customerName: "Test Buyer",
          customerEmail: "buyer@example.com",
          customerPhone: "9876543210",
          shippingAddress: { addressLine1: "123 Street", city: "Mumbai", state: "MH", postalCode: "400001" },
          items: [],
        });
      },
      /at least one item/i
    );

    await assert.rejects(
      async () => {
        await createOrder({
          customerName: "Test Buyer",
          customerEmail: "buyer@example.com",
          customerPhone: "9876543210",
          shippingAddress: { addressLine1: "123 Street", city: "Mumbai", state: "MH", postalCode: "400001" },
          items: [{ variantId: "nonexistent_var", quantity: -2 }],
        });
      },
      /Invalid item quantity/i
    );
  });

  it("Never lets applied discount exceed subtotal or produce negative total", () => {
    const result = calculateCartTotals(
      [
        {
          id: "ci_1",
          variantId: "v_1",
          quantity: 1,
          variant: {
            price: 999,
            size: "M",
            color: "Black",
            sku: "SKU-1",
            stock: 5,
            product: { name: "Tee", slug: "tee", images: [{ url: "/img.jpg" }] },
          },
        },
      ],
      99999
    );

    assert.strictEqual(result.subtotal, 999);
    assert.strictEqual(result.discount, 999);
    assert.strictEqual(result.shipping, 99);
    assert.strictEqual(result.total, 99);
  });
});
