# SIDZIL THREAT MODEL (STRIDE METHODOLOGY)

**System:** SIDZIL Luxury Streetwear E-Commerce Platform  
**Target:** Production Web & API Infrastructure  
**Methodology:** Microsoft STRIDE & OWASP Top 10

---

## 1. Asset Inventory & Trust Boundaries

### High-Value Assets
- Customer Personally Identifiable Information (PII): Names, email addresses, phone numbers, delivery addresses.
- Authentication Credentials: Password hashes, JWT secrets, TOTP secrets, recovery codes.
- Financial Transactions & Revenue: Order totals, payment signatures, coupon discount amounts.
- Database & Storage: Inventory quantities, catalog pricing, administrative audit trails.

### Trust Boundaries
1. **TB-1: External Client Browser → Edge Proxy / Middleware** (Public Internet to Edge CDN/HTTPS)
2. **TB-2: Edge Middleware → Next.js Route Handlers** (Edge worker to server-side Node.js runtime)
3. **TB-3: Route Handlers → SQLite / PostgreSQL Database** (Backend application to persistent datastore)
4. **TB-4: Application → External Services** (Razorpay, Resend Email, Image CDNs)

---

## 2. STRIDE Threat Analysis Matrix

| ID | Threat Category | Threat Description | Attack Surface | Impact | Implemented Mitigation | Detection & Recovery |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **T-01** | **Spoofing** | Attacker attempts to forge JWT session tokens to impersonate admins | `sidzil_session` cookie | Complete administrative account takeover | Strong 32+ char secret enforcement, Web Crypto HMAC-SHA256 signature verification, Edge middleware validation, session versioning (`tokenVersion`). | `AuditLog` records unauthorized access attempts; rotate `AUTH_SECRET` immediately. |
| **T-02** | **Spoofing** | Fake payment confirmation sent by customer client | `POST /api/payments/razorpay/verify` | Free orders / Revenue loss | Backend never trusts frontend `paymentSuccess=true`. Server verifies HMAC-SHA256 payment signature using `crypto.timingSafeEqual`. | Reconciliation mismatch alerts; order status remains `PLACED` until verified. |
| **T-03** | **Tampering** | Customer manipulates cart item price or total in HTTP request | `POST /api/checkout` | Customer pays ₹1 for ₹5,000 apparel | All prices, discounts, taxes, and shipping rates are retrieved and recalculated server-side from `ProductVariant` DB rows. Client-submitted prices are discarded. | Error logged on invalid amounts; transaction rolled back. |
| **T-04** | **Tampering** | Stored XSS injection via customer review or contact form | `POST /api/reviews`, `POST /api/contact` | Session hijacking of viewing admins, defacement | Input sanitized via `sanitizeInput()`, stripping `<script>`, `<iframe>`, event handlers; Content-Security-Policy (CSP) blocks inline script execution. | CSP violation reporting; sanitize on input and escape on output. |
| **T-05** | **Repudiation** | Rogue admin alters stock, deletes orders, or changes prices without trace | Admin API routes (`/api/admin/*`) | Unauthorized store alteration, fraud | Immutable `AuditLog` captures `adminId`, `adminEmail`, `action`, `resourceId`, `ipAddress`, `requestId`, and timestamp on all mutations. | Periodic audit log exports to offsite read-only storage. |
| **T-06** | **Information Disclosure** | IDOR / BOLA: Customer A views or pays for Customer B's order | `/api/orders`, `/api/payments/razorpay/*` | PII leak, unauthorized access | `canAccessResource()` verifies `order.userId === currentUser.id` or user possesses `orders.read`/`orders.update` permissions. | 403 Forbidden logged with IP and target resource ID. |
| **T-07** | **Information Disclosure** | Stack traces or database queries leaked in API error responses | All API endpoints | Internal architecture mapping | Centralized error handler (`handleApiError`) catches exceptions, logs full stack to server, and returns generic error with `requestId`. | Error telemetry monitoring; debug mode disabled in production. |
| **T-08** | **Denial of Service** | Credential stuffing or brute-force coupon enumeration | `/api/auth/login`, `/api/coupons/validate` | Service disruption, promotional code leakage | Endpoint-specific rate limiting (`RateLimiters.auth`, `RateLimiters.coupon`), account lockout after 5 consecutive failures for 15 minutes. | 429 Too Many Requests alerts, IP rate limiting. |
| **T-09** | **Elevation of Privilege** | Low-privilege support staff attempts product or coupon deletion | `/api/admin/products`, `/api/admin/coupons` | Unauthorized destructive operations | Granular RBAC permissions (`requirePermission("products.delete")`, `requirePermission("coupons.delete")`); Super Admin required for order purge. | 403 Forbidden audit events; role elevation blocked at server level. |
| **T-10** | **Replay Attack** | Attacker intercepts and replays valid Razorpay webhook event | `POST /api/payments/razorpay/webhook` | Duplicate balance credit / double shipping | Replay-resistant `WebhookEvent` table tracks unique `eventId` within database transactions. Duplicate event IDs are ignored. | Replay log notice; database constraint prevents duplicate insertion. |
| **T-11** | **Supply Chain** | Compromised npm package introduces malicious payload | `node_modules` | Backdoor injection | Automated `npm audit` in CI pipeline; package lockfile integrity checking; minimal runtime dependency footprint. | CI pipeline halts on critical security vulnerabilities. |
| **T-12** | **File Upload Exploitation** | Attacker uploads web shell disguised as JPEG (`shell.php`, SVG XSS) | `POST /api/admin/upload` | Remote code execution / Stored XSS | Binary magic-byte header inspection (JPEG, PNG, WEBP, AVIF); SVG uploads blocked; randomized storage filename; safe extension generation. | Upload directory isolated from script execution engines. |

---

## 3. Threat Mitigation Summary & Verification Checklist

- [x] Zero Trust client pricing verified server-side.
- [x] TOTP MFA implemented for administrative authentication.
- [x] Timing-safe signature checks for payment gateway transactions.
- [x] Replay-resistant webhook processing with `WebhookEvent` tracking.
- [x] Role-Based Access Control (RBAC) enforced on all administrative routes.
- [x] IDOR protections enforced on orders and payments.
- [x] XSS sanitization and CSP headers deployed.
- [x] Account lockout and rate limiting active.
- [x] Parameterized database queries via Prisma ORM preventing SQL injection.
