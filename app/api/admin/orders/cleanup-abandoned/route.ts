import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import {
  DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES,
  releaseAbandonedRazorpayOrders,
} from "@/server/order-cleanup";

export const dynamic = "force-dynamic";

async function handleCleanup(req: NextRequest) {
  try {
    const isCronAuthorized = isAuthorizedCronRequest(req);

    let actorId: string | undefined;
    let actorEmail: string | undefined;

    if (!isCronAuthorized) {
      const user = await getCurrentUser();
      if (!user || !hasPermission(user.role, "orders.update")) {
        return errorResponse("Unauthorized", 401);
      }
      actorId = user.id;
      actorEmail = user.email;
    }

    const { searchParams } = new URL(req.url);
    const timeoutParam = Number(searchParams.get("timeoutMinutes") || DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES);
    const limitParam = Number(searchParams.get("limit") || 50);

    const result = await releaseAbandonedRazorpayOrders({
      timeoutMinutes: Number.isFinite(timeoutParam) ? timeoutParam : DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES,
      limit: Number.isFinite(limitParam) ? limitParam : 50,
      actorId,
      actorEmail,
    });

    return successResponse(result);
  } catch (err: unknown) {
    console.error("Abandoned order cleanup error:", err);
    return errorResponse("Failed to release abandoned Razorpay orders", 500);
  }
}

export async function GET(req: NextRequest) {
  return handleCleanup(req);
}

export async function POST(req: NextRequest) {
  return handleCleanup(req);
}
