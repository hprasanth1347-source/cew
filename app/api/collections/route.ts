import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET() {
  try {
    const collections = await prisma.collection.findMany({
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
      orderBy: { name: "asc" },
    });

    return successResponse({ collections });
  } catch (err: any) {
    return errorResponse("Failed to fetch collections", 500);
  }
}
