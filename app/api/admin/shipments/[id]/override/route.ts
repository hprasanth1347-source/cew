import { NextRequest } from "next/server";
import { requireAdmin } from "@/server/admin-guard";
import { successResponse, errorResponse } from "@/lib/api-response";
import { overrideShipmentStatus } from "@/server/delivery/shipment-service";
import { NormalizedShipmentStatus } from "@/lib/delivery/types";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return errorResponse("Full Administrator privileges required for manual override", 403);
    }

    const shipmentId = params.id;
    if (!shipmentId) return errorResponse("Shipment ID missing", 400);

    const body = await req.json();
    if (!body.status || !body.reason) {
      return errorResponse("Both target status and audit reason are required", 400);
    }

    const updated = await overrideShipmentStatus(
      shipmentId,
      body.status as NormalizedShipmentStatus,
      body.reason,
      { id: admin.id, email: admin.email }
    );

    return successResponse(updated);
  } catch (err: unknown) {
    console.error("Override status error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to override shipment status", 400);
  }
}
