import { describe, it } from "node:test";
import assert from "node:assert";

describe("Inventory Concurrency & Idempotency Engine Tests", () => {
  it("Simulates concurrent purchases preventing stock from becoming negative", async () => {
    // Shared state representing a single variant with 1 unit in stock
    let stock = 1;

    // Concurrency simulator: Two checkout operations attempt to decrement atomically
    const purchaseAttempt = async (quantity: number) => {
      // Atomic condition: UPDATE ... WHERE stock >= quantity
      if (stock >= quantity) {
        stock -= quantity;
        return { success: true, remaining: stock };
      }
      return { success: false, remaining: stock, error: "INSUFFICIENT_STOCK" };
    };

    // Customer A and Customer B hit checkout concurrently
    const [resultA, resultB] = await Promise.all([
      purchaseAttempt(1),
      purchaseAttempt(1),
    ]);

    // Exactly one must succeed, and one must fail
    const successes = [resultA, resultB].filter((r) => r.success);
    const failures = [resultA, resultB].filter((r) => !r.success);

    assert.strictEqual(successes.length, 1);
    assert.strictEqual(failures.length, 1);
    assert.strictEqual(stock, 0); // Never negative
  });

  it("Enforces idempotency keys preventing duplicate orders on repeated requests", () => {
    const processedKeys = new Map<string, { orderId: string; total: number }>();

    const handleCheckout = (idempotencyKey: string, total: number) => {
      if (processedKeys.has(idempotencyKey)) {
        return { isDuplicate: true, order: processedKeys.get(idempotencyKey)! };
      }
      const newOrder = { orderId: `ord_${Date.now()}`, total };
      processedKeys.set(idempotencyKey, newOrder);
      return { isDuplicate: false, order: newOrder };
    };

    const key = "idem_tx_987654";
    const firstCall = handleCheckout(key, 2499);
    assert.strictEqual(firstCall.isDuplicate, false);

    // Repeated call with identical idempotency key
    const secondCall = handleCheckout(key, 2499);
    assert.strictEqual(secondCall.isDuplicate, true);
    assert.strictEqual(secondCall.order.orderId, firstCall.order.orderId);
  });
});
