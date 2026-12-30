import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const notificationId = params.id;
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId: user.id },
    });

    if (!notification) {
      return errorResponse("Notification not found or unauthorized", 404);
    }

    await prisma.notification.update({
      where: { id: notification.id },
      data: { isRead: true },
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });

    return successResponse({
      message: "Notification marked as read",
      unreadCount,
    });
  } catch (err: unknown) {
    console.error("Notification read error:", err);
    return errorResponse("Failed to update notification", 500);
  }
}
