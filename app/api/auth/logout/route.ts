import { NextRequest } from "next/server";
import { clearSessionCookie, getCurrentUser, invalidateUserSessions } from "@/lib/auth";
import { successResponse } from "@/lib/api-response";
import { logAdminAction } from "@/server/audit";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user) {
    // Invalidate JWT session tokens on server
    await invalidateUserSessions(user.id);

    if (["SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].includes(user.role.toUpperCase())) {
      const ip = req.headers.get("x-forwarded-for") || "unknown";
      await logAdminAction(
        user.id,
        user.email,
        "ADMIN_LOGOUT",
        "User",
        user.id,
        { ip }
      );
    }
  }

  clearSessionCookie();
  return successResponse({ loggedOut: true });
}
