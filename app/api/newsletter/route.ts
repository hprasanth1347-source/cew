import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { rateLimitDistributed } from "@/lib/rate-limit";

const newsletterSchema = z.object({
  email: z.string().email("Please provide a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await rateLimitDistributed(`newsletter_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many requests. Please try again later.", 429);
    }

    const body = await req.json();
    const validated = newsletterSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Please enter a valid email address.", 400);
    }

    const email = validated.data.email.toLowerCase();

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { status: "ACTIVE" },
      create: { email, status: "ACTIVE" },
    });

    return successResponse({ message: "Welcome to the SIDZIL community." });
  } catch {
    return errorResponse("Failed to subscribe. Please try again.", 500);
  }
}
