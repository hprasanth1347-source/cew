import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { DEFAULT_BRAND_SETTINGS } from "@/lib/brand-constants";
import {
  DEFAULT_FREE_SHIPPING_THRESHOLD,
  DEFAULT_STANDARD_SHIPPING_FEE,
  DEFAULT_SUPPORT_EMAIL,
  DEFAULT_SUPPORT_PHONE,
} from "@/lib/shipping-constants";
import { sanitizeInput } from "@/lib/security-guard";

export const dynamic = "force-dynamic";

const urlOrPathOrNull = z
  .string()
  .refine(
    (val) => !val || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/") || val.startsWith("data:image/"),
    { message: "Must be a valid URL, relative path, or data URI" }
  )
  .nullable()
  .optional();

const storeSettingsSchema = z.object({
  brandName: z.string().min(1).max(50).optional(),
  tagline: z.string().min(1).max(100).optional(),
  logo: urlOrPathOrNull,
  logoDark: urlOrPathOrNull,
  logoLight: urlOrPathOrNull,
  mobileLogo: urlOrPathOrNull,
  favicon: urlOrPathOrNull,
  footerLogo: urlOrPathOrNull,
  logoWidth: z.number().int().min(40).max(400).optional(),
  headerLogoHeight: z.number().int().min(16).max(100).optional(),
  mobileLogoHeight: z.number().int().min(14).max(80).optional(),
  aboutTitle: z.string().max(150).optional(),
  aboutIntro: z.string().max(1000).optional(),
  supportEmail: z.string().email().max(120).optional(),
  supportPhone: z.string().min(5).max(30).optional(),
  freeShippingThreshold: z.number().min(0).max(1000000).optional(),
  standardShippingFee: z.number().min(0).max(100000).optional(),
  maintenanceMode: z.boolean().optional(),
});

export async function GET() {
  const admin = await requirePermission("admin.settings");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  try {
    let settings = await prisma.brandSettings.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.brandSettings.create({
        data: DEFAULT_BRAND_SETTINGS,
      });
    }

    let storeSettings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });

    if (!storeSettings) {
      storeSettings = await prisma.storeSettings.create({
        data: {
          id: "default",
          freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD,
          flatShippingFee: DEFAULT_STANDARD_SHIPPING_FEE,
          supportEmail: DEFAULT_SUPPORT_EMAIL,
          supportPhone: DEFAULT_SUPPORT_PHONE,
        },
      });
    }

    return successResponse({
      settings: {
        ...settings,
        supportEmail: storeSettings.supportEmail,
        supportPhone: storeSettings.supportPhone,
        freeShippingThreshold: storeSettings.freeShippingThreshold,
        standardShippingFee: storeSettings.flatShippingFee,
        maintenanceMode: Boolean(storeSettings.maintenanceMode),
      },
    });
  } catch (err: unknown) {
    console.error("Fetch settings error:", err);
    return errorResponse("Failed to fetch store settings", 500);
  }
}

