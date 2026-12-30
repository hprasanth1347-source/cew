import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setSessionCookie } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { mergeGuestCart } from "@/server/cart";

const googleAuthSchema = z.object({
  idToken: z.string().min(1, "Firebase ID token is required for secure authentication"),
  email: z.string().email("Invalid email address"),
  name: z.string().nullable().optional(),
  uid: z.string().min(1, "Firebase UID is required"),
  photoUrl: z.string().nullable().optional(),
  guestId: z.string().optional(),
});

async function verifyFirebaseToken(idToken: string) {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) {
      console.error("Firebase ID token verification failed with status:", res.status);
      return null;
    }
    const data = await res.json();
    if (data.users && data.users.length > 0) {
      const u = data.users[0];
      return {
        uid: u.localId as string,
        email: u.email as string,
        name: (u.displayName || null) as string | null,
        photoUrl: (u.photoUrl || null) as string | null,
      };
    }
    return null;
  } catch (err) {
    console.error("Error communicating with Firebase auth service:", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const body = await req.json();
    const validated = googleAuthSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const { idToken, email, name, uid, photoUrl, guestId } = validated.data;

    let finalEmail = email.toLowerCase().trim();
    let finalUid = uid;
    let finalName = name;
    let finalPhoto = photoUrl;

    // Verify token with Firebase if present to prevent forged credentials
    if (idToken) {
      const verified = await verifyFirebaseToken(idToken);
      if (!verified) {
        return errorResponse("Invalid or expired Google authentication credentials.", 401);
      }
      finalEmail = verified.email.toLowerCase().trim();
      finalUid = verified.uid;
      if (verified.name) finalName = verified.name;
      if (verified.photoUrl) finalPhoto = verified.photoUrl;
    }

    // Rate limiting for auth attempts
    const limiter = await RateLimiters.auth(ip, finalEmail);
    if (!limiter.success) {
      return errorResponse("Too many authentication attempts. Please wait a minute.", 429);
    }

    // Check if user already exists with this email
    let user = await prisma.user.findUnique({
      where: { email: finalEmail },
    });

    if (user) {
      // Check account lockout
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        const waitMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
        return errorResponse(
          `Account temporarily locked. Please retry in ${waitMinutes} minute(s).`,
          423
        );
      }

      // Upsert linked Google account
      await prisma.account.upsert({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId: finalUid,
          },
        },
        create: {
          userId: user.id,
          type: "oauth",
          provider: "google",
          providerAccountId: finalUid,
        },
        update: {},
      });

      // Update name/image/emailVerified if missing
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          emailVerified: user.emailVerified || new Date(),
          name: user.name || finalName || undefined,
          image: user.image || finalPhoto || undefined,
        },
      });
    } else {
      // Create new user for first-time Google sign in
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const passwordHash = await hashPassword(randomPassword);

      user = await prisma.user.create({
        data: {
          email: finalEmail,
          name: finalName || finalEmail.split("@")[0],
          image: finalPhoto || null,
          passwordHash,
          role: "CUSTOMER",
          emailVerified: new Date(),
          accounts: {
            create: {
              type: "oauth",
              provider: "google",
              providerAccountId: finalUid,
            },
          },
        },
      });
    }

    // Merge guest cart if user had items in cart prior to logging in
    if (guestId) {
      try {
        await mergeGuestCart(user.id, guestId);
      } catch (err) {
        console.error("Failed to merge guest cart during Google login:", err);
      }
    }

    // Issue JWT session token
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenVersion: user.tokenVersion,
    });

    // Set HTTP-only secure cookie
    setSessionCookie(token);

    return successResponse(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      200
    );
  } catch (error) {
    console.error("Google authentication error:", error);
    return errorResponse("An error occurred during Google authentication.", 500);
  }
}
