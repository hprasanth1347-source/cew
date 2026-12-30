import test from "node:test";
import assert from "node:assert/strict";
import {
  buildVariantRestockMap,
  computeAbandonedCutoff,
  isEligibleAbandonedRazorpayOrder,
} from "../server/order-cleanup";

test("computeAbandonedCutoff subtracts clamped timeout minutes", () => {
  const now = new Date("2026-12-14T12:00:00.000Z");
  const cutoff30 = computeAbandonedCutoff(30, now);
  assert.equal(cutoff30.toISOString(), "2026-12-14T11:30:00.000Z");

  const cutoffMin = computeAbandonedCutoff(0, now);
  assert.equal(cutoffMin.toISOString(), "2026-12-14T11:59:00.000Z");
});

test("buildVariantRestockMap consolidates duplicate variant items and skips invalid rows", () => {
  const map = buildVariantRestockMap([
    { variantId: "var_1", quantity: 2 },
    { variantId: "var_2", quantity: 1 },
    { variantId: "var_1", quantity: 3 },
    { variantId: null, quantity: 4 },
    { variantId: "var_3", quantity: 0 },
  ]);

  assert.equal(map.size, 2);
  assert.equal(map.get("var_1"), 5);
  assert.equal(map.get("var_2"), 1);
});

test("isEligibleAbandonedRazorpayOrder matches only expired unpaid pending Razorpay orders", () => {
  const cutoff = new Date("2026-12-14T11:30:00.000Z");

  assert.equal(
    isEligibleAbandonedRazorpayOrder(
      {
        status: "PLACED",
        paymentStatus: "PENDING",
        createdAt: new Date("2026-12-14T11:10:00.000Z"),
        payments: [{ gateway: "RAZORPAY", status: "PENDING" }],
      },
      cutoff
    ),
    true
  );

  // Recent order within window is NOT expired
  assert.equal(
    isEligibleAbandonedRazorpayOrder(
      {
        status: "PLACED",
        paymentStatus: "PENDING",
        createdAt: new Date("2026-12-14T11:45:00.000Z"),
        payments: [{ gateway: "RAZORPAY", status: "PENDING" }],
      },
      cutoff
    ),
    false
  );

  // Order with settled payment is NOT expired
  assert.equal(
    isEligibleAbandonedRazorpayOrder(
      {
        status: "PLACED",
        paymentStatus: "PENDING",
        createdAt: new Date("2026-12-14T11:00:00.000Z"),
        payments: [
          { gateway: "RAZORPAY", status: "PENDING" },
          { gateway: "RAZORPAY", status: "SUCCESS" },
        ],
      },
      cutoff
    ),
    false
  );

  // COD order is NOT expired by Razorpay cleanup
  assert.equal(
    isEligibleAbandonedRazorpayOrder(
      {
        status: "CONFIRMED",
        paymentStatus: "PENDING",
        createdAt: new Date("2026-12-14T11:00:00.000Z"),
        payments: [{ gateway: "COD", status: "PENDING" }],
      },
      cutoff
    ),
    false
  );
});
