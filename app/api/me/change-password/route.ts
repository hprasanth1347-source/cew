import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser, verifyPassword, hashPassword, validatePasswordStrength } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
  confirmPassword: z.string().min(1, "Please confirm your new password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New passwords do not match",
  path: ["confirmPassword"],
});

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`change_pwd_${user.id}_${ip}`, 5, 300); // 5 attempts per 5 minutes
    if (!limiter.success) {
      return errorResponse("Too many password change attempts. Please wait 5 minutes.", 429);
    }

    const body = await req.json();
    const validated = changePasswordSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid password submission", 400, validated.error.flatten().fieldErrors);
    }

    const { currentPassword, newPassword } = validated.data;

    // NIST/OWASP password strength checks
    const strength = validatePasswordStrength(newPassword);
    if (!strength.valid) {
      return errorResponse(strength.message || "Password is not strong enough", 400);
    }

    // Verify current password against database hash
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    });

    if (!dbUser) {
      return errorResponse("User record not found", 404);
    }

    const isMatch = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!isMatch) {
      // Record failed security attempt
      await prisma.securityEvent.create({
        data: {
          userId: user.id,
          eventType: "PASSWORD_CHANGE_FAILED",
          ipAddress: ip,
          userAgent: req.headers.get("user-agent") || null,
          metadata: JSON.stringify({ reason: "Incorrect current password" }),
        },
      });

      return errorResponse("The current password you provided is incorrect.", 400);
    }

    // Hash and store
    const newHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
      },
    });

    // Record success security event
    await prisma.securityEvent.create({
      data: {
        userId: user.id,
        eventType: "PASSWORD_CHANGED",
        ipAddress: ip,
        userAgent: req.headers.get("user-agent") || null,
        metadata: JSON.stringify({ status: "SUCCESS" }),
      },
    });

    return successResponse({
      message: "Your password has been changed successfully.",
    });
  } catch (err: unknown) {
    console.error("Change password error:", err);
    return errorResponse("Failed to update password", 500);
  }
}
