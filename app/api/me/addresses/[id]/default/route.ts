import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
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

    await prisma.$transaction([
      prisma.address.updateMany({
        where: { userId: user.id, isDefault: true },
        data: { isDefault: false },
      }),
      prisma.address.update({
        where: { id: existing.id },
        data: { isDefault: true },
      }),
    ]);

    return successResponse({ message: "Default address updated successfully" });
  } catch (err: unknown) {
    console.error("Set default address error:", err);
    return errorResponse("Failed to set default address", 500);
  }
}