export async function PUT(req: NextRequest) {
  const admin = await requirePermission("admin.settings");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  try {
    const rawBody = await req.json();
    const validated = storeSettingsSchema.safeParse(rawBody);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const body = validated.data;

    const settings = await prisma.brandSettings.upsert({
      where: { id: "default" },
      update: {
        ...(body.brandName ? { brandName: sanitizeInput(body.brandName, 50) } : {}),
        ...(body.tagline ? { tagline: sanitizeInput(body.tagline, 100) } : {}),
        ...(body.logo !== undefined ? { logo: body.logo } : {}),
        ...(body.logoDark !== undefined ? { logoDark: body.logoDark } : {}),
        ...(body.logoLight !== undefined ? { logoLight: body.logoLight } : {}),
        ...(body.mobileLogo !== undefined ? { mobileLogo: body.mobileLogo } : {}),
        ...(body.favicon !== undefined ? { favicon: body.favicon } : {}),
        ...(body.footerLogo !== undefined ? { footerLogo: body.footerLogo } : {}),
        ...(body.logoWidth !== undefined ? { logoWidth: body.logoWidth } : {}),
        ...(body.headerLogoHeight !== undefined ? { headerLogoHeight: body.headerLogoHeight } : {}),
        ...(body.mobileLogoHeight !== undefined ? { mobileLogoHeight: body.mobileLogoHeight } : {}),
        ...(body.aboutTitle ? { aboutTitle: sanitizeInput(body.aboutTitle, 150) } : {}),
        ...(body.aboutIntro ? { aboutIntro: sanitizeInput(body.aboutIntro, 1000) } : {}),
      },
      create: {
        id: "default",
        brandName: body.brandName ? sanitizeInput(body.brandName, 50) : "SIDZIL",
        tagline: body.tagline ? sanitizeInput(body.tagline, 100) : "WEAR YOUR STORY",
        aboutTitle: body.aboutTitle ? sanitizeInput(body.aboutTitle, 150) : "WEAR YOUR STORY",
        aboutIntro:
          body.aboutIntro
            ? sanitizeInput(body.aboutIntro, 1000)
            : "SIDZIL creates contemporary clothing designed for people who want their everyday style to feel personal.",
        logo: body.logo || null,
        logoDark: body.logoDark || null,
        logoLight: body.logoLight || null,
        mobileLogo: body.mobileLogo || null,
        favicon: body.favicon || "/favicon.ico",
        logoWidth: body.logoWidth || 140,
        headerLogoHeight: body.headerLogoHeight || 32,
        mobileLogoHeight: body.mobileLogoHeight || 26,
      },
    });

    const storeSettings = await prisma.storeSettings.upsert({
      where: { id: "default" },
      update: {
        ...(body.supportEmail !== undefined ? { supportEmail: sanitizeInput(body.supportEmail, 120) } : {}),
        ...(body.supportPhone !== undefined ? { supportPhone: sanitizeInput(body.supportPhone, 30) } : {}),
        ...(body.freeShippingThreshold !== undefined
          ? { freeShippingThreshold: body.freeShippingThreshold }
          : {}),
        ...(body.standardShippingFee !== undefined ? { flatShippingFee: body.standardShippingFee } : {}),
        ...(body.maintenanceMode !== undefined ? { maintenanceMode: body.maintenanceMode } : {}),
      },
      create: {
        id: "default",
        supportEmail: body.supportEmail ? sanitizeInput(body.supportEmail, 120) : DEFAULT_SUPPORT_EMAIL,
        supportPhone: body.supportPhone ? sanitizeInput(body.supportPhone, 30) : DEFAULT_SUPPORT_PHONE,
        freeShippingThreshold: body.freeShippingThreshold ?? DEFAULT_FREE_SHIPPING_THRESHOLD,
        flatShippingFee: body.standardShippingFee ?? DEFAULT_STANDARD_SHIPPING_FEE,
        maintenanceMode: Boolean(body.maintenanceMode),
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "STORE_SETTINGS_UPDATED",
      "StoreSettings",
      "default",
      {
        brandName: settings.brandName,
        tagline: settings.tagline,
        freeShippingThreshold: storeSettings.freeShippingThreshold,
        standardShippingFee: storeSettings.flatShippingFee,
        maintenanceMode: storeSettings.maintenanceMode,
      }
    );

    const { invalidateBrandSettingsCache, invalidateShippingSettingsCache } = await import("@/lib/redis");
    await Promise.all([invalidateBrandSettingsCache(), invalidateShippingSettingsCache()]);

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/cart");
    revalidatePath("/checkout");
    revalidatePath("/admin/settings");

    return successResponse({
      settings: {
        ...settings,
        supportEmail: storeSettings.supportEmail,
        supportPhone: storeSettings.supportPhone,
        freeShippingThreshold: storeSettings.freeShippingThreshold,
        standardShippingFee: storeSettings.flatShippingFee,
        maintenanceMode: Boolean(storeSettings.maintenanceMode),
      },
      message: "Store & Brand settings updated successfully",
    });
  } catch (err: unknown) {
    console.error("Store settings update error:", err);
    return errorResponse("Failed to update store settings", 500);
  }
}
