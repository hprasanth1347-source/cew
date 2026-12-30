import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { DEFAULT_BRAND_SETTINGS } from "@/lib/brand-constants";

export const dynamic = "force-dynamic";

const urlOrDataOrNull = z
  .string()
  .refine(
    (val) => !val || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/") || val.startsWith("data:image/"),
    { message: "Must be a valid URL, relative path, or data URI" }
  )
  .nullable()
  .optional();

const brandSettingsSchema = z.object({
  brandName: z.string().min(1).max(50),
  tagline: z.string().min(1).max(100),
  logo: urlOrDataOrNull,
  logoDark: urlOrDataOrNull,
  logoLight: urlOrDataOrNull,
  mobileLogo: urlOrDataOrNull,
  favicon: urlOrDataOrNull,
  footerLogo: urlOrDataOrNull,
  logoWidth: z.number().int().min(40).max(400).default(140),
  headerLogoHeight: z.number().int().min(16).max(100).default(32),
  mobileLogoHeight: z.number().int().min(14).max(80).default(26),
  aboutTitle: z.string().min(1).max(150),
  aboutIntro: z.string().min(1).max(1000),
  storyContent: z.string().optional().nullable(),
  philosophyContent: z.string().optional().nullable(),
  founderContent: z.string().optional().nullable(),
});

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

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
  } catch {
    return errorResponse("Failed to fetch brand settings", 500);
  }
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = brandSettingsSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation failed", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;

    // Validate JSON validity if strings are supplied
    if (data.storyContent) {
      try {
        JSON.parse(data.storyContent);
      } catch {
        return errorResponse("storyContent must be valid JSON", 400);
      }
    }

    if (data.philosophyContent) {
      try {
        JSON.parse(data.philosophyContent);
      } catch {
        return errorResponse("philosophyContent must be valid JSON", 400);
      }
    }

    if (data.founderContent) {
      try {
        JSON.parse(data.founderContent);
      } catch {
        return errorResponse("founderContent must be valid JSON", 400);
      }
    }

    const settings = await prisma.brandSettings.upsert({
      where: { id: "default" },
      update: {
        brandName: data.brandName,
        tagline: data.tagline,
        logo: data.logo,
        logoDark: data.logoDark,
        logoLight: data.logoLight,
        mobileLogo: data.mobileLogo,
        favicon: data.favicon,
        footerLogo: data.footerLogo,
        logoWidth: data.logoWidth,
        headerLogoHeight: data.headerLogoHeight,
        mobileLogoHeight: data.mobileLogoHeight,
        aboutTitle: data.aboutTitle,
        aboutIntro: data.aboutIntro,
        storyContent: data.storyContent,
        philosophyContent: data.philosophyContent,
        founderContent: data.founderContent,
      },
      create: {
        id: "default",
        ...data,
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "BRAND_SETTINGS_UPDATED",
      "BrandSettings",
      "default",
      { brandName: data.brandName, tagline: data.tagline }
    );

    const { invalidateBrandSettingsCache } = await import("@/lib/redis");
    await invalidateBrandSettingsCache();

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/contact");

    return successResponse({ settings, message: "Brand settings updated successfully" });
  } catch (err: unknown) {
    console.error("Error updating brand settings:", err);
    return errorResponse("Failed to update brand settings", 500);
  }
}
