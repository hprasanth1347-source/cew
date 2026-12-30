import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  generateTotpSecret,
  generateTotpUri,
  generateRecoveryCodes,
  hashRecoveryCode,
} from "@/lib/totp";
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
      return errorResponse("Too many MFA requests. Please wait a minute.", 429);
    }

    const secret = generateTotpSecret();
    const otpauthUri = generateTotpUri(user.email, secret, "SIDZIL");
    const plainRecoveryCodes = generateRecoveryCodes(8);
    const hashedCodes = plainRecoveryCodes.map(hashRecoveryCode);

    // Save secret and recovery codes (MFA remains disabled until first code verified)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        mfaSecret: secret,
        mfaRecoveryCodes: JSON.stringify(hashedCodes),
        mfaEnabled: false,
      },
    });

    await logAdminAction(
      user.id,
      user.email,
      "MFA_ENROLLMENT_STARTED",
      "User",
      user.id,
      { ip }
    );

    return successResponse({
      secret,
      otpauthUri,
      recoveryCodes: plainRecoveryCodes, // Displayed once for safe offline storage
    });
  } catch (err: unknown) {
    console.error("MFA setup error:", err);
    return errorResponse("Failed to initiate MFA setup", 500);
  }
}
