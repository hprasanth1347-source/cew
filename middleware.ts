import { NextResponse, type NextRequest } from "next/server";

const RAW_SECRET = process.env.AUTH_SECRET;
if (process.env.NODE_ENV === "production" && (!RAW_SECRET || RAW_SECRET.length < 32 || RAW_SECRET.includes("default"))) {
  console.error("FATAL SECURITY WARNING: AUTH_SECRET must be a secure random 32+ char key in production.");
}
const AUTH_SECRET = RAW_SECRET || "sidzil-development-jwt-auth-secret-key-32chars!";
const TOKEN_NAME = "sidzil_session";

/**
 * Web Crypto native JWT signature verification for Next.js Edge Middleware
 */
async function verifyJwtEdge(token: string, secret: string) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);

    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    // Convert base64url to binary
    const base64 = signatureB64.replace(/-/g, "+").replace(/_/g, "/");
    const padLength = (4 - (base64.length % 4)) % 4;
    const padded = base64 + "=".repeat(padLength);
    const sigBinary = atob(padded);
    const sigBytes = new Uint8Array(sigBinary.length);
    for (let i = 0; i < sigBinary.length; i++) {
      sigBytes[i] = sigBinary.charCodeAt(i);
    }

    const dataBytes = encoder.encode(`${headerB64}.${payloadB64}`);
    const isValid = await crypto.subtle.verify("HMAC", key, sigBytes, dataBytes);
    if (!isValid) return null;

    const payloadPadded = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const payloadPad = (4 - (payloadPadded.length % 4)) % 4;
    const payloadJson = atob(payloadPadded + "=".repeat(payloadPad));
    const payload = JSON.parse(payloadJson);

    // Expiry check
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  // Enforce HTTPS in production when behind reverse proxies / load balancers (exclude local testing)
  if (process.env.NODE_ENV === "production") {
    const host = req.headers.get("host") || req.nextUrl.host;
    const isLocalhost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
    const proto = req.headers.get("x-forwarded-proto");
    if (!isLocalhost && proto && proto.toLowerCase() === "http") {
      return NextResponse.redirect(`https://${host}${pathname}${req.nextUrl.search}`, 301);
    }
  }

  // 1. Edge-Level Admin & Staff Protection
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    const sessionCookie = req.cookies.get(TOKEN_NAME)?.value;

    let isAuthorized = false;
    if (sessionCookie) {
      const payload = await verifyJwtEdge(sessionCookie, AUTH_SECRET);
      if (
        payload &&
        ["ADMIN", "SUPER_ADMIN", "MANAGER", "SUPPORT"].includes(payload.role?.toUpperCase())
      ) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("error", "admin_unauthorized");
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 1.1 Edge-Level Customer Account Protection
  if (pathname.startsWith("/account")) {
    const sessionCookie = req.cookies.get(TOKEN_NAME)?.value;
    let isAuthorized = false;
    if (sessionCookie) {
      const payload = await verifyJwtEdge(sessionCookie, AUTH_SECRET);
      if (payload && payload.id) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. CSRF Origin Protection on mutating API calls (except webhooks)
  if (
    pathname.startsWith("/api") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
    !pathname.includes("/webhook")
  ) {
    const origin = req.headers.get("origin");
    const referer = req.headers.get("referer");
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";

    const trusted = new Set<string>();
    trusted.add(req.nextUrl.origin);
    if (siteUrl) {
      try { trusted.add(new URL(siteUrl).origin); } catch {}
    }
    if (process.env.NODE_ENV !== "production") {
      trusted.add("http://localhost:3000");
      trusted.add("http://127.0.0.1:3000");
    }

    let originOk = false;
    if (origin) {
      originOk = trusted.has(origin);
    } else if (referer) {
      try {
        originOk = trusted.has(new URL(referer).origin);
      } catch {}
    } else if (process.env.NODE_ENV !== "production") {
      originOk = true;
    }

    if (!originOk) {
      return new NextResponse(
        JSON.stringify({ success: false, error: "Cross-Site Request Forgery (CSRF) origin verification failed" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // 3. Response Creation with Comprehensive Security Headers
  const response = NextResponse.next();
  const requestId = req.headers.get("x-request-id") || `req_${Date.now()}`;
  response.headers.set("X-Request-Id", requestId);

  // Frame protection: supports SAMEORIGIN (recommended default for same-origin preview/iframes)
  // and DENY (strict zero-embedding via FRAME_OPTIONS=DENY)
  const frameOption = process.env.FRAME_OPTIONS?.toUpperCase() === "DENY" ? "DENY" : "SAMEORIGIN";
  const frameAncestors = frameOption === "DENY" ? "frame-ancestors 'none'" : "frame-ancestors 'self'";

  // Defense-in-depth headers
  response.headers.set("X-Frame-Options", frameOption);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(self 'https://checkout.razorpay.com')"
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );

  // Content-Security-Policy
  const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://apis.google.com https://*.firebaseapp.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.firebaseapp.com https://accounts.google.com",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    frameAncestors,
  ].join("; ");

  response.headers.set("Content-Security-Policy", cspHeader);

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:jpg|jpeg|gif|png|svg|ico|webp|avif|woff2|woff|ttf)$).*)",
  ],
};
