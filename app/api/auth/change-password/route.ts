import { NextRequest } from "next/server";
import { z } from "zod";
import {
  getCurrentUser,
  setSessionCookie,
  signToken,
  verifyPassword,
  hashPassword,
  validatePasswordStrength,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { logAdminAction } from "@/server/audit";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters long"),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("Unauthorized", 401);

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await RateLimiters.auth(ip, user.email);
    if (!limiter.success) {
      return errorResponse("Too many attempts. Please try again shortly.", 429);
    }

    const body = await req.json();
    const validated = changePasswordSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid input parameters", 400, validated.error.flatten().fieldErrors);
    }

    const { currentPassword, newPassword } = validated.data;

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true, email: true },
    });

    if (!dbUser) return errorResponse("User not found", 404);

    const isMatch = await verifyPassword(currentPassword, dbUser.passwordHash);
    if (!isMatch) {
      return errorResponse("Current password is incorrect.", 403);
    }

    const pwdStrength = validatePasswordStrength(newPassword);
    if (!pwdStrength.valid) {
      return errorResponse(pwdStrength.message || "New password does not meet security requirements.", 400);
    }

    const newHash = await hashPassword(newPassword);

    // Invalidate sessions across other devices by incrementing tokenVersion, while keeping current session valid
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        tokenVersion: { increment: 1 },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tokenVersion: true,
      },
    });

    const refreshedToken = signToken({
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      tokenVersion: updatedUser.tokenVersion,
    });
    setSessionCookie(refreshedToken);

    await logAdminAction(
      user.id,
      user.email,
      "PASSWORD_CHANGED",
      "User",
      user.id,
      { ip }
    );

    return successResponse({ message: "Password updated successfully." });
  } catch (err: unknown) {
    console.error("Change password error:", err);
    return errorResponse("Failed to update password", 500);
  }
}
