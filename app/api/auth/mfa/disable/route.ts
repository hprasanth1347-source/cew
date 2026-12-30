import { NextRequest } from "next/server";
import { getCurrentUser, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { logAdminAction } from "@/server/audit";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("Unauthorized", 401);

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await RateLimiters.mfa(ip, user.id);
    if (!limiter.success) {
      return errorResponse("Too many attempts. Please try again later.", 429);
    }

    const { password } = await req.json();
    if (!password) {
      return errorResponse("Current password is required to disable two-factor authentication.", 400);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true, email: true },
    });

    if (!dbUser) return errorResponse("User not found", 404);

    const isMatch = await verifyPassword(password, dbUser.passwordHash);
    if (!isMatch) {
      return errorResponse("Invalid password. Re-authentication failed.", 403);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        mfaEnabled: false,
        mfaSecret: null,
        mfaRecoveryCodes: null,
      },
    });

    await logAdminAction(
      user.id,
      user.email,
      "MFA_DISABLED",
      "User",
      user.id,
      { ip }
    );

    return successResponse({ disabled: true, message: "Two-factor authentication has been disabled." });
  } catch (err: unknown) {
    console.error("MFA disable error:", err);
    return errorResponse("Failed to disable MFA", 500);
  }
}
