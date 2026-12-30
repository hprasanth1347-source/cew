import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

// Production secret enforcement: Reject insecure default strings in production
const RAW_SECRET = process.env.AUTH_SECRET;
if (process.env.NODE_ENV === "production" && (!RAW_SECRET || RAW_SECRET.includes("default") || RAW_SECRET.length < 32)) {
  throw new Error("FATAL SECURITY ALERT: AUTH_SECRET must be configured with a 32+ character random secret in production.");
}

export const AUTH_SECRET = RAW_SECRET || "sidzil-development-jwt-auth-secret-key-32chars!";
export const TOKEN_NAME = "sidzil_session";
export const SALT_ROUNDS = 12;

export interface UserPayload {
  id: string;
  email: string;
  name: string | null;
  role: string;
  tokenVersion?: number;
}

/**
 * Enforces NIST/OWASP password strength standards
 */
export function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (!password || password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters long." };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: "Password must contain at least one uppercase letter." };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: "Password must contain at least one lowercase letter." };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: "Password must contain at least one number." };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, message: "Password must contain at least one special symbol (!@#$%^&*)." };
  }
  if (password.length > 128) {
    return { valid: false, message: "Password cannot exceed 128 characters." };
  }
  return { valid: true };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: UserPayload): string {
  // Staff tokens expire in 24 hours for security; customer tokens in 7 days
  const isStaff = ["SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].includes(payload.role?.toUpperCase());
  const expiresIn = isStaff ? "24h" : "7d";

  return jwt.sign(
    {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
      tokenVersion: payload.tokenVersion ?? 1,
    },
    AUTH_SECRET,
    { expiresIn }
  );
}

export function verifyToken(token: string): UserPayload | null {
  try {
    return jwt.verify(token, AUTH_SECRET) as UserPayload;
  } catch {
    return null;
  }
}

/**
 * Retrieve verified authenticated user from database with tokenVersion and lockout checks
 */
export async function getCurrentUser(): Promise<UserPayload | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(TOKEN_NAME)?.value;
    if (!token) return null;

    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) return null;

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tokenVersion: true,
        lockedUntil: true,
      },
    });

    if (!user) return null;

    // Check account lockout
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return null;
    }

    // Check session invalidation (tokenVersion rotation)
    if (decoded.tokenVersion !== undefined && user.tokenVersion !== decoded.tokenVersion) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };
  } catch {
    return null;
  }
}

/**
 * Invalidate all active sessions for a user (e.g. after password reset / compromise)
 */
export async function invalidateUserSessions(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}

function shouldUseSecureCookie(): boolean {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  if (siteUrl.startsWith("https://")) return true;
  if (siteUrl.startsWith("http://localhost") || siteUrl.startsWith("http://127.0.0.1")) return false;
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV === "production") return true;
  return false;
}

export function setSessionCookie(token: string) {
  const cookieStore = cookies();
  cookieStore.set(TOKEN_NAME, token, {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });
}

export function clearSessionCookie() {
  const cookieStore = cookies();
  cookieStore.set(TOKEN_NAME, "", {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
