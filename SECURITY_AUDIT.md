# SIDZIL E-COMMERCE PRODUCTION SECURITY AUDIT REPORT

**Target Application:** SIDZIL Luxury & Streetwear E-Commerce Platform  
**Audit Date:** September 2026  
**Auditor:** Lead Security & Senior Full-Stack Engineer  
**Scope:** Full-Stack Repository (`app/`, `server/`, `lib/`, `prisma/`, `middleware.ts`, configs)  
**Status:** Audit Completed — Active Remediation in Progress

---

## 1. Executive Summary

A comprehensive architectural and code-level security inspection was conducted across the SIDZIL e-commerce application. The platform is built on Next.js 14 (App Router), TypeScript, SQLite (via Prisma ORM for local/development), Razorpay payment gateway integration, and JWT/cookie-based session state.

While foundational security patterns exist (such as server-side price recalculation, atomic transactions for orders, and edge middleware role checks), critical vulnerabilities and architectural gaps were identified. These include:
- Missing Two-Factor Authentication (MFA/TOTP) for administrators.
- Inadequate RBAC granularity across admin endpoints and lack of resource-level ownership validation (IDOR/BOLA) on payment creation and order verification.
- Insufficient rate limiting on sensitive endpoints (coupon validation, reviews, password reset).
- Hardcoded fallback secrets in authentication and payment modules.
- Lack of centralized CSRF protection and origin verification for state-changing API endpoints.
- Unsanitized user inputs in product reviews and contact inquiries risking stored XSS.
- Unhandled deletion cascades in coupon and product administrative deletion endpoints.
- Dependency advisories in Next.js 14 and PostCSS.

---

## 2. Platform Architecture & Stack Discovery

| Component | Technology / Implementation |
| :--- | :--- |
| **Frontend Framework** | Next.js 14.2.35 App Router (React 18, Tailwind CSS, Framer Motion) |
| **Backend Framework** | Next.js Route Handlers (Node.js runtime, Edge middleware) |
| **Programming Language** | TypeScript 5 (Strict Mode) |
| **Database & ORM** | SQLite (`prisma/dev.db`) locally / PostgreSQL ready via Prisma 5.22 |
| **Authentication** | Custom JWT stored in HttpOnly cookies (`sidzil_session`), bcryptjs password hashing |
| **Authorization / RBAC** | Role field on `User` (`CUSTOMER`, `ADMIN`, `SUPER_ADMIN`), Edge middleware + `server/admin-guard.ts` |
| **Payment Gateway** | Razorpay REST API & Hosted Checkout (with Demo fallback mode) |
| **File Storage** | Local filesystem under `public/uploads/` with MIME and magic-byte validation |
| **Email Service** | Resend API integration with mock fallback (`server/email.ts`) |
| **Security Middleware** | Edge middleware (`middleware.ts`) enforcing HSTS, CSP, X-Frame-Options, Permissions-Policy |

---

## 3. Current Security Controls

The application already demonstrates several strong security foundations:
1. **Server-Side Price Calculation:** In `server/orders.ts` and `server/cart.ts`, item prices, subtotals, shipping thresholds, and discounts are fetched and computed exclusively from the database. Client prices are completely ignored.
2. **Atomic Inventory Reservation:** Order creation runs inside Prisma `$transaction`, deducting stock and logging `InventoryTransaction` records atomically.
3. **Idempotency Support:** `Order.idempotencyKey` prevents duplicate checkout submissions.
4. **Payment Signature Verification:** `server/payments.ts` validates HMAC-SHA256 signatures using `crypto.timingSafeEqual`.
5. **Magic-Byte Image Validation:** `app/api/admin/upload/route.ts` inspects binary headers for JPEG, PNG, WEBP, and AVIF, and explicitly rejects SVGs to block SVG-based stored XSS.
6. **Edge Role Inspection:** `middleware.ts` inspects JWT tokens on edge requests to `/admin/*`.

---

## 4. Identified Vulnerabilities & Missing Controls

### 4.1. Authentication Risks (CRITICAL)
- **Hardcoded Secret Fallback:** Both `middleware.ts` and `lib/auth.ts` define:
  ```ts
  const AUTH_SECRET = process.env.AUTH_SECRET || "sidzil-default-secret-production-2026-key";
  ```
  If `AUTH_SECRET` is unset, an attacker can forge admin JWTs using this static secret.
- **No MFA for Administrative Accounts:** Administrators authenticate solely with email and password. There is no Multi-Factor Authentication (TOTP / RFC 6238).
- **Session Revocation & Rotation Gap:** Tokens are stateless JWTs with a 7-day validity. Changing passwords or revoking compromised sessions does not immediately invalidate outstanding tokens without a token blacklist or session versioning mechanism.
- **Account Lockout Missing:** No account lockout after repeated failed login attempts, enabling credential stuffing.

