import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const patchSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("message"),
    id: z.string().min(1),
    status: z.enum(["UNREAD", "READ", "RESOLVED"]),
  }),
  z.object({
    type: z.literal("subscriber"),
    id: z.string().min(1),
    status: z.enum(["ACTIVE", "UNSUBSCRIBED"]),
  }),
]);

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const [messages, subscribers] = await Promise.all([
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
    }),
    prisma.newsletterSubscriber.findMany({
      orderBy: { subscribedAt: "desc" },
    }),
  ]);

  return successResponse({ messages, subscribers });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = patchSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid update payload", 400);
    }

    const data = validated.data;
    if (data.type === "message") {
      const updated = await prisma.contactMessage.update({
        where: { id: data.id },
        data: { status: data.status },
      });
      await logAdminAction(
        admin.id,
        admin.email,
        "CONTACT_MESSAGE_STATUS_UPDATED",
        "ContactMessage",
        data.id,
        { status: data.status }
      );
      return successResponse({ messageRecord: updated });
    }

    const updatedSub = await prisma.newsletterSubscriber.update({
      where: { id: data.id },
      data: { status: data.status },
    });
    await logAdminAction(
      admin.id,
      admin.email,
      "NEWSLETTER_SUBSCRIBER_UPDATED",
      "NewsletterSubscriber",
      data.id,
      { status: data.status }
    );
    return successResponse({ subscriber: updatedSub });
  } catch (err: unknown) {
    console.error("Admin messages PATCH error:", err);
    return errorResponse("Failed to update record", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");
  if (!id || (type !== "message" && type !== "subscriber")) {
    return errorResponse("Valid type and id are required", 400);
  }

  try {
    if (type === "message") {
      await prisma.contactMessage.delete({ where: { id } });
      await logAdminAction(admin.id, admin.email, "CONTACT_MESSAGE_DELETED", "ContactMessage", id);
    } else {
      await prisma.newsletterSubscriber.delete({ where: { id } });
      await logAdminAction(
        admin.id,
        admin.email,
        "NEWSLETTER_SUBSCRIBER_DELETED",
        "NewsletterSubscriber",
        id
      );
    }
    return successResponse({ deleted: true });
  } catch (err: unknown) {
    console.error("Admin messages DELETE error:", err);
    return errorResponse("Failed to delete record", 500);
  }
}
