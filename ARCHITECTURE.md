# SIDZIL — Full-Stack Production Architecture

## 1. System Overview

SIDZIL is an editorial streetwear apparel e-commerce platform built with Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL, Redis, and Razorpay.

```
SIDZIL Platform
├── Frontend
│   ├── Storefront (App Router, React Server Components, Framer Motion)
│   ├── Customer Dashboard (/account: Orders, Wishlist, Addresses, Security)
│   └── Admin Portal (/admin: Catalog, Inventory, Fulfillment, Analytics, Audits)
│
├── Edge & Security Tier
│   ├── Next.js Edge Middleware (HTTPS redirection, Security Headers, JWT Verification)
│   ├── Upstash / Redis Token Bucket Rate Limiting
│   └── Centralized RBAC Service (Server-side Object-Level Authorization)
│
├── Backend Services
│   ├── Authentication Service (Argon2id/bcrypt, RFC 6238 TOTP MFA, Token Invalidation)
│   ├── Payment Engine (Razorpay Order creation, HMAC-SHA256 signature verification)
│   ├── Webhook Service (Idempotent event log, replay protection, state machine)
│   ├── Delivery Service (Multi-carrier shipment factory, webhook tracker)
│   ├── Image Storage Service (Multi-provider Cloudinary / Supabase / CDN)
│   └── Transactional Email Service (Resend API)
│
└── Data Tier
    ├── PostgreSQL Primary Database (Neon / Supabase / Prisma ORM)
    └── Redis Cache & Rate-Limiter (Upstash / ioredis fallback)
```

---

## 2. Security Architecture

1. **Authentication & Session Lifecycle**:
   - Passwords hashed using bcrypt (cost factor 12) with OWASP/NIST complexity validation.
   - Sessions encoded as HTTP-only, Secure, SameSite=Lax JWT cookies.
   - Tokens carry `tokenVersion` allowing instant user-wide session invalidation on password change or compromise.
   - RFC 6238 TOTP Multi-Factor Authentication with SHA-256 hashed single-use recovery codes.
   - Firebase Google Authentication verified server-side via Google Identity Toolkit API.

2. **Authorization & RBAC**:
   - Centralized `canAccessResource` and `hasPermission` services in `lib/rbac.ts`.
   - Explicit permissions matrix across 5 roles: `CUSTOMER`, `SUPPORT`, `MANAGER`, `ADMIN`, `SUPER_ADMIN`.
   - Broken Object-Level Authorization (BOLA/IDOR) strictly prohibited: every query filters by `userId` or checks verified staff permissions.
   - Mass-assignment prohibited via strict Zod input schemas.

3. **Payment & Webhook Security**:
   - Orders generated server-side with verified database pricing.
   - Signature verification uses `crypto.timingSafeEqual` against HMAC-SHA256 digests.
   - Webhooks processed transactionally via `WebhookEvent` table for strict idempotency and zero duplicate execution.
   - Rejects payment updates on `CANCELLED` orders.

4. **Media & File Security**:
   - Uploads inspected for genuine image magic bytes (JPEG, PNG, WebP, AVIF).
   - Scripts, SVG, HTML, and executables rejected to prevent Stored XSS.
   - Filenames randomized with `crypto.randomUUID()`. No binary data stored in database.

---

## 3. API Directory & Namespaces

- `/api/auth/*` — Register, login, logout, Google OAuth verification, password reset, MFA.
- `/api/me/*` — Authenticated customer profile, addresses, cart, wishlist, orders, notifications.
- `/api/products/*` — Catalog, product details, facets, and reviews.
- `/api/cart/*` — Guest and customer cart synchronization.
- `/api/checkout/*` — Idempotent transactional checkout with atomic stock reservation.
- `/api/payments/*` — Razorpay order generation, signature verification, and webhooks.
- `/api/orders/*` — Customer and guest order tracking and shipment status.
- `/api/admin/*` — Guarded administrative endpoints (RBAC, product matrix, inventory, coupons).
- `/api/health/*` — Liveness and readiness probes for infrastructure monitoring.
