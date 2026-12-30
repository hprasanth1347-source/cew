import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signToken, setSessionCookie } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { mergeGuestCart } from "@/server/cart";
import { verifyTotpCode, verifyAndConsumeRecoveryCode } from "@/lib/totp";
import { logAdminAction } from "@/server/audit";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  totpCode: z.string().optional(),
  recoveryCode: z.string().optional(),
  guestId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const body = await req.json();
    const validated = loginSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const { email, password, totpCode, recoveryCode, guestId } = validated.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Endpoint rate limiting
    const limiter = await RateLimiters.auth(ip, normalizedEmail);
    if (!limiter.success) {
      return errorResponse("Too many login attempts. Please wait a minute.", 429);
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Timing-invariant response for non-existent users
    if (!user) {
      return errorResponse("Invalid email or password.", 401);
    }

    // Check account lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const waitMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return errorResponse(
        `Account temporarily locked due to multiple failed attempts. Please retry in ${waitMinutes} minute(s).`,
        423
      );
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      const failedAttempts = user.failedLoginAttempts + 1;
      const willLock = failedAttempts >= 5;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: failedAttempts,
          lockedUntil: willLock ? new Date(Date.now() + 15 * 60 * 1000) : null,
        },
      });

      return errorResponse("Invalid email or password.", 401);
    }

    // MFA Verification Check
    if (user.mfaEnabled) {
      if (!totpCode && !recoveryCode) {
        return successResponse({
          mfaRequired: true,
          email: user.email,
          message: "Two-factor authentication code required.",
        });
      }

      let mfaPassed = false;
      if (totpCode && user.mfaSecret) {
        mfaPassed = verifyTotpCode(user.mfaSecret, totpCode);
      } else if (recoveryCode && user.mfaRecoveryCodes) {
        const consumption = verifyAndConsumeRecoveryCode(recoveryCode, user.mfaRecoveryCodes);
        if (consumption.valid) {
          mfaPassed = true;
          await prisma.user.update({
            where: { id: user.id },
            data: { mfaRecoveryCodes: consumption.remainingCodesJson },
          });
        }
      }

      if (!mfaPassed) {
        return errorResponse("Invalid two-factor authentication code or recovery code.", 401);
      }
    }

    // Reset failed login attempts on successful login
    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    // Merge guest cart if available
    if (guestId) {
      await mergeGuestCart(user.id, guestId);
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    setSessionCookie(token);

    if (["SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].includes(user.role.toUpperCase())) {
      await logAdminAction(
        user.id,
        user.email,
        "ADMIN_LOGIN",
        "User",
        user.id,
        { ip }
      );
    }

    return successResponse({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mfaEnabled: user.mfaEnabled,
      },
    });
  } catch (err: unknown) {
    console.error("Login error:", err);
    return errorResponse("Login failed. Please try again.", 500);
  }
}
