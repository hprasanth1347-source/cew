import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search")?.trim() || "";

    const where: Prisma.OrderWhereInput = {
      userId: user.id,
    };

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (search) {
      const cleanSearch = sanitizeInput(search, 50);
      where.OR = [
        { orderNumber: { contains: cleanSearch } },
        { items: { some: { productName: { contains: cleanSearch } } } },
      ];
    }

    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: {
                    include: {
                      images: { orderBy: { sortOrder: "asc" }, take: 1 },
                    },
                  },
                },
              },
            },
          },
          payments: {
            select: {
              gateway: true,
              paymentId: true,
              status: true,
              amount: true,
              createdAt: true,
            },
          },
          shipments: {
            select: {
              carrier: true,
              trackingNumber: true,
              status: true,
              shippedAt: true,
              deliveredAt: true,
            },
          },
          statusHistory: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const formattedOrders = orders.map((order) => {
      let shippingAddressObj: Record<string, unknown> | null = null;
      try {
        shippingAddressObj = order.shippingAddress
          ? (JSON.parse(order.shippingAddress) as Record<string, unknown>)
          : null;
      } catch {
        shippingAddressObj = null;
      }

      return {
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
        shippingAddress: shippingAddressObj,
        latestHistory: order.statusHistory[0] || null,
        shipment: order.shipments[0] || null,
        payments: order.payments,
        items: order.items.map((item) => ({
          id: item.id,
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
        })),
      };
    });

    return successResponse({
      orders: formattedOrders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err: unknown) {
    console.error("Orders list error:", err);
    return errorResponse("Failed to fetch orders", 500);
  }
}
