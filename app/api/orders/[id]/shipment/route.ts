import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getShipmentWithTimeline } from "@/server/delivery/shipment-service";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Authentication required to view tracking", 401);
    }

    const orderId = params.id;
    if (!orderId) {
      return errorResponse("Order ID parameter missing", 400);
    }

    const shipmentData = await getShipmentWithTimeline(orderId, {
      id: user.id,
      role: user.role,
    });

    if (!shipmentData) {
      return errorResponse("No shipment tracking records found for this order", 404);
    }

    return successResponse(shipmentData);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("UNAUTHORIZED_ACCESS")) {
      return errorResponse(msg, 403);
    }
    console.error("Customer tracking API error:", err);
    return errorResponse(
      "Tracking information is temporarily unavailable. Please try again later.",
      500
    );
  }
}
