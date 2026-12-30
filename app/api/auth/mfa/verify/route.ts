import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/totp";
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
      return errorResponse("Too many attempts. Please try again shortly.", 429);
    }

    const { code } = await req.json();
    if (!code || typeof code !== "string" || code.trim().length !== 6) {
      return errorResponse("Please provide a valid 6-digit TOTP code.", 400);
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { mfaSecret: true, email: true },
    });

    if (!dbUser || !dbUser.mfaSecret) {
      return errorResponse("MFA setup has not been initiated. Please run setup first.", 400);
    }

    const isValid = verifyTotpCode(dbUser.mfaSecret, code);
    if (!isValid) {
      return errorResponse("Invalid authenticator code. Ensure your device clock is synchronized.", 400);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { mfaEnabled: true },
    });

    await logAdminAction(
      user.id,
      user.email,
      "MFA_ENABLED",
      "User",
      user.id,
      { ip }
    );

    return successResponse({ verified: true, message: "Two-factor authentication successfully enabled." });
  } catch (err: unknown) {
    console.error("MFA verification error:", err);
    return errorResponse("Failed to verify MFA code", 500);
  }
}
