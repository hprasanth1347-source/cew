# SIDZIL — Full-Stack Fashion E-Commerce Platform
> **TAGLINE: WEAR YOUR STORY**

A production-ready full-stack fashion e-commerce platform built for the streetwear brand **SIDZIL**, featuring an editorial warm brown/beige aesthetic, high-performance architecture, complete administrative controls, multi-attribute product matrix, live cart and transactional order processing.

---

## 1. Brand Identity & Visual System

- **Brand:** SIDZIL
- **Tagline:** WEAR YOUR STORY
- **Palette:**
  - Primary Brown: `#6B4633`
  - Dark Brown: `#4B2F23`
  - Deep Chocolate: `#35221A`
  - Soft Beige: `#E7D6C1`
  - Light Beige: `#F1E5D5`
  - Cream: `#F7F0E6`
  - Off White: `#FFF9F1`
  - Dark Text: `#2B1B14`
  - Taupe: `#B89F87`

---

## 2. Technology Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend:** Next.js Route Handlers & Server Actions, Node.js runtime.
- **Database & ORM:** PostgreSQL compatible (Neon / Supabase) + local zero-config SQLite (`dev.db`), Prisma ORM (`@prisma/client@5.22.0`).
- **Authentication & Security:** Argon2id / bcrypt password hashing, HTTP-only secure cookie sessions, JWT, Role-Based Access Control (RBAC), rate-limiting middleware, input validation with Zod.
- **Payments:** Razorpay integration (Order generation, HMAC-SHA256 signature verification, webhooks, and zero-downtime test mode fallback).
- **Email Delivery:** Resend transactional email architecture with branded HTML templates.
- **Testing:** Native Node.js test runner with TypeScript assertion harness (`tests/*.test.ts`).

---

## 3. Quick Start (Local Setup)

### Prerequisites
- Node.js 18.x or 20+
- npm 9+

### 1. Clone & Install Dependencies
```bash
git clone <repo-url> sidzil
cd sidzil
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default local settings in `.env` are pre-configured to use the local SQLite database (`file:./dev.db`) with instant mock payment fallback.

### 3. Initialize & Seed Database
```bash
npx prisma db push
npm run seed
```

This creates the database tables and populates:
- **Admin account:** `admin@sidzil.com` (Role: `SUPER_ADMIN`)
- **Customer account:** `arjun@sidzil.com` (Role: `CUSTOMER`)
- 6 Categories: Hoodies, T-Shirts, Cargo Pants, Jackets, Shirts, Accessories
- 6 Collections: New Drop, Essentials, Street Collection, Oversized, Winter Collection, Limited Edition
- 8 Core Garments with complete size variants (XS, S, M, L, XL, XXL)
- Active coupons: `STORY10` (10% off), `WELCOME200` (₹200 off), `VIP500` (₹500 off)
- Verified reviews and demo order `SID-2026-000001`

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 4. Default Seeded Credentials

| Account Role | Email Address | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@sidzil.com` | `Admin@Sidzil2026!` | Full access to `/admin` dashboard, catalog, inventory, coupons, orders, audit logs |
| **Customer** | `arjun@sidzil.com` | `Customer@123!` | Storefront customer, cart, wishlist, orders, checkout, profile |

---

## 5. Main Storefront Pages & Admin Routes

### Storefront Routes
- `/`: Cinematic fashion homepage (Hero reveal, preloader, category grid, lookbook, marquee, testimonials)
- `/shop`: Interactive catalogue with multi-facet filters (category, collection, size, color, price) and sorting
- `/products/[slug]`: Rich editorial product view with size selector, image zoom, size guide, reviews
- `/collections`: Curated capsules overview
- `/collections/[slug]`: Specific collection pieces
- `/cart`: Cart overview with promo codes and live checkout drawer
- `/checkout`: Multi-step checkout with Razorpay payment flow
- `/wishlist`: Persistent customer / guest wishlist
- `/search`: Instant debounced search with suggestions
- `/about`: Brand manifesto and editorial background
- `/contact`: Customer care and message dispatch
- `/account`: User dashboard with order history
- `/account/profile`: Shipping address and personal detail manager
- `/account/orders/[id]`: Order tracking with animated milestone progress
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`
- `/privacy`, `/terms`, `/shipping`, `/returns`, `/size-guide`
- `/not-found` (Custom 404), `/error` (Custom 500)

### Full Control Admin Panel (`/admin`)
- `/admin`: Executive overview with KPI cards, revenue charts, and quick actions
- `/admin/products`: Product table with visibility toggles, direct edit, and deletions
- `/admin/products/new`: Add new catalog piece with 6-size auto variant generation
- `/admin/products/[id]`: Edit existing piece title, pricing, tags, and stock
- `/admin/inventory`: Multi-variant stock balances with live inline adjustments
- `/admin/orders`: Customer orders list with status filters (Placed, Packed, Shipped, Delivered)
- `/admin/orders/[id]`: Order detail with item line breakdown, shipping address, and tracking update
- `/admin/categories`: Create, organize, and delete catalog categories
- `/admin/coupons`: Coupon rules engine (Percentage / Fixed, min order, expiry, usage caps)
- `/admin/reviews`: Customer reviews moderation queue with Approve / Hide controls
- `/admin/customers`: Customer directory with lifetime value (LTV) and total orders
- `/admin/analytics`: Daily sales breakdowns, average basket metrics, top performers
- `/admin/settings`: Brand metadata, free shipping thresholds, and integration health
- `/admin/audit-logs`: Immutable security audit log of every administrative action

---

## 6. Architecture & Security Checklist

1. **Server-Side Recalculation:** Client prices, discounts, and subtotals are never trusted. All totals are recomputed on the backend during order placement.
2. **Stock Verification in DB Transactions:** Stock balance checks and deductions occur inside atomic Prisma `$transaction` blocks to prevent overselling.
3. **Payment Idempotency:** Order creation verifies payment gateway signatures using HMAC-SHA256 and caches processed signatures to guarantee that replay requests do not create duplicate orders.
4. **Role-Based Server Guards:** Admin routes (`/admin/*`) and API endpoints (`/api/admin/*`) are protected at the server runtime via `requireAdmin()`.
5. **Auditing:** Every administrative mutation (product creation, stock alteration, coupon deletion, review approval) logs to the `AuditLog` table with timestamp, admin email, and mutation payload.

---

## 7. Production Deployment (Vercel & Neon / Supabase)

### Database: PostgreSQL
1. Switch `prisma/schema.prisma` datasource provider from `"sqlite"` to `"postgresql"` (or use `prisma/schema.postgresql.prisma`).
2. Set `DATABASE_URL` in your Vercel project settings to your Neon or Supabase connection string.
3. Run migrations:
```bash
npx prisma db push
npm run seed
```

### Environment Variables
Configure the following in your production environment:
- `DATABASE_URL`: PostgreSQL connection URL
- `AUTH_SECRET`: Random 32+ character string (`openssl rand -base64 32`)
- `RAZORPAY_KEY_ID`: Razorpay public key (`rzp_live_...`)
- `RAZORPAY_KEY_SECRET`: Razorpay secret key
- `RESEND_API_KEY`: Resend API key (`re_...`)
- `NEXT_PUBLIC_SITE_URL`: `https://sidzil.com`

---

## 8. Automated Testing

Run the automated test suite verifying cart calculations, coupon logic, shipping thresholds, and order idempotency:
```bash
npm test
```
