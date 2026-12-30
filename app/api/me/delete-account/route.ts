import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser, verifyPassword, clearSessionCookie } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password confirmation is required to delete your account"),
  confirmationText: z.literal("DELETE MY SIDZIL ACCOUNT"),
});

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`delete_account_${user.id}_${ip}`, 3, 300);
    if (!limiter.success) {
      return errorResponse("Too many deletion attempts. Please wait 5 minutes.", 429);
    }

    const body = await req.json();
    const validated = deleteAccountSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(
        "Please type 'DELETE MY SIDZIL ACCOUNT' exactly and provide your valid password.",
        400
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true, email: true },
    });

    if (!dbUser) {
      return errorResponse("User record not found", 404);
    }

    const isMatch = await verifyPassword(validated.data.password, dbUser.passwordHash);
    if (!isMatch) {
      return errorResponse("The password provided is incorrect.", 400);
    }

    // Perform GDPR / DPDP compliant anonymization and soft deletion
    const timestamp = Date.now();
    await prisma.$transaction(async (tx) => {
      // 1. Clean cart and wishlist
      await tx.cartItem.deleteMany({ where: { cart: { userId: user.id } } });
      await tx.cart.deleteMany({ where: { userId: user.id } });
      await tx.wishlistItem.deleteMany({ where: { wishlist: { userId: user.id } } });
      await tx.wishlist.deleteMany({ where: { userId: user.id } });

      // 2. Anonymize user record while keeping orders intact for financial audit compliance
      await tx.user.update({
        where: { id: user.id },
        data: {
          name: "Former Customer",
          email: `deleted_${timestamp}_${user.id.substring(0, 6)}@anonymized.sidzil.com`,
          phone: null,
          avatar: null,
          image: null,
          status: "DELETED",
          deletedAt: new Date(),
          tokenVersion: { increment: 100 },
        },
      });

      // 3. Security audit event
      await tx.securityEvent.create({
        data: {
          userId: user.id,
          eventType: "ACCOUNT_DELETED",
          ipAddress: ip,
          userAgent: req.headers.get("user-agent") || null,
          metadata: JSON.stringify({ anonymizedAt: new Date().toISOString() }),
        },
      });
    });

    clearSessionCookie();

    return successResponse({
      message: "Your SIDZIL account has been permanently closed and your personal data has been erased.",
    });
  } catch (err: unknown) {
    console.error("Delete account error:", err);
    return errorResponse("Failed to delete account", 500);
  }
}
