import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { createOrder } from "@/server/orders";
import { triggerOpportunisticAbandonedCleanup } from "@/server/order-cleanup";
import { isStoreMaintenanceMode } from "@/server/shipping-config";
import { sendEmail, generateOrderConfirmationEmail } from "@/server/email";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";

const checkoutSchema = z.object({
  customerName: z.string().min(2, "Full name is required"),
  customerEmail: z.string().email("Valid email is required"),
  customerPhone: z.string().min(10, "Valid phone number is required"),
  addressLine1: z.string().min(5, "Address line 1 is required"),
  addressLine2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  postalCode: z.string().min(6, "PIN Code must be at least 6 digits"),
  country: z.string().default("India"),
  items: z.array(
    z.object({
      variantId: z.string().min(1),
      quantity: z.number().int().min(1),
    })
  ).min(1, "Cart cannot be empty"),
  couponCode: z.string().optional(),
  notes: z.string().optional(),
  gateway: z.enum(["RAZORPAY", "COD"]).default("RAZORPAY"),
  idempotencyKey: z.string().optional(),
  saveAddress: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    triggerOpportunisticAbandonedCleanup();

    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await RateLimiters.checkout(ip, user?.id);
    if (!limiter.success) {
      return errorResponse("Too many checkout requests. Please try again shortly.", 429);
    }

    if (await isStoreMaintenanceMode()) {
      if (!user || !isStaffRole(user.role)) {
        return errorResponse(
          "Storefront is temporarily undergoing scheduled maintenance. Checkout is paused.",
          503
        );
      }
    }

    const body = await req.json();
    const validated = checkoutSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid checkout details", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;

    // Optional save address for logged-in user
    let addressId: string | undefined = undefined;
    if (user && data.saveAddress) {
      const savedAddress = await prisma.address.create({
        data: {
          userId: user.id,
          fullName: data.customerName,
          phone: data.customerPhone,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          country: data.country,
        },
      });
      addressId = savedAddress.id;
    }

    const shippingAddress = {
      fullName: data.customerName,
      phone: data.customerPhone,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2,
      city: data.city,
      state: data.state,
      postalCode: data.postalCode,
      country: data.country,
    };

    const { order, isDuplicate } = await createOrder({
      userId: user?.id,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      addressId,
      shippingAddress,
      items: data.items,
      couponCode: data.couponCode,
      idempotencyKey: data.idempotencyKey,
      notes: data.notes,
      gateway: data.gateway,
    });

    // If COD completed directly, send confirmation email
    if (data.gateway === "COD") {
      sendEmail({
        to: order.customerEmail,
        subject: `Your SIDZIL Order Confirmation #${order.orderNumber}`,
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

    return successResponse({
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
      status: order.status,
      isDuplicate,
    });
  } catch (err: unknown) {
    console.error("Checkout error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to process checkout", 400);
  }
}
