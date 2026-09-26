import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`contact_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many inquiries sent. Please wait a moment.", 429);
    }

    const body = await req.json();
    const validated = contactSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const message = await prisma.contactMessage.create({
      data: validated.data,
    });

    return successResponse({ id: message.id, message: "Thank you. Your message has been received." });
  } catch (err: any) {
    return errorResponse("Failed to send message", 500);
  }
}
