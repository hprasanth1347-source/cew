import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(60),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{7,15}$/, "Please enter a valid phone number"),
  addressLine1: z.string().trim().min(3, "Address line 1 is required").max(120),
  addressLine2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().min(2, "City is required").max(60),
  state: z.string().trim().min(2, "State is required").max(60),
  postalCode: z.string().trim().min(4, "PIN / Postal code is required").max(10),
  country: z.string().trim().max(60).default("India"),
  isDefault: z.boolean().optional().default(false),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return successResponse({ addresses });
  } catch (err: unknown) {
    console.error("Addresses fetch error:", err);
    return errorResponse("Failed to fetch addresses", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`address_create_${user.id}_${ip}`, 10, 60);
    if (!limiter.success) {
      return errorResponse("Too many address creation attempts. Please wait.", 429);
    }

    const body = await req.json();
    const validated = addressSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid address data", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;
    const cleanFullName = sanitizeInput(data.fullName, 60);
    const cleanPhone = sanitizeInput(data.phone, 20);
    const cleanLine1 = sanitizeInput(data.addressLine1, 120);
    const cleanLine2 = data.addressLine2 ? sanitizeInput(data.addressLine2, 120) : null;
    const cleanCity = sanitizeInput(data.city, 60);
    const cleanState = sanitizeInput(data.state, 60);
    const cleanPostal = sanitizeInput(data.postalCode, 10);
    const cleanCountry = sanitizeInput(data.country || "India", 60);

    const existingCount = await prisma.address.count({
      where: { userId: user.id },
    });

    // If it's the user's very first address, default is automatically true
    const shouldBeDefault = data.isDefault || existingCount === 0;

    const newAddress = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId: user.id,
          fullName: cleanFullName,
          phone: cleanPhone,
          addressLine1: cleanLine1,
          addressLine2: cleanLine2,
          city: cleanCity,
          state: cleanState,
          postalCode: cleanPostal,
          country: cleanCountry,
          isDefault: shouldBeDefault,
        },
      });
    });

    return successResponse({
      address: newAddress,
      message: "Address added successfully",
    });
  } catch (err: unknown) {
    console.error("Address create error:", err);
    return errorResponse("Failed to save address", 500);
  }
}
