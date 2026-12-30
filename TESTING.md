# SIDZIL — Automated Testing Architecture & Execution Guide

## 1. Test Architecture Overview

SIDZIL uses native Node.js test runner (`node:test`) paired with `tsx` for TypeScript execution. This provides zero-config, blazing-fast unit and integration testing without bulky test runners.

```
tests/
├── auth-security.test.ts          # Password policy, bcrypt, JWT rotation, TOTP & recovery codes
├── rbac-authorization.test.ts     # Role matrix, staff boundaries, BOLA/IDOR protection
├── payment-security.test.ts       # Razorpay HMAC verification, tampered signatures, webhooks
├── cart-coupons.test.ts           # Order calculation, coupon caps, free shipping threshold
└── inventory-concurrency.test.ts  # Race condition simulation, atomic stock decrement, idempotency
```

---

## 2. Running Tests

```bash
# Execute entire test suite
npm test

# Run a specific test suite
npx tsx --test tests/payment-security.test.ts
npx tsx --test tests/rbac-authorization.test.ts
```

---

## 3. Test Coverage Matrix

| Test Suite | Focus Area | Critical Assertions |
| :--- | :--- | :--- |
| **Auth Security** | NIST/OWASP Compliance | Password rules (8+ chars, upper, lower, digit, symbol); Bcrypt salted hashes; Timing-safe comparisons; JWT claims; RFC 6238 TOTP window drift; Single-use recovery code burn. |
| **RBAC / Authorization** | BOLA / IDOR / Privilege Escalation | Customer blocked from staff APIs; Cross-tenant IDOR access denied; Role permission boundaries; Denial-by-default for unauthenticated requests. |
| **Payment Security** | Gateway Integrity | HMAC-SHA256 signature verification; Tampered order/payment ID rejection; Webhook signature verification; Demo signature blocked in production. |
| **Cart & Coupons** | Business Rules | Subtotal summing; Percentage discount calculation; Max discount ceiling; Minimum order requirements; Free shipping boundary. |
| **Inventory Concurrency** | Race Conditions | Concurrent purchases cannot result in negative stock; Idempotency keys prevent duplicate order generation. |
