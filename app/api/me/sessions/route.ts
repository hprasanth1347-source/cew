import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function parseUserAgent(uaString: string | null) {
  if (!uaString) return { browser: "Unknown Browser", os: "Unknown Device", deviceType: "Desktop" };

  let browser = "Web Browser";
  if (uaString.includes("Firefox")) browser = "Firefox";
  else if (uaString.includes("Chrome")) browser = "Chrome";
  else if (uaString.includes("Safari")) browser = "Safari";
  else if (uaString.includes("Edge")) browser = "Edge";

  let os = "Desktop";
  let deviceType = "Desktop";
  if (uaString.includes("iPhone")) {
    os = "iOS";
    deviceType = "Mobile";
  } else if (uaString.includes("iPad")) {
    os = "iPadOS";
    deviceType = "Tablet";
  } else if (uaString.includes("Android")) {
    os = "Android";
    deviceType = "Mobile";
  } else if (uaString.includes("Mac OS")) {
    os = "macOS";
  } else if (uaString.includes("Windows")) {
    os = "Windows PC";
  } else if (uaString.includes("Linux")) {
    os = "Linux";
  }

  return { browser, os, deviceType };
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const currentUA = req.headers.get("user-agent") || "";
    const parsedCurrent = parseUserAgent(currentUA);

    // Fetch recent login security events for this user
    const recentLogins = await prisma.securityEvent.findMany({
      where: {
        userId: user.id,
        eventType: { in: ["LOGIN_SUCCESS", "PASSWORD_CHANGED", "PROFILE_UPDATED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    const sessions = [
      {
        id: "current-session",
        isCurrent: true,
        device: `${parsedCurrent.os} (${parsedCurrent.browser})`,
        deviceType: parsedCurrent.deviceType,
        browser: parsedCurrent.browser,
        location: "Current active session",
        lastActive: new Date().toISOString(),
        createdAt: user.email ? new Date().toISOString() : new Date().toISOString(),
      },
    ];

    for (const evt of recentLogins) {
      const parsed = parseUserAgent(evt.userAgent);
      sessions.push({
        id: evt.id,
        isCurrent: false,
        device: `${parsed.os} (${parsed.browser})`,
        deviceType: parsed.deviceType,
        browser: parsed.browser,
        location: "Verified device login",
        lastActive: evt.createdAt.toISOString(),
        createdAt: evt.createdAt.toISOString(),
      });
    }

    return successResponse({ sessions });
  } catch (err: unknown) {
    console.error("Sessions fetch error:", err);
    return errorResponse("Failed to fetch sessions", 500);
  }
}
