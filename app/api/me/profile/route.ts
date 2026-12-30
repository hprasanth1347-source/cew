import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60, "Name cannot exceed 60 characters"),
  phone: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s-]{7,15}$/, "Please enter a valid phone number")
    .optional()
    .or(z.literal("")),
});

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`profile_update_${user.id}_${ip}`, 10, 60);
    if (!limiter.success) {
      return errorResponse("Too many profile update requests. Please wait a moment.", 429);
    }

    const body = await req.json();
    const validated = profileSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid profile details", 400, validated.error.flatten().fieldErrors);
    }

    const cleanName = sanitizeInput(validated.data.name, 60);
    const cleanPhone = validated.data.phone ? sanitizeInput(validated.data.phone, 20) : null;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: cleanName,
        phone: cleanPhone,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        image: true,
        role: true,
        status: true,
        emailVerified: true,
        phoneVerified: true,
        createdAt: true,
      },
    });

    // Record security event
    await prisma.securityEvent.create({
      data: {
        userId: user.id,
        eventType: "PROFILE_UPDATED",
        ipAddress: ip,
        userAgent: req.headers.get("user-agent") || null,
        metadata: JSON.stringify({ name: cleanName, phone: cleanPhone ? "updated" : "removed" }),
      },
    });

    return successResponse({
      user: {
        ...updatedUser,
        avatar: updatedUser.avatar || updatedUser.image || null,
      },
      message: "Profile updated successfully",
    });
  } catch (err: unknown) {
    console.error("Profile update error:", err);
    return errorResponse("Failed to update profile", 500);
  }
}
