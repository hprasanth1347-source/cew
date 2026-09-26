import { describe, it } from "node:test";
import assert from "node:assert";

// Generate SID-YYYY-000001
function generateOrderNumber(sequence: number, year = 2026): string {
  const pad = String(sequence).padStart(6, "0");
  return `SID-${year}-${pad}`;
}

describe("SIDZIL Order Engine Tests", () => {
  it("Generates standardized SID-YYYY-000001 order numbers", () => {
    assert.strictEqual(generateOrderNumber(1, 2026), "SID-2026-000001");
    assert.strictEqual(generateOrderNumber(42, 2026), "SID-2026-000042");
    assert.strictEqual(generateOrderNumber(10543, 2026), "SID-2026-010543");
  });

  it("Idempotency cache prevents processing the exact same payment signature twice", () => {
    const processedSignatures = new Set<string>();

    const recordPayment = (sig: string) => {
      if (processedSignatures.has(sig)) {
        return { success: false, reason: "DUPLICATE_ORDER_ATTEMPT_IGNORED" };
      }
      processedSignatures.add(sig);
      return { success: true, orderId: "ord_123" };
    };

    const first = recordPayment("sig_abc_123");
    assert.strictEqual(first.success, true);

    const duplicate = recordPayment("sig_abc_123");
    assert.strictEqual(duplicate.success, false);
    assert.strictEqual(duplicate.reason, "DUPLICATE_ORDER_ATTEMPT_IGNORED");
  });
});
