import { describe, it } from "node:test";
import assert from "node:assert";
import crypto from "crypto";
import {
  verifyRazorpaySignature,
  verifyWebhookSignature,
  getRazorpayKeySecret,
  getRazorpayWebhookSecret,
} from "../server/payments";

process.env.RAZORPAY_KEY_SECRET = "unit_test_razorpay_secret_key_32chars";
process.env.RAZORPAY_WEBHOOK_SECRET = "unit_test_webhook_secret_key_32chars";

describe("Razorpay Payment Security & Webhook Cryptography Tests", () => {
  it("Validates legitimate HMAC-SHA256 payment signature", () => {
    const orderIdRef = "order_EKfNOAGSuDadeZ";
    const paymentId = "pay_29QQoUBi66xm2f";
    const secret = getRazorpayKeySecret();

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${orderIdRef}|${paymentId}`)
      .digest("hex");

    const isValid = verifyRazorpaySignature(orderIdRef, paymentId, expectedSignature);
    assert.strictEqual(isValid, true);
  });

  it("Rejects tampered payment IDs and forged signatures", () => {
    const orderIdRef = "order_EKfNOAGSuDadeZ";
    const paymentId = "pay_29QQoUBi66xm2f";
    const forgedSignature = "0000000000000000000000000000000000000000000000000000000000000000";

    const isValid = verifyRazorpaySignature(orderIdRef, paymentId, forgedSignature);
    assert.strictEqual(isValid, false);

    // Tampered order ID
    const secret = getRazorpayKeySecret();
    const signatureForOrderA = crypto
      .createHmac("sha256", secret)
      .update(`order_A|${paymentId}`)
      .digest("hex");

    const isTamperedValid = verifyRazorpaySignature("order_B", paymentId, signatureForOrderA);
    assert.strictEqual(isTamperedValid, false);
  });

  it("Validates authentic Razorpay webhook HMAC signature", () => {
    const webhookPayload = JSON.stringify({
      entity: "event",
      event: "payment.captured",
      contains: ["payment"],
      payload: {
        payment: {
          entity: {
            id: "pay_test123",
            amount: 299900,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });

    const webhookSecret = getRazorpayWebhookSecret();
    const validSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(webhookPayload)
      .digest("hex");

    assert.strictEqual(verifyWebhookSignature(webhookPayload, validSignature), true);
    assert.strictEqual(verifyWebhookSignature(webhookPayload, "invalid_sig"), false);
  });

  it("Timing-safe comparison rejects different length signatures without throwing", () => {
    assert.strictEqual(verifyRazorpaySignature("order_1", "pay_1", "short"), false);
    assert.strictEqual(verifyWebhookSignature("{}", "short"), false);
  });
});
