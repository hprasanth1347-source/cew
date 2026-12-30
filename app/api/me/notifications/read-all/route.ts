import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true },
    });

    return successResponse({
      message: "All notifications marked as read",
      unreadCount: 0,
    });
  } catch (err: unknown) {
    console.error("Mark all notifications read error:", err);
    return errorResponse("Failed to update notifications", 500);
  }
}
