import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";

const editSchema = z.object({
  fullName: z.string().trim().min(2).max(60).optional(),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{7,15}$/).optional(),
  addressLine1: z.string().trim().min(3).max(120).optional(),
  addressLine2: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().min(2).max(60).optional(),
  state: z.string().trim().min(2).max(60).optional(),
  postalCode: z.string().trim().min(4).max(10).optional(),
  country: z.string().trim().max(60).optional(),
  isDefault: z.boolean().optional(),
});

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

    const addressId = params.id;
    // Strict IDOR ownership check
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: user.id },
    });

    if (!existing) {
      return errorResponse("Address not found or unauthorized", 404);
    }

    const body = await req.json();
    const validated = editSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid address data", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;
    const updateData: Prisma.AddressUpdateInput = {};
    if (data.fullName !== undefined) updateData.fullName = sanitizeInput(data.fullName, 60);
    if (data.phone !== undefined) updateData.phone = sanitizeInput(data.phone, 20);
    if (data.addressLine1 !== undefined) updateData.addressLine1 = sanitizeInput(data.addressLine1, 120);
    if (data.addressLine2 !== undefined) {
      updateData.addressLine2 = data.addressLine2 ? sanitizeInput(data.addressLine2, 120) : null;
    }
    if (data.city !== undefined) updateData.city = sanitizeInput(data.city, 60);
    if (data.state !== undefined) updateData.state = sanitizeInput(data.state, 60);
    if (data.postalCode !== undefined) updateData.postalCode = sanitizeInput(data.postalCode, 10);
    if (data.country !== undefined) updateData.country = sanitizeInput(data.country, 60);

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true },
          data: { isDefault: false },
        });
        updateData.isDefault = true;
      }

      return tx.address.update({
        where: { id: existing.id },
        data: updateData,
      });
    });

    return successResponse({
      address: updated,
      message: "Address updated successfully",
    });
  } catch (err: unknown) {
    console.error("Address update error:", err);
    return errorResponse("Failed to update address", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const addressId = params.id;
    const existing = await prisma.address.findFirst({
      where: { id: addressId, userId: user.id },
    });

    if (!existing) {
      return errorResponse("Address not found or unauthorized", 404);
    }

    await prisma.$transaction(async (tx) => {
      // Disassociate from existing orders if needed so foreign key doesn't fail
      await tx.order.updateMany({
        where: { addressId: existing.id },
        data: { addressId: null },
      });

      await tx.address.delete({
        where: { id: existing.id },
      });

      // If the deleted address was default, promote another address to default
      if (existing.isDefault) {
        const nextAddress = await tx.address.findFirst({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
        });

        if (nextAddress) {
          await tx.address.update({
            where: { id: nextAddress.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return successResponse({ message: "Address deleted successfully" });
  } catch (err: unknown) {
    console.error("Address delete error:", err);
    return errorResponse("Failed to delete address", 500);
  }
}
