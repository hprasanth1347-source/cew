import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const orderId = params.id;
    if (!orderId) {
      return errorResponse("Order ID required", 400);
    }

    // Strict IDOR protection: user can ONLY fetch their own order
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.id,
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { orderBy: { sortOrder: "asc" } },
                  },
                },
              },
            },
          },
        },
        payments: {
          select: {
            id: true,
            gateway: true,
            paymentId: true,
            orderIdRef: true,
            amount: true,
            currency: true,
            status: true,
            safeMetadata: true,
            createdAt: true,
          },
        },
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
        shipments: {
          include: {
            trackingEvents: {
              orderBy: { timestamp: "asc" },
            },
          },
        },
        returnRequests: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!order) {
      return errorResponse("Order not found or access denied", 404);
    }

    let shippingAddressObj: Record<string, unknown> | null = null;
    try {
      shippingAddressObj = order.shippingAddress
        ? (JSON.parse(order.shippingAddress) as Record<string, unknown>)
        : null;
    } catch {
      shippingAddressObj = null;
    }

    // Determine cancellation eligibility (only PLACED or CONFIRMED)
    const canCancel = ["PLACED", "CONFIRMED"].includes(order.status);

    // Determine return eligibility (DELIVERED and no active return request)
    const hasReturn = order.returnRequests && order.returnRequests.length > 0;
    const canReturn = order.status === "DELIVERED" && !hasReturn;

    return successResponse({
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        status: order.status,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        subtotal: order.subtotal,
        discount: order.discount,
        shipping: order.shipping,
        taxAmount: order.taxAmount,
        total: order.total,
        currency: order.currency,
        notes: order.notes,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        shippingAddress: shippingAddressObj,
        canCancel,
        canReturn,
        statusHistory: order.statusHistory,
        payments: order.payments.map((p) => {
          let metadataObj: { method?: string } | null = null;
          try {
            metadataObj = p.safeMetadata ? (JSON.parse(p.safeMetadata) as { method?: string }) : null;
          } catch {
            metadataObj = null;
          }
          return {
            id: p.id,
            gateway: p.gateway,
            paymentId: p.paymentId,
            amount: p.amount,
            currency: p.currency,
            status: p.status,
            method: metadataObj?.method || "Online Payment",
            createdAt: p.createdAt,
          };
        }),
        shipments: order.shipments,
        returnRequests: order.returnRequests,
        items: order.items.map((item) => ({
          id: item.id,
          orderItemId: item.id,
          variantId: item.variantId,
          productName: item.productName,
          variantInfo: item.variantInfo,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          totalPrice: item.totalPrice,
          imageUrl:
            item.variant?.product?.images[0]?.imageUrl ||
            item.variant?.product?.images[0]?.url ||
            "",
          productSlug: item.variant?.product?.slug || null,
          size: item.variant?.size || null,
          color: item.variant?.color || null,
        })),
      },
    });
  } catch (err: unknown) {
    console.error("Order detail error:", err);
    return errorResponse("Failed to fetch order details", 500);
  }
}
