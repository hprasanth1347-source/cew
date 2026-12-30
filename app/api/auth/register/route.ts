import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setSessionCookie, validatePasswordStrength } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { mergeGuestCart } from "@/server/cart";
import { sanitizeInput } from "@/lib/security-guard";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(70),
  email: z.string().email("Invalid email address").max(100),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().max(20).optional(),
  guestId: z.string().max(100).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const body = await req.json();
    const validated = registerSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const { name, email, password, phone, guestId } = validated.data;
    const normalizedEmail = email.toLowerCase().trim();

    const limiter = await RateLimiters.auth(ip, normalizedEmail);
    if (!limiter.success) {
      return errorResponse("Too many registration attempts. Please try again later.", 429);
    }

    // Password strength enforcement
    const pwdStrength = validatePasswordStrength(password);
    if (!pwdStrength.valid) {
      return errorResponse(pwdStrength.message || "Password does not meet security requirements.", 400);
    }

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      // Do not reveal account existence in registration attacks, or return clean message
      return errorResponse("An account with this email address already exists.", 409);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name: sanitizeInput(name, 70),
        email: normalizedEmail,
        phone: phone ? sanitizeInput(phone, 20) : null,
        passwordHash,
        role: "CUSTOMER",
      },
    });

    // Merge guest cart if available
    if (guestId) {
      await mergeGuestCart(user.id, guestId);
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenVersion: 1,
    });

    setSessionCookie(token);

    return successResponse({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }, 201);
  } catch (err: unknown) {
    console.error("Register error:", err);
    return errorResponse("Failed to create account.", 500);
  }
}
