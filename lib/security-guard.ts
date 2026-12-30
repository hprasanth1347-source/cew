import crypto from "crypto";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { errorResponse } from "./api-response";

/**
 * Generate cryptographically secure Request ID for end-to-end audit tracing
 */
export function generateRequestId(): string {
  return `req_${crypto.randomBytes(12).toString("hex")}`;
}

export function getRequestId(req: NextRequest): string {
  return req.headers.get("x-request-id") || generateRequestId();
}

/**
 * CSRF & Origin Verification:
 * Validates Origin and Referer on mutating requests (POST, PUT, PATCH, DELETE)
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return true;
  }

  // Webhooks have their own cryptographic HMAC signatures, skip standard CSRF origin check
  const pathname = req.nextUrl.pathname;
  if (pathname.includes("/webhook")) {
    return true;
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  // Determine trusted host
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  const trustedOrigins = new Set<string>();

  try {
    if (siteUrl) trustedOrigins.add(new URL(siteUrl).origin);
    trustedOrigins.add(req.nextUrl.origin);
  } catch {
    // URL parsing fallback
  }

  // Allow localhost in non-production environments
  if (process.env.NODE_ENV !== "production") {
    trustedOrigins.add("http://localhost:3000");
    trustedOrigins.add("http://127.0.0.1:3000");
  }

  if (origin) {
    return trustedOrigins.has(origin);
  }

  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      return trustedOrigins.has(refererOrigin);
    } catch {
      return false;
    }
  }

  // In production, require either Origin or Referer for mutating requests
  return process.env.NODE_ENV !== "production";
}

/**
 * HTML / Script Sanitization to prevent Stored & Reflected XSS
 */
export function sanitizeInput(input: string, maxLength: number = 2000): string {
  if (typeof input !== "string") return "";

  // Strip null bytes and control chars
  let cleaned = input.replace(/\0/g, "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  // Remove dangerous script, iframe, object, embed, style, and event handler tags
  cleaned = cleaned
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^>]*>(?:[\s\S]*?<\/iframe>)?/gi, "")
    .replace(/<iframe\b[^>]*$/gi, "")
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, "")
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/javascript:[^"']*/gi, "");

  // Escape raw angle brackets
  cleaned = cleaned
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return cleaned.trim().slice(0, maxLength);
}

/**
 * Clickjacking & Frame Security Protection Policy:
 * Supports SAMEORIGIN (recommended default for same-origin preview/iframes)
 * and DENY (strict zero-embedding).
 */
export function getFrameProtectionHeaders(policy?: "DENY" | "SAMEORIGIN"): {
  xFrameOptions: "DENY" | "SAMEORIGIN";
  frameAncestors: string;
  frameSrc: string;
} {
  const envPolicy = process.env.FRAME_OPTIONS?.toUpperCase() === "DENY" ? "DENY" : "SAMEORIGIN";
  const effectivePolicy: "DENY" | "SAMEORIGIN" = policy || envPolicy;

  return {
    xFrameOptions: effectivePolicy,
    frameAncestors: effectivePolicy === "DENY" ? "frame-ancestors 'none'" : "frame-ancestors 'self'",
    frameSrc: "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
  };
}

/**
 * SSRF Protection:
 * Blocks internal network IPs, AWS/GCP/Azure metadata endpoints, loopback, and private ranges
 */
export function isSafeExternalUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const host = parsed.hostname.toLowerCase();

    // Block loopback & localhost
    if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") {
      return false;
    }

    // Block Cloud metadata (AWS / GCP / Azure 169.254.169.254)
    if (host === "169.254.169.254" || host.startsWith("metadata.")) {
      return false;
    }

    // Block IPv4 Private Subnets: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16
    const ipMatch = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipMatch) {
      const [, b1, b2] = ipMatch.map(Number);
      if (b1 === 10) return false;
      if (b1 === 172 && b2 >= 16 && b2 <= 31) return false;
      if (b1 === 192 && b2 === 168) return false;
      if (b1 === 127) return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Path Traversal Protection:
 * Verifies that a target file path remains strictly inside the intended base directory
 */
export function isSafeResolvedPath(baseDir: string, relativeOrAbsoluteTarget: string): boolean {
  if (relativeOrAbsoluteTarget.includes("\0") || relativeOrAbsoluteTarget.includes("%00")) {
    return false;
  }

  const normalizedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(baseDir, relativeOrAbsoluteTarget);

  return resolvedTarget.startsWith(normalizedBase + path.sep) || resolvedTarget === normalizedBase;
}

/**
 * Centralized Production Error Handler:
 * Logs full error and stack trace to server logs, but masks internal details for client response
 */
export function handleApiError(err: unknown, requestId: string): NextResponse {
  const errObj = (err && typeof err === "object" ? err : {}) as {
    message?: string;
    stack?: string;
    code?: string;
    name?: string;
    statusCode?: number;
  };
  console.error(`[SECURITY ERROR] [${requestId}]`, {
    message: errObj.message,
    stack: errObj.stack,
    code: errObj.code,
    timestamp: new Date().toISOString(),
  });

  // Safe client messages
  let clientMessage = "An unexpected error occurred. Please try again.";
  let statusCode = 500;

  if (errObj.name === "ZodError") {
    clientMessage = "Invalid request payload format.";
    statusCode = 400;
  } else if (errObj.code === "P2002") {
    clientMessage = "A resource with these details already exists.";
    statusCode = 409;
  } else if (errObj.code === "P2025") {
    clientMessage = "Requested resource not found.";
    statusCode = 404;
  } else if (errObj.statusCode && typeof errObj.statusCode === "number") {
    statusCode = errObj.statusCode;
    clientMessage = errObj.message || clientMessage;
  }

  return errorResponse(clientMessage, statusCode, { requestId });
}
