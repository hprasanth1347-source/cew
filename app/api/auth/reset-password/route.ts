import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, validatePasswordStrength } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { logAdminAction } from "@/server/audit";

const resetSchema = z.object({
  token: z.string().min(32, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const body = await req.json();
    const validated = resetSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid reset payload", 400, validated.error.flatten().fieldErrors);
    }

    const { token, password } = validated.data;

    const limiter = await RateLimiters.passwordReset(ip, token.slice(0, 10));
    if (!limiter.success) {
      return errorResponse("Too many attempts. Please try again later.", 429);
    }

    const pwdStrength = validatePasswordStrength(password);
    if (!pwdStrength.valid) {
      return errorResponse(pwdStrength.message || "Password does not meet security requirements.", 400);
    }

    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return errorResponse("Invalid or expired password reset link.", 400);
    }

    const passwordHash = await hashPassword(password);

    // Invalidate old sessions by incrementing tokenVersion
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpires: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
        tokenVersion: { increment: 1 },
      },
    });

    await logAdminAction(
      user.id,
      user.email,
      "PASSWORD_RESET_COMPLETED",
      "User",
      user.id,
      { ip }
    );

    return successResponse({
      message: "Password has been successfully reset. Please log in with your new password.",
    });
  } catch (err: unknown) {
    console.error("Reset password error:", err);
    return errorResponse("Failed to reset password", 500);
  }
}
