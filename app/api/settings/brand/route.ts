import { prisma } from "@/lib/prisma";
import { successResponse } from "@/lib/api-response";
import { DEFAULT_BRAND_SETTINGS } from "@/lib/brand-constants";
import { DEFAULT_SUPPORT_EMAIL, DEFAULT_SUPPORT_PHONE } from "@/lib/shipping-constants";
import { cacheRememberWithStatus } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: settings, isCached } = await cacheRememberWithStatus("settings:brand", 1800, async () => {
      let s = await prisma.brandSettings.findUnique({
        where: { id: "default" },
      });

      if (!s) {
        s = await prisma.brandSettings.create({
          data: DEFAULT_BRAND_SETTINGS,
        });
      }

      const store = await prisma.storeSettings.findUnique({
        where: { id: "default" },
        select: {
          maintenanceMode: true,
          supportEmail: true,
          supportPhone: true,
        },
      });

      return {
        ...s,
        maintenanceMode: Boolean(store?.maintenanceMode),
        supportEmail: store?.supportEmail || DEFAULT_SUPPORT_EMAIL,
        supportPhone: store?.supportPhone || DEFAULT_SUPPORT_PHONE,
      };
    });

    return successResponse({ settings }, 200, {
      "X-Cache": isCached ? "HIT" : "MISS",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    });
  } catch (err: unknown) {
    console.error("Failed to load brand settings:", err);
    return successResponse({
      settings: {
        ...DEFAULT_BRAND_SETTINGS,
        maintenanceMode: false,
        supportEmail: DEFAULT_SUPPORT_EMAIL,
        supportPhone: DEFAULT_SUPPORT_PHONE,
      },
    });
  }
}
