import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { successResponse, errorResponse } from "@/lib/api-response";
import { createAutomaticShipment } from "@/server/delivery/shipment-service";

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

    const body = await req.json().catch(() => ({}));
    const shipment = await createAutomaticShipment(
      orderId,
      {
        provider: body.provider,
        courierName: body.courierName,
        weightKg: body.weightKg ? Number(body.weightKg) : undefined,
        lengthCm: body.lengthCm ? Number(body.lengthCm) : undefined,
        widthCm: body.widthCm ? Number(body.widthCm) : undefined,
        heightCm: body.heightCm ? Number(body.heightCm) : undefined,
      },
      { id: user.id, email: user.email }
    );

    return successResponse(shipment, 201);
  } catch (err: unknown) {
    console.error("Admin create shipment error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to create automated shipment", 400);
  }
}
