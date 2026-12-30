import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cancelShipment } from "@/server/delivery/shipment-service";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !isStaffRole(user.role)) {
      return errorResponse("Staff/Admin privileges required", 403);
    }

    const shipmentId = params.id;
    if (!shipmentId) return errorResponse("Shipment ID missing", 400);

    const body = await req.json().catch(() => ({}));
    const reason = body.reason || "Cancelled by administrator";

    const cancelled = await cancelShipment(shipmentId, reason, {
      id: user.id,
      email: user.email,
    });

    return successResponse(cancelled);
  } catch (err: unknown) {
    console.error("Cancel shipment error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to cancel shipment", 400);
  }
}
