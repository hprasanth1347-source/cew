import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { DEFAULT_BRAND_SETTINGS } from "@/lib/brand-constants";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    let settings = await prisma.brandSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.brandSettings.create({
        data: DEFAULT_BRAND_SETTINGS,
      });
    }

    return successResponse({ settings });
  } catch (err: any) {
    console.error("Failed to load brand settings:", err);
    // Return default settings even if DB error occurs
    return successResponse({ settings: DEFAULT_BRAND_SETTINGS });
  }
}
