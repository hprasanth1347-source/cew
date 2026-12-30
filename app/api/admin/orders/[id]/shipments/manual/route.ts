import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { successResponse, errorResponse } from "@/lib/api-response";
import { createManualShipment } from "@/server/delivery/shipment-service";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !isStaffRole(user.role)) {
      return errorResponse("Administrator privileges required", 403);
    }

    const orderId = params.id;
    if (!orderId) {
      return errorResponse("Missing order ID", 400);
    }

    const body = await req.json();
    if (!body.courierName || !body.trackingNumber) {
      return errorResponse("Courier provider and Tracking/AWB number are required", 400);
    }

    const shipment = await createManualShipment(
      orderId,
      {
        courierName: body.courierName,
        trackingNumber: body.trackingNumber,
        awbNumber: body.awbNumber,
        trackingUrl: body.trackingUrl,
        status: body.status,
        estimatedDeliveryDays: body.estimatedDeliveryDays ? Number(body.estimatedDeliveryDays) : undefined,
        notes: body.notes,
      },
      { id: user.id, email: user.email }
    );

    return successResponse(shipment, 201);
  } catch (err: unknown) {
    console.error("Admin manual shipment error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to save manual tracking details", 400);
  }
}
