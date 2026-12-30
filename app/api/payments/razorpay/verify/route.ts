import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessResource } from "@/lib/rbac";
import {
  verifyRazorpaySignature,
  fetchAndVerifyRazorpayPayment,
  recordPaymentSuccess,
} from "@/server/payments";
import { sendEmail, generateOrderConfirmationEmail } from "@/server/email";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  method: z.string().max(50).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";

    const limiter = await RateLimiters.checkout(ip, user?.id);
    if (!limiter.success) {
      return errorResponse("Too many verification attempts. Please wait a moment.", 429);
    }

    const body = await req.json();
    const validated = verifySchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid payment verification parameters", 400);
    }

    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      method,
    } = validated.data;

    // Fetch order to verify existence and ownership
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true },
    });

    if (!order) {
      return errorResponse("Order not found", 404);
    }

    if (order.status === "CANCELLED" || order.status === "REFUNDED") {
      return errorResponse("Cannot verify payment for a cancelled or refunded order.", 400);
    }

    // IDOR / BOLA Verification
    if (order.userId) {
      const allowed = canAccessResource(user, order.userId, "orders.update");
      if (!allowed) {
        return errorResponse("Forbidden: You do not have permission to verify this order.", 403);
      }
    }

    // Bind gateway order reference strictly to this order
    if (!order.payments.some((p) => p.orderIdRef === razorpay_order_id)) {
      return errorResponse("Payment order reference mismatch", 400);
    }

    // Verify HMAC SHA-256 signature server-side
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return errorResponse("Payment signature verification failed", 400);
    }

    // Authoritative server-to-server Razorpay payment amount, currency & status verification
    const verifiedGatewayPayment = await fetchAndVerifyRazorpayPayment(
      razorpay_payment_id,
      razorpay_order_id,
      order.total
    );

    // Reconcile and record payment success with gateway-verified amount
    await recordPaymentSuccess(
      orderId,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      { method: verifiedGatewayPayment.method || method || "ONLINE_GATEWAY" },
      verifiedGatewayPayment.verifiedAmountInRupees
    );

    // Dispatch confirmation email
    sendEmail({
      to: order.customerEmail,
      subject: `Payment Successful! Your SIDZIL Order #${order.orderNumber} is Confirmed`,
      html: generateOrderConfirmationEmail({
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        total: order.total,
        items: order.items.map((i) => ({
          productName: i.productName,
          variantInfo: i.variantInfo,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
      }),
    }).catch(console.error);

    return successResponse({ verified: true, orderNumber: order.orderNumber });
  } catch (err: unknown) {
    console.error("Payment verification error:", err);
    return errorResponse("Payment verification could not be completed", 500);
  }
}
