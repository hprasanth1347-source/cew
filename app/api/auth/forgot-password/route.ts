import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { sendEmail } from "@/server/email";

const forgotSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const body = await req.json();
    const validated = forgotSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Please enter a valid email address.", 400);
    }

    const { email } = validated.data;
    const normalizedEmail = email.toLowerCase().trim();

    const limiter = await RateLimiters.passwordReset(ip, normalizedEmail);
    if (!limiter.success) {
      return errorResponse("Too many reset requests. Please wait 15 minutes before trying again.", 429);
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity

      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordResetToken: resetToken,
          passwordResetExpires: expiresAt,
        },
      });

      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      const resetLink = `${siteUrl}/reset-password?token=${resetToken}`;

      sendEmail({
        to: user.email,
        subject: "SIDZIL Password Reset Request",
        html: `
          <div style="font-family: sans-serif; background: #FAF9F6; padding: 30px; color: #2B1B14;">
            <h2 style="color: #6B4633;">Password Reset Request</h2>
            <p>Hello ${user.name || "Customer"},</p>
            <p>A request was received to reset your SIDZIL account password. Click the link below to set a new password:</p>
            <p style="margin: 20px 0;">
              <a href="${resetLink}" style="background: #2B1B14; color: #FFF; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Reset Password</a>
            </p>
            <p style="font-size: 13px; color: #7A6658;">This link will expire in 60 minutes. If you did not request this, please disregard this email.</p>
          </div>
        `,
      }).catch(console.error);
    }

    // Always return generic success to prevent account enumeration
    return successResponse({
      message: "If an account is associated with this email, a reset link has been dispatched.",
    });
  } catch (err: unknown) {
    console.error("Forgot password error:", err);
    return errorResponse("Failed to process password reset request", 500);
  }
}
