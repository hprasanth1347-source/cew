import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isStaffRole } from "@/lib/rbac";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getAdminShipments } from "@/server/delivery/shipment-service";
import { getAvailableProviders } from "@/lib/delivery/factory";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !isStaffRole(user.role)) {
      return errorResponse("Staff/Admin privileges required", 403);
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "15", 10);
    const status = searchParams.get("status") || undefined;
    const courier = searchParams.get("courier") || undefined;
    const search = searchParams.get("search") || undefined;

    const data = await getAdminShipments({ page, limit, status, courier, search });
    const providers = getAvailableProviders();

    return successResponse({
      ...data,
      availableProviders: providers,
    });
  } catch (err: unknown) {
    console.error("Admin shipments fetch error:", err);
    return errorResponse("Failed to fetch shipments", 500);
  }
}
