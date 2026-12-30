# SIDZIL SECURITY POLICY & ARCHITECTURE

**Application:** SIDZIL High-End Apparel E-Commerce Platform  
**Version:** 1.0.0-PROD-HARDENED  
**Status:** Active Security Enforcement

---

## 1. Security Architecture & Threat Defense

SIDZIL adheres to a strict Defense-in-Depth, Zero-Trust architectural model:

```
CLIENT (Browser)
   │ (HTTPS / TLS 1.3)
   ▼
EDGE REVERSE PROXY & CDN (Cloudflare / Edge Middleware)
   ├── HSTS, CSP, X-Frame-Options, Nosniff, Permissions-Policy
   ├── CSRF Origin & Referer Validation
   └── Edge-level Admin Route Protection
   ▼
AUTHENTICATION & AUTHORIZATION
   ├── HttpOnly, SameSite=Lax, Secure Session Cookies (JWT)
   ├── Session Invalidation via Database `tokenVersion` Rotation
   ├── RFC 6238 TOTP Multi-Factor Authentication (MFA)
   ├── Account Lockout (5 failed attempts = 15-minute freeze)
   └── Server-Side RBAC (CUSTOMER, SUPPORT, MANAGER, ADMIN, SUPER_ADMIN)
   ▼
API VALIDATION & BUSINESS LOGIC GUARDS
   ├── Centralized Zod Schema Validation
   ├── Strict IDOR / BOLA Ownership Verification
   ├── Invariant Server-Side Price Calculation (Zero Client Trust)
   ├── Atomic Inventory Deduction & Row Locking (`$transaction`)
   ├── Endpoint-Specific Rate Limiting
   └── Timing-Safe HMAC-SHA256 Payment Verification & Webhook Replay Protection
   ▼
DATABASE & AUDIT LAYER
   ├── Parameterized Queries via Prisma ORM
   ├── Immutable Security Audit Logging (`AuditLog`)
   └── Idempotent Webhook Ledger (`WebhookEvent`)
```

---

## 2. Authentication & Credential Standards

- **Password Hashing:** Passwords hashed with `bcrypt` using 12 salt rounds. Plaintext passwords are never stored, logged, or returned via APIs.
- **Password Complexity:** Enforces minimum 8 characters, with lowercase, uppercase, numeric, and special character requirements.
- **Two-Factor Authentication (MFA):** Implements RFC 6238 standard TOTP. Staff accounts can enroll via QR codes and generate SHA-256 hashed one-time backup recovery codes.
- **Session Revocation:** Changing passwords, resetting credentials, or logging out immediately increments `User.tokenVersion`, invalidating tokens across all active devices.
- **Account Lockout:** Five consecutive incorrect passwords freeze the account for 15 minutes to counter brute-force and credential-stuffing attacks.

---

## 3. Financial & Order Integrity Controls

- **Zero Trust Pricing:** Frontend prices, subtotals, discounts, taxes, and shipping rates are never trusted. All values are recalculated dynamically from the database.
- **Atomic Transactions:** Order creation and inventory deduction are executed inside Prisma database transactions to eliminate race conditions and overselling.
- **Idempotency Keys:** Duplicate order submissions and rapid double-clicks are rejected using unique `idempotencyKey` values.
- **Payment Verification:** Razorpay gateway signatures are verified using `crypto.timingSafeEqual` with HMAC-SHA256. Webhooks require signature verification and are processed through a deduplication ledger (`WebhookEvent`).

---

## 4. Authorization & RBAC Matrix

| Role | Products | Orders | Coupons | Inventory | Users | Audit / Settings |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **CUSTOMER** | Read | Self | Validate | - | Self | - |
| **SUPPORT** | Read | Read / Update | Read | Read | Read | - |
| **MANAGER** | Read / Write | Read / Update / Refund | Read / Write | Read / Write | Read | Audit Read |
| **ADMIN** | Full | Full | Full | Full | Read / Update | Full |
| **SUPER_ADMIN**| Full | Full + Purge | Full | Full | Full | Full + Security |

---

## 5. Security Vulnerability Reporting

If you identify a potential security vulnerability within the SIDZIL platform:
1. **Email:** Send full technical details, reproduction steps, and proof-of-concept to `security@sidzil.com`.
2. **Responsible Disclosure:** Please allow 48 hours for our security engineering team to acknowledge receipt and 14 days for remediation before public disclosure.
3. **Safe Harbor:** Security researchers acting in good faith who do not disrupt production operations or access customer PII will not face legal action.
