import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sanitizeInput } from "@/lib/security-guard";

const couponSchema = z.object({
  code: z.string().min(2).max(30),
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
  const admin = await requirePermission("coupons.read");
  if (!admin) return errorResponse("Forbidden", 403);

  const coupons = await prisma.coupon.findMany({
    include: { _count: { select: { usages: true } } },
    orderBy: { createdAt: "desc" },
  });

  return successResponse({ coupons });
}

export async function POST(req: NextRequest) {
  const admin = await requirePermission("coupons.create");
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = couponSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;
    const code = sanitizeInput(data.code.trim().toUpperCase(), 30);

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

    const { invalidateCouponCache } = await import("@/lib/redis");
    await invalidateCouponCache(coupon.code);

    return successResponse({ coupon }, 201);
  } catch {
    return errorResponse("Failed to create coupon", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requirePermission("coupons.delete");
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return errorResponse("Coupon ID required", 400);

  const existing = await prisma.coupon.findUnique({
    where: { id },
    include: { _count: { select: { usages: true } } },
  });

  if (!existing) return errorResponse("Coupon not found", 404);

  // If coupon was used in orders, soft-deactivate to maintain audit integrity
  if (existing._count.usages > 0) {
    await prisma.coupon.update({
      where: { id },
      data: { isActive: false },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COUPON_DEACTIVATED",
      "Coupon",
      id,
      { code: existing.code, reason: "Deactivated due to historical order usages" }
    );

    return successResponse({
      deleted: false,
      deactivated: true,
      message: "Coupon has past order usages and was deactivated to preserve order audit history.",
    });
  }

  await prisma.coupon.delete({ where: { id } });
  await logAdminAction(admin.id, admin.email, "COUPON_DELETED", "Coupon", id, { code: existing.code });

  const { invalidateCouponCache } = await import("@/lib/redis");
  await invalidateCouponCache(existing.code);

  return successResponse({ deleted: true });
}

export async function PATCH(req: NextRequest) {
  const admin = await requirePermission("coupons.update");
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const {
      id,
      code,
      type,
      value,
      minOrderAmount,
      maxDiscountAmount,
      expiresAt,
      usageLimit,
      perUserLimit,
      isActive,
    } = body;

    if (!id) return errorResponse("Coupon ID required", 400);

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) return errorResponse("Coupon not found", 404);

    const cleanCode = code ? sanitizeInput(code.trim().toUpperCase(), 30) : undefined;
    if (cleanCode && cleanCode !== existing.code) {
      const codeClash = await prisma.coupon.findUnique({
        where: { code: cleanCode },
      });
      if (codeClash) return errorResponse("Coupon code already exists", 409);
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(cleanCode ? { code: cleanCode } : {}),
        ...(type ? { type } : {}),
        ...(value !== undefined ? { value: Number(value) } : {}),
        ...(minOrderAmount !== undefined ? { minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null } : {}),
        ...(maxDiscountAmount !== undefined ? { maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null } : {}),
        ...(expiresAt !== undefined ? { expiresAt: expiresAt ? new Date(expiresAt) : null } : {}),
        ...(usageLimit !== undefined ? { usageLimit: usageLimit ? Number(usageLimit) : null } : {}),
        ...(perUserLimit !== undefined ? { perUserLimit: Number(perUserLimit) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COUPON_UPDATED",
      "Coupon",
      id,
      { isActive: coupon.isActive, code: coupon.code, value: coupon.value }
    );

    const { invalidateCouponCache } = await import("@/lib/redis");
    await invalidateCouponCache(existing.code);
    if (coupon.code !== existing.code) {
      await invalidateCouponCache(coupon.code);
    }

    return successResponse({ coupon });
  } catch {
    return errorResponse("Failed to update coupon", 500);
  }
}

export async function PUT(req: NextRequest) {
  return PATCH(req);
}
