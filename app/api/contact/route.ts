import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { sanitizeInput } from "@/lib/security-guard";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(70),
  email: z.string().email("Invalid email address").max(100),
  phone: z.string().max(20).optional(),
  message: z.string().min(10, "Message must be at least 10 characters").max(3000),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await RateLimiters.contact(ip);
    if (!limiter.success) {
      return errorResponse("Too many inquiries sent. Please wait a moment.", 429);
    }

    const body = await req.json();
    const validated = contactSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const { name, email, phone, message } = validated.data;

    const contactRecord = await prisma.contactMessage.create({
      data: {
        name: sanitizeInput(name, 70),
        email: email.toLowerCase().trim(),
        phone: phone ? sanitizeInput(phone, 20) : null,
        message: sanitizeInput(message, 3000),
      },
    });

    return successResponse({ id: contactRecord.id, message: "Thank you. Your message has been received." });
  } catch (err: unknown) {
    console.error("Contact form error:", err);
    return errorResponse("Failed to send message", 500);
  }
}
