import { NextRequest } from "next/server";
import { getCurrentUser, signToken, setSessionCookie } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    // Increment tokenVersion in database to invalidate all existing JWT tokens
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tokenVersion: true,
      },
    });

    // Re-issue a fresh token for the current device
    const freshToken = signToken({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      tokenVersion: updated.tokenVersion,
    });

    setSessionCookie(freshToken);

    // Record security event
    await prisma.securityEvent.create({
      data: {
        userId: user.id,
        eventType: "LOGOUT_ALL_SESSIONS",
        ipAddress: req.headers.get("x-forwarded-for") || "unknown",
        userAgent: req.headers.get("user-agent") || null,
        metadata: JSON.stringify({ tokenVersion: updated.tokenVersion }),
      },
    });

    return successResponse({
      message: "Successfully logged out of all other devices.",
    });
  } catch (err: unknown) {
    console.error("Logout all error:", err);
    return errorResponse("Failed to terminate other sessions", 500);
  }
}
