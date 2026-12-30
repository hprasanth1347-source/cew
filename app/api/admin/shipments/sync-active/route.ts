import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { successResponse, errorResponse } from "@/lib/api-response";
import { syncActiveShipments } from "@/server/delivery/shipment-service";

export const dynamic = "force-dynamic";

async function handleSync(req: NextRequest) {
  try {
    const isCronAuthorized = isAuthorizedCronRequest(req);
    if (!isCronAuthorized) {
      const user = await getCurrentUser();
      if (!user || !isStaffRole(user.role)) {
        return errorResponse("Unauthorized", 401);
      }
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "25", 10);

    const results = await syncActiveShipments(limit);
    return successResponse(results);
  } catch (err: unknown) {
    console.error("Sync active shipments error:", err);
    return errorResponse("Failed to run active shipments sync", 500);
  }
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
