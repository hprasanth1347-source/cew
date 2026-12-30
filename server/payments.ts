import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export function getRazorpayKeyId(): string {
  return process.env.RAZORPAY_KEY_ID || "";
}

export function getRazorpayKeySecret(): string {
  return process.env.RAZORPAY_KEY_SECRET || "";
}

export function getRazorpayWebhookSecret(): string {
  return process.env.RAZORPAY_WEBHOOK_SECRET || "";
}

export interface CreateRazorpayOrderResult {
  gatewayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export async function createRazorpayOrder(
  orderId: string,
  amountInRupees: number
): Promise<CreateRazorpayOrderResult> {
  const amountInPaise = Math.round(amountInRupees * 100);

  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (
    !keyId ||
    !keySecret ||
    keyId.includes("DEMO") ||
    keySecret.includes("demo")
  ) {
    throw new Error(
      "Razorpay gateway is not configured. Please set live RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
    );
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountInPaise,
      currency: "INR",
      receipt: orderId,
      notes: { platform: "SIDZIL Fashion" },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Razorpay order creation failed (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  return {
    gatewayOrderId: data.id,
    amount: amountInPaise,
    currency: "INR",
    keyId,
  };
}

export function verifyRazorpaySignature(
  orderIdRef: string,
  paymentId: string,
  signature: string
): boolean {
  const keySecret = getRazorpayKeySecret();
  if (!keySecret || keySecret.includes("demo")) {
    return false;
  }

  try {
    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderIdRef}|${paymentId}`)
      .digest("hex");

    const genBuf = Buffer.from(generatedSignature, "utf-8");
    const sigBuf = Buffer.from(signature, "utf-8");

    if (genBuf.length !== sigBuf.length) return false;
    return crypto.timingSafeEqual(genBuf, sigBuf);
  } catch {
    return false;
  }
}

export async function fetchAndVerifyRazorpayPayment(
  paymentId: string,
  expectedOrderIdRef: string,
  expectedAmountInRupees: number
): Promise<{ verifiedAmountInRupees: number; method?: string }> {
  const keyId = getRazorpayKeyId();
  const keySecret = getRazorpayKeySecret();

  if (!keyId || !keySecret || keyId.includes("DEMO") || keySecret.includes("demo")) {
    throw new Error("Razorpay gateway credentials are not configured.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to verify payment with Razorpay (${response.status}).`);
  }

  const payment = (await response.json()) as {
    id?: string;
    order_id?: string;
    amount?: number;
    currency?: string;
    status?: string;
    method?: string;
  };

  if (payment.order_id !== expectedOrderIdRef) {
    throw new Error("Payment order reference mismatch.");
  }

  if (payment.currency !== "INR") {
    throw new Error(`Invalid payment currency: ${payment.currency || "unknown"}.`);
  }

  if (payment.status !== "captured" && payment.status !== "authorized") {
    throw new Error(`Payment is not completed (status: ${payment.status || "unknown"}).`);
  }

  const expectedPaise = Math.round(expectedAmountInRupees * 100);
  if (typeof payment.amount !== "number" || payment.amount !== expectedPaise) {
    throw new Error(
      `Payment amount mismatch: Expected ₹${expectedAmountInRupees}, received ₹${
        typeof payment.amount === "number" ? payment.amount / 100 : 0
      }.`
    );
  }

  return {
    verifiedAmountInRupees: payment.amount / 100,
    method: payment.method,
  };
}

export async function recordPaymentSuccess(
  orderId: string,
  paymentId: string,
  orderIdRef: string,
  signature: string,
  methodDetails?: Record<string, unknown>,
  verifiedAmount?: number
) {
  // Check if payment already recorded (idempotent reconciliation)
  const existing = await prisma.payment.findFirst({
    where: {
      OR: [{ paymentId }, { orderId, status: "SUCCESS" }],
    },
  });

  if (existing && existing.status === "SUCCESS") {
    return existing;
  }

  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) {
      throw new Error(`Order ${orderId} not found.`);
    }

    if (order.status === "CANCELLED" || order.status === "REFUNDED") {
      throw new Error(`Cannot record payment for cancelled/refunded order ${order.orderNumber}.`);
    }

    // Bind gateway order reference strictly to this order
    if (orderIdRef) {
      const hasMatchingRef = order.payments.some((p) => p.orderIdRef === orderIdRef);
      if (!hasMatchingRef) {
        throw new Error(`Gateway order reference ${orderIdRef} does not belong to order ${order.orderNumber}.`);
      }
    }

    // Disallow payment amount tampering or unverified zero amounts on non-zero orders
    if (order.total > 0) {
      if (verifiedAmount === undefined || !Number.isFinite(verifiedAmount) || verifiedAmount <= 0) {
        throw new Error(`Missing verified payment amount for order ${order.orderNumber}.`);
      }
      if (Math.abs(verifiedAmount - order.total) > 0.01) {
        throw new Error(
          `Payment amount mismatch: Expected ₹${order.total}, but received ₹${verifiedAmount}.`
        );
      }
    }

    const payment = await tx.payment.upsert({
      where: { paymentId },
      update: {
        status: "SUCCESS",
        orderIdRef,
        signature,
        amount: order.total,
        safeMetadata: methodDetails ? JSON.stringify(methodDetails) : undefined,
      },
      create: {
        orderId,
        gateway: "RAZORPAY",
        paymentId,
        orderIdRef,
        signature,
        amount: order.total,
        currency: "INR",
        status: "SUCCESS",
        safeMetadata: methodDetails ? JSON.stringify(methodDetails) : undefined,
      },
    });

    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "CONFIRMED",
        paymentStatus: "PAID",
      },
    });

    return payment;
  });
}

export function verifyWebhookSignature(payload: string, signature: string): boolean {
  const webhookSecret = getRazorpayWebhookSecret();
  if (!webhookSecret || webhookSecret.includes("demo")) {
    return false;
  }
  try {
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(payload)
      .digest("hex");

    const expBuf = Buffer.from(expected, "utf-8");
    const sigBuf = Buffer.from(signature, "utf-8");

    if (expBuf.length !== sigBuf.length) return false;
    return crypto.timingSafeEqual(expBuf, sigBuf);
  } catch {
    return false;
  }
}

/**
 * Replay-resistant, idempotent webhook event processor
 */
export async function processIdempotentWebhook(
  eventId: string,
  payloadStr: string,
  signature: string,
  handler: (event: Record<string, unknown>) => Promise<void>
): Promise<{ success: boolean; isReplay: boolean; error?: string }> {
  // 1. Signature Verification
  if (!verifyWebhookSignature(payloadStr, signature)) {
    return { success: false, isReplay: false, error: "Invalid webhook signature" };
  }

  // 2. Replay check using WebhookEvent table
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId },
  });

  if (existing) {
    return { success: true, isReplay: true };
  }

  // 3. Transactional execution and event recording
  await prisma.$transaction(async (tx) => {
    await tx.webhookEvent.create({
      data: {
        eventId,
        provider: "RAZORPAY",
        status: "PROCESSED",
        payload: payloadStr.slice(0, 4000),
      },
    });

    const parsed = JSON.parse(payloadStr);
    await handler(parsed);
  });

  return { success: true, isReplay: false };
}
