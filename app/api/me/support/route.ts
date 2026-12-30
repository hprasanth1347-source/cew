import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const supportTicketSchema = z.object({
  category: z.enum(["ORDER_ISSUE", "PAYMENT_ISSUE", "RETURN_REFUND", "SHIPPING_ISSUE", "GENERAL"]),
  orderNumber: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(100),
  message: z.string().trim().min(10, "Please provide more details (min 10 characters)").max(2000),
});

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`support_ticket_${user.id}_${ip}`, 5, 300);
    if (!limiter.success) {
      return errorResponse("Too many inquiries submitted. Please wait a few minutes.", 429);
    }

    const body = await req.json();
    const validated = supportTicketSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid ticket details", 400, validated.error.flatten().fieldErrors);
    }

    const { category, orderNumber, subject, message } = validated.data;

    const cleanSubject = sanitizeInput(subject, 100);
    const cleanMessage = sanitizeInput(message, 2000);
    const cleanOrderNumber = orderNumber ? sanitizeInput(orderNumber, 40) : null;

    const formattedMessage = [
      `[Category: ${category}]`,
      cleanOrderNumber ? `[Order Ref: ${cleanOrderNumber}]` : "",
      `[Subject: ${cleanSubject}]`,
      "",
      cleanMessage,
    ]
      .filter(Boolean)
      .join("\n");

    const created = await prisma.contactMessage.create({
      data: {
        name: user.name || "SIDZIL Member",
        email: user.email,
        phone: null,
        message: formattedMessage,
        status: "UNREAD",
      },
    });

    // In-app acknowledgment notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Stylist Support Ticket Created",
        message: `Your inquiry regarding "${cleanSubject}" has been registered. Our concierge team responds within 4-12 hours.`,
        type: "SYSTEM",
        channel: "IN_APP",
      },
    });

    return successResponse({
      ticketId: created.id,
      message: "Your inquiry has been submitted. Our concierge team will reach out shortly.",
    });
  } catch (err: unknown) {
    console.error("Support ticket error:", err);
    return errorResponse("Failed to submit support request", 500);
  }
}
