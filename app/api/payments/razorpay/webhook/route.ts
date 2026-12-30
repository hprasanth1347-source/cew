import { NextRequest } from "next/server";
import { processIdempotentWebhook, recordPaymentSuccess } from "@/server/payments";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sendEmail, generateOrderConfirmationEmail } from "@/server/email";

interface RazorpayWebhookPayload {
  event?: string;
  event_id?: string;
  id?: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        amount?: number;
        method?: string;
        receipt?: string;
        notes?: { receipt?: string };
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return errorResponse("Missing webhook signature header", 400);
    }

    const payloadText = await req.text();
    let body: RazorpayWebhookPayload;
    try {
      body = JSON.parse(payloadText);
    } catch {
      return errorResponse("Invalid JSON payload", 400);
    }

    const eventId = body?.event_id || body?.id || (body?.payload?.payment?.entity?.id ? `evt_pay_${body.payload.payment.entity.id}` : null);
    if (!eventId) {
      return errorResponse("Missing deterministic event identifier in webhook payload", 400);
    }

    const result = await processIdempotentWebhook(
      eventId,
      payloadText,
      signature,
      async (rawEvent) => {
        const event = rawEvent as RazorpayWebhookPayload;
        if (event.event === "payment.captured" || event.event === "order.paid") {
          const paymentEntity = event.payload?.payment?.entity;
          if (paymentEntity) {
            const paymentId = paymentEntity.id;
            const gatewayOrderId = paymentEntity.order_id;
            const receiptOrderId = paymentEntity.notes?.receipt || paymentEntity.receipt;
            const paidAmountInRupees =
              typeof paymentEntity.amount === "number" ? paymentEntity.amount / 100 : 0;

            let targetOrder = null;
            if (receiptOrderId) {
              targetOrder = await prisma.order.findUnique({ where: { id: receiptOrderId } });
            }
            if (!targetOrder && gatewayOrderId) {
              const matchedPayment = await prisma.payment.findFirst({
                where: { orderIdRef: gatewayOrderId },
                include: { order: true },
              });
              targetOrder = matchedPayment?.order || null;
            }

            if (targetOrder) {
              await recordPaymentSuccess(
                targetOrder.id,
                paymentId,
                gatewayOrderId,
                signature,
                { method: paymentEntity.method, event: event.event },
                paidAmountInRupees
              );

              // Dispatch notification email
              sendEmail({
                to: targetOrder.customerEmail,
                subject: `Payment Confirmed! Your SIDZIL Order #${targetOrder.orderNumber}`,
                html: generateOrderConfirmationEmail({
                  orderNumber: targetOrder.orderNumber,
                  customerName: targetOrder.customerName,
                  total: targetOrder.total,
                  items: [],
                }),
              }).catch(console.error);
            }
          }
        }
      }
    );

    if (!result.success) {
      return errorResponse(result.error || "Webhook processing failed", 400);
    }

    return successResponse({ received: true, isReplay: result.isReplay });
  } catch (err: unknown) {
    console.error("Webhook processing error:", err);
    return errorResponse("Webhook processing error", 500);
  }
}
