import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const couponSchema = z.object({
  code: z.string().min(2),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number().positive(),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscountAmount: z.number().positive().optional(),
  expiresAt: z.string().optional(),
  usageLimit: z.number().int().positive().optional(),
  perUserLimit: z.number().int().positive().default(1),
  isActive: z.boolean().default(true),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const coupons = await prisma.coupon.findMany({
    include: { _count: { select: { usages: true } } },
    orderBy: { createdAt: "desc" },
  });

  return successResponse({ coupons });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = couponSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;
    const code = data.code.trim().toUpperCase();

    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) return errorResponse("A coupon with this code already exists", 409);

    const coupon = await prisma.coupon.create({
      data: {
        code,
        type: data.type,
        value: data.value,
        minOrderAmount: data.minOrderAmount,
        maxDiscountAmount: data.maxDiscountAmount,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        usageLimit: data.usageLimit,
        perUserLimit: data.perUserLimit,
        isActive: data.isActive,
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COUPON_CREATED",
      "Coupon",
      coupon.id,
      { code, type: coupon.type, value: coupon.value }
    );

    return successResponse({ coupon }, 201);
  } catch (err: any) {
    return errorResponse("Failed to create coupon", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return errorResponse("Coupon ID required", 400);

  await prisma.coupon.delete({ where: { id } });
  await logAdminAction(admin.id, admin.email, "COUPON_DELETED", "Coupon", id);

  return successResponse({ deleted: true });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const { id, isActive } = await req.json();
    if (!id) return errorResponse("Coupon ID required", 400);

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COUPON_STATUS_CHANGED",
      "Coupon",
      id,
      { isActive: coupon.isActive, code: coupon.code }
    );

    return successResponse({ coupon });
  } catch (err: any) {
    return errorResponse("Failed to update coupon status", 500);
  }
}

