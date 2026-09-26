import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateCoupon } from "@/server/coupons";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const { code, subtotal } = body;

    if (!code || typeof subtotal !== "number") {
      return errorResponse("Coupon code and subtotal are required", 400);
    }

    const result = await validateCoupon(code, subtotal, user?.id);
    if (!result.valid) {
      return errorResponse(result.message || "Invalid coupon", 400);
    }

    return successResponse({
      discountAmount: result.discountAmount,
      coupon: result.coupon,
    });
  } catch (err: any) {
    return errorResponse("Failed to validate coupon", 500);
  }
}
