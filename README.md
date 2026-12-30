<div align="center">

<img src="./public/cew-logo.jpg" alt="CEW Monogram Logo" width="120" style="border-radius: 12px;" />

# **C E W**
### *Wear Your Story.*

<p>
  <strong>Luxury Minimalist Streetwear &amp; Modern Fashion E-Commerce Platform</strong><br/>
  Engineered with architectural typography, heavyweight aesthetics, and production-grade full-stack security.
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-14.2_App_Router-251711?style=for-the-badge&logo=nextdotjs&logoColor=FAF9F6" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-6B4633?style=for-the-badge&logo=typescript&logoColor=FAF9F6" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-5.22-35221A?style=for-the-badge&logo=prisma&logoColor=E7D6C1" alt="Prisma" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-251711?style=for-the-badge&logo=tailwindcss&logoColor=E7D6C1" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Tests-25%2F25_Passing-6B4633?style=for-the-badge" alt="Tests" />
</p>

<p>
  <a href="#-the-atelier-design-system">Design System</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-production-deployment">Deploy</a>
</p>

</div>

---

> *"Volume without structure is laziness. We engineer every pixel and every garment with precision."*

---

## ✦ The Atelier Design System

**CEW** pairs warm architectural tones with refined editorial typography to deliver a timeless, gallery-like shopping experience.

### Color Palette

| Token | Hex | Swatch | Role |
| :--- | :---: | :---: | :--- |
| **Deep Espresso** | `#251711` | ![#251711](https://via.placeholder.com/18/251711/251711.png) | Primary ink, brand wordmark, primary CTAs |
| **Dark Chocolate** | `#35221A` | ![#35221A](https://via.placeholder.com/18/35221A/35221A.png) | Deep surfaces, active borders, footer accents |
| **Warm Bronze** | `#6B4633` | ![#6B4633](https://via.placeholder.com/18/6B4633/6B4633.png) | Secondary copy, focus rings, monogram accents |
| **Champagne Sand** | `#E7D6C1` | ![#E7D6C1](https://via.placeholder.com/18/E7D6C1/E7D6C1.png) | Hairline borders, editorial highlights |
| **Soft Ivory** | `#FAF9F6` | ![#FAF9F6](https://via.placeholder.com/18/FAF9F6/FAF9F6.png) | Primary canvas & luxury light surfaces |

### Typography Pairing

- **Display & Headings:** `Cormorant Garamond` — High-contrast editorial serif with wide uppercase tracking.
- **Editorial Accents:** `Playfair Display` — Sweeping italic focal words.
- **Body & Interface:** `Plus Jakarta Sans` — Crisp, airy readability across product cards and forms.
- **Micro-Labels & Data:** `JetBrains Mono` — Technical GSM specs, SKUs, and uppercase navigation labels.

---

## ✦ Architecture

```mermaid
flowchart LR
    U["Customer / Admin"] --> N["Next.js 14 App Router<br/>(68 Routes & Edge Middleware)"]
    N --> UI["Editorial Frontend<br/>Tailwind + Motion + Cormorant"]
    N --> API["Route Handlers<br/>Zod Validation + RBAC + Rate Limit"]
    API --> ORM["Prisma ORM 5.22"]
    ORM --> DB[("PostgreSQL (Supabase)<br/>or SQLite (Local Dev)")]
    API --> PAY["Razorpay Payments<br/>HMAC-SHA256 Webhooks"]
    API --> MAIL["Resend Email<br/>Transactional Templates"]
    API --> REDIS["Upstash Redis<br/>Distributed Rate Limiting"]
```

---

## ✦ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🛍️ Editorial Storefront</h3>
      <ul>
        <li>Full-bleed parallax hero with transparent monogram header</li>
        <li>Dynamic catalog, collections, search &amp; instant filtering</li>
        <li>Multi-image hover progression on hairline product cards</li>
        <li>Spring-animated Cart Drawer, Wishlist &amp; Quick View</li>
        <li>Unified split-screen <code>/login</code> &amp; <code>/register</code> experience</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Security &amp; Auth</h3>
      <ul>
        <li>bcrypt password hashing &amp; NIST password strength policy</li>
        <li>JWT HTTP-only cookies with <code>tokenVersion</code> revocation</li>
        <li>Optional TOTP 2FA with single-use hashed recovery codes</li>
        <li>Account lockout, RBAC &amp; BOLA/IDOR ownership guards</li>
        <li>Edge middleware protection + Firebase Google Sign-In</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>💳 Commerce &amp; Fulfillment</h3>
      <ul>
        <li>Server-side price validation &amp; coupon cap engine</li>
        <li>Atomic inventory reservation preventing overselling</li>
        <li>Razorpay checkout + timing-safe webhook verification</li>
        <li>Manual courier/tracking dispatch + live order timeline</li>
        <li>Automated Vercel cron for abandoned-order cleanup</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎛️ Admin Atelier Console</h3>
      <ul>
        <li>Live <strong>Brand Settings</strong> manager (name, logo, tagline)</li>
        <li>Products, variants, inventory &amp; image ordering</li>
        <li>Orders, returns, manual shipments &amp; review moderation</li>
        <li>Analytics dashboard, user management &amp; audit logs</li>
        <li>Maintenance mode gate &amp; 2FA security settings</li>
      </ul>
    </td>
  </tr>
</table>

---

## ✦ Quick Start

### Prerequisites
- **Node.js** `18.x` or `20+`
- **npm** `9+`

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Generate Prisma Client & push local SQLite schema
npx prisma generate
npx prisma db push

# 4. Seed sample products, collections & admin data (optional)
npm run seed

# 5. Start the development server
npm run dev
```

Visit **`http://localhost:3000`** to explore the storefront.

### Useful Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build all 68 production routes |
| `npm run start` | Run the production build locally |
| `npm run lint` | Run ESLint with Next.js config |
| `npm test` | Run native Node.js test suite (`25/25` passing) |
| `npm run deploy:preflight` | Verify security invariants & generate prod secrets |

---

## ✦ Production Deployment (Vercel + Supabase)

1. Switch `prisma/schema.prisma` datasource to PostgreSQL:
   ```prisma
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")
     directUrl = env("DIRECT_URL")
   }
   ```
2. Add your live environment variables in Vercel (generate secrets with `npm run deploy:preflight`):
   - `DATABASE_URL` (with `?sslmode=require`) & `DIRECT_URL`
   - `AUTH_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - `RESEND_API_KEY`, `EMAIL_FROM`
   - `DELIVERY_PROVIDER=manual`
   - `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` *(recommended)*
3. Run migrations & deploy:
   ```bash
   npx prisma migrate deploy
   npm run build
   ```

---

## ✦ Documentation Index

| Guide | Purpose |
| :--- | :--- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System boundaries & data flow |
| [`DATABASE.md`](./DATABASE.md) | Schema, relations & migration guide |
| [`DEPLOYMENT.md`](./DEPLOYMENT.md) | Step-by-step hosting & env checklist |
| [`ADMIN_FEATURES.md`](./ADMIN_FEATURES.md) | Admin console capabilities |
| [`SECURITY.md`](./SECURITY.md) | Security controls & hardening |
| [`TESTING.md`](./TESTING.md) | Unit & security test suites |

---

<div align="center">

**Crafted for CEW** — *Wear Your Story.*

</div>
