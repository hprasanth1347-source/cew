import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const updateUserSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["CUSTOMER", "SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "SUSPENDED", "BLOCKED"]).optional(),
  unlock: z.boolean().optional(),
  revokeSessions: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requirePermission("users.read");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      mfaEnabled: true,
      emailVerified: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      lastLoginAt: true,
      createdAt: true,
      _count: {
        select: {
          orders: true,
          reviews: true,
          addresses: true,
        },
      },
      orders: {
        where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
        select: { total: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const formatted = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    mfaEnabled: u.mfaEnabled,
    emailVerified: u.emailVerified,
    failedLoginAttempts: u.failedLoginAttempts,
    lockedUntil: u.lockedUntil,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    orderCount: u._count.orders,
    reviewCount: u._count.reviews,
    addressCount: u._count.addresses,
    totalSpent: u.orders.reduce((sum, o) => sum + o.total, 0),
  }));

  return successResponse({
    users: formatted,
    currentUserRole: admin.role,
    currentUserId: admin.id,
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await requirePermission("users.update");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  try {
    const body = await req.json();
    const validated = updateUserSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const { userId, role, status, unlock, revokeSessions } = validated.data;

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, status: true },
    });
    if (!target) return errorResponse("User not found", 404);

    if (target.id === admin.id && (status === "SUSPENDED" || status === "BLOCKED")) {
      return errorResponse("You cannot suspend or block your own active admin account.", 400);
    }

    if (role && role !== target.role) {
      if (admin.role !== "SUPER_ADMIN") {
        return errorResponse("Forbidden: Only SUPER_ADMIN can reassign account roles.", 403);
      }
      if (target.id === admin.id && role !== "SUPER_ADMIN") {
        return errorResponse("You cannot demote your own SUPER_ADMIN account.", 400);
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        ...(unlock ? { failedLoginAttempts: 0, lockedUntil: null } : {}),
        ...(revokeSessions || status === "SUSPENDED" || status === "BLOCKED"
          ? { tokenVersion: { increment: 1 } }
          : {}),
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        failedLoginAttempts: true,
        lockedUntil: true,
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "USER_ACCOUNT_UPDATED",
      "User",
      userId,
      {
        targetEmail: target.email,
        roleChangedTo: role,
        statusChangedTo: status,
        unlocked: Boolean(unlock),
        sessionsRevoked: Boolean(revokeSessions),
      }
    );

    return successResponse({ user: updated });
  } catch (err: unknown) {
    console.error("Update user error:", err);
    return errorResponse("Failed to update user account", 500);
  }
}