### 4.2. Authorization & RBAC Risks (HIGH)
- **Coarse-Grained Roles:** Roles are limited to string comparisons (`ADMIN` vs `SUPER_ADMIN` vs `CUSTOMER`). There is no granular permission matrix (e.g. `orders.refund`, `coupons.delete`, `products.create`, `admin.security`).
- **Support Staff Role Missing:** Staff cannot be provisioned with read-only or customer support roles (`SUPPORT`, `MANAGER`) without granting full administrative privileges.

### 4.3. IDOR / BOLA Risks (HIGH)
- **Payment Order Creation (`/api/payments/razorpay/create-order`):** Accepts `{ orderId }` without verifying whether the requesting user owns that order or is an administrator.
- **Order Details Retrieval:** While `/api/orders` restricts listing to the logged-in user, guest order lookup queries `orderNumber` and `email` without rate limiting or brute-force prevention.

### 4.4. E-Commerce & Coupon Abuse Risks (HIGH)
- **Coupon Validation Brute-Force (`/api/coupons/validate`):** No rate limiting is applied to the coupon validation endpoint. An automated bot can brute-force promotional codes.
- **Coupon Deletion Cascade:** `DELETE /api/admin/coupons?id=...` fails with an unhandled 500 error if `CouponUsage` records exist due to database foreign key constraints.

### 4.5. CSRF & API Protection Risks (MEDIUM)
- **CSRF Defense Incomplete:** While `SameSite=Lax` cookies protect top-level navigations, API mutating routes (`POST`, `PUT`, `DELETE`, `PATCH`) lack strict Origin / Referer validation headers or anti-CSRF token verification against cross-origin fetch attacks.
- **Rate Limiting Incompleteness:** Endpoints for submitting reviews (`/api/reviews`), contacting support (`/api/contact`), and newsletter subscriptions have minimal or missing rate limiting.

### 4.6. Input Validation & XSS Risks (MEDIUM)
- **Review Content Unsanitized:** `title` and `comment` fields in `/api/reviews` lack HTML stripping/sanitization and upper length boundaries, creating risks of DOM XSS and payload bloating.
- **Admin Settings Schema:** `app/api/admin/settings/route.ts` lacks strict Zod schema validation on `PUT` requests compared to `brand/route.ts`.

### 4.7. Error Handling & Information Leakage (MEDIUM)
- **Raw Error Message Exposure:** Several endpoints return `err.message` in error responses, which could leak internal database schema details or filepath traces in unexpected crash scenarios.

### 4.8. Dependency Risks (MEDIUM)
- `npm audit` flags 5 advisories (Next.js 14 and PostCSS). Upgrading major Next.js versions can introduce breaking router changes; these should be tracked, patched via safe point releases, and mitigated with strict input validation and defense-in-depth headers.

---

## 5. Security Action Plan

The remediation plan will implement the complete defense-in-depth architecture across the remaining phases:

1. **Phase 2 & 15:** Implement centralized API Security Middleware (`lib/security-guard.ts`) providing request-ID tracing, origin verification (CSRF), unified rate limiting, safe error handling, and input sanitization.
2. **Phase 3, 4 & 35:** 
   - Enforce cryptographically strong secrets with mandatory production checks.
   - Implement RFC 6238 TOTP Multi-Factor Authentication with QR setup, verification, and SHA-256 hashed emergency recovery codes.
   - Implement account lockout protection and password reset workflows.
3. **Phase 5 & 6:**
   - Centralize Role-Based Access Control (RBAC) supporting `CUSTOMER`, `SUPPORT`, `MANAGER`, `ADMIN`, `SUPER_ADMIN` with granular permissions (`products.*`, `orders.*`, `coupons.*`, `users.*`, `audit.*`).
   - Fix IDOR in payment and order endpoints with strict ownership verification.
4. **Phase 7, 10, 11 & 14:**
   - Rate limit coupon validation and sanitize review submissions.
   - Add safe soft-deletion/dependency checking for coupons and products.
5. **Phase 12, 13, 27 & 28:**
   - Add `WebhookEvent` recording for replay-resistant, idempotent webhook handling.
   - Expand `AuditLog` to record actor, action, resource, IP address, user agent, request ID, and status.
6. **Phase 30 & 37:**
   - Sanitize `.env.example`.
   - Provide `/BACKUP_RECOVERY.md`, `/SECURITY.md`, `/THREAT_MODEL.md`, and automated security regression test suites.
