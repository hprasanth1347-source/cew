import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyRazorpaySignature, recordPaymentSuccess } from "@/server/payments";
import { sendEmail, generateOrderConfirmationEmail } from "@/server/email";
import { errorResponse, successResponse } from "@/lib/api-response";

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  method: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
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

    // Verify HMAC SHA-256 signature server-side
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      return errorResponse("Payment signature verification failed", 400);
    }

    // Reconcile and record payment success
    await recordPaymentSuccess(
      orderId,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      { method: method || "ONLINE_GATEWAY" }
    );

    // Fetch order details and dispatch confirmation email
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (order) {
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
    }

    return successResponse({ verified: true, orderNumber: order?.orderNumber });
  } catch (err: any) {
    console.error("Payment verification error:", err);
    return errorResponse("Payment verification could not be completed", 500);
  }
}
