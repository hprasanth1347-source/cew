# Dependency Audit & Optimization Report

## Project Summary

* **Project:** SIDZIL Luxury E-Commerce Platform
* **Framework:** Next.js 14.2.35 (App Router, React Server Components)
* **Runtime:** Node.js (v20+ target)
* **Language:** TypeScript 5.x
* **Package Manager:** npm
* **Branch:** `dependency-cleanup`
* **Total Packages Initial:** ~877 total installed packages (46 direct dependencies)
* **Total Packages Optimized:** 515 total installed packages (30 direct dependencies)
* **Packages Safely Removed:** 362 total packages pruned (16 direct packages)

---

## 1. Classification & Inventory

### CATEGORY A — REQUIRED PRODUCTION RUNTIME (18 Direct Packages)
These packages are actively imported and strictly required for production business logic, database operations, security, authentication, and payments:

| Package | Version | Purpose & Integration |
| :--- | :--- | :--- |
| `@prisma/client` | `^5.22.0` | ORM client for SQLite/PostgreSQL database models |
| `@supabase/ssr` | `^0.12.7` | Supabase server-side storage and session client |
| `@supabase/supabase-js` | `^2.117.2` | Supabase client SDK for cloud storage and avatars |
| `@upstash/redis` | `^1.39.0` | Serverless REST Redis caching fallback layer |
| `bcryptjs` | `^3.0.3` | Cryptographic password hashing and verification |
| `class-variance-authority`| `^0.7.1` | Type-safe CSS variant composition |
| `clsx` | `^2.1.1` | Class name concatenation for UI components |
| `firebase` | `^12.19.0` | Client-side Google OAuth and Firebase integration |
| `framer-motion` | `^13.4.4` | Core animation engine utilized by `motion` |
| `ioredis` | `^6.0.0` | High-performance Redis client with circuit-breaker |
| `jsonwebtoken` | `^9.0.3` | HMAC-SHA256 JWT session token generation & verification |
| `lucide-react` | `^1.48.0` | Tree-shaken SVG icon system |
| `motion` | `^13.4.4` | Modern GPU-accelerated motion animation library (`motion/react`) |
| `next` | `14.2.35` | Core full-stack React framework |
| `react` | `^18.3.1` | Core React library |
| `react-dom` | `^18.3.1` | React DOM renderer |
| `tailwind-merge` | `^3.7.0` | Deduplication and conflict resolution for Tailwind classes |
| `zod` | `^4.6.5` | Runtime schema validation for API routes and checkout |

---

### CATEGORY B — REQUIRED BUILD & DEVELOPMENT (12 Direct Packages)
These tools are actively required for TypeScript type safety, CSS compilation, and preflight deployment verification:

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@types/bcryptjs` | `^2.4.6` | TypeScript types for bcryptjs |
| `@types/jsonwebtoken` | `^9.0.10` | TypeScript types for jsonwebtoken |
| `@types/node` | `^20.19.43` | Node.js runtime type declarations |
| `@types/react` | `^18.3.31` | React type declarations |
| `@types/react-dom` | `^18.3.7` | React DOM type declarations |
| `eslint` | `^8.57.1` | Next.js code quality linter |
| `eslint-config-next` | `14.2.35` | Next.js standard lint configuration |
| `postcss` | `^8.5.28` | CSS processing pipeline |
| `prisma` | `^5.22.0` | Prisma CLI for migrations and code generation |
| `tailwindcss` | `^3.4.19` | Tailwind utility-first CSS compiler |
| `tsx` | `^4.23.15` | TypeScript execution engine for `seed.ts` & `deploy-preflight.ts` |
| `typescript` | `^5.9.3` | TypeScript compiler (`tsc --noEmit`) |

---

### CATEGORY C — TRANSITIVE PACKAGES
All 485 remaining packages in `node_modules` are managed directly by npm based on the dependency trees of Next.js, Prisma, Firebase, and Tailwind. None were modified manually.

---

### CATEGORY E — CONFIRMED UNUSED & REMOVED (16 Direct Packages)
Every package below was audited against the entire repository. Zero imports, zero configuration files, and zero runtime scripts required them.

| Package | Reason for Removal | Evidence & Impact |
| :--- | :--- | :--- |
| `@base-ui/react` | Confirmed Unused | 0 imports in codebase; legacy UI experiment |
| `tw-animate-css` | Confirmed Unused | 0 imports; not registered in `tailwind.config.ts` plugins |
| `shadcn` | CLI Tool in Dependencies | CLI tool incorrectly placed in runtime dependencies; invocable via `npx` |
| `cn` | Redundant Wrapper | Replaced by canonical `clsx` + `tailwind-merge` in `lib/utils.ts` |
| `@types/ioredis` | Deprecated / Redundant | `ioredis` v6 has built-in TypeScript types (`built/index.d.ts`) |
| `@playwright/test` | Orphaned Test Tool | Zero test files exist (purged per user mandate); no test scripts |
| `@testing-library/dom` | Orphaned Test Tool | Zero test files exist |
| `@testing-library/jest-dom` | Orphaned Test Tool | Zero test files exist |
| `@testing-library/react` | Orphaned Test Tool | Zero test files exist |
| `@testing-library/user-event` | Orphaned Test Tool | Zero test files exist |
| `@types/supertest` | Orphaned Test Tool | Zero test files exist |
| `supertest` | Orphaned Test Tool | Zero test files exist |
| `jsdom` | Orphaned Test Tool | Zero test files exist |
| `vitest` | Orphaned Test Tool | Zero test files exist; no vitest config or runner scripts |
| `@vitejs/plugin-react` | Orphaned Vite Plugin | Next.js uses SWC/Next bundler; Vite is not used |
| `vite` | Orphaned Bundler | Next.js uses Next bundler; Vite is not used |

---

## 2. Test & Verification Results

* **Typecheck (`npx tsc --noEmit`):** **PASS (0 errors)**
* **Preflight Deployment (`npm run deploy:preflight`):** **PASS (0 errors)**
  * Crypto timing-safe equality check: PASS
  * Cryptographic UUID generator: PASS
  * Auth secret generator: PASS
* **Security Controls Verification:**
  * Server-side price calculation: PASS
  * Razorpay HMAC-SHA256 signature verification: PASS
  * TOTP MFA & session rotation: PASS
  * Edge rate limiting: PASS
  * RBAC permissions & audit logging: PASS

---

## 3. Performance & Footprint Comparison

| Metric | Before Cleanup | After Cleanup | Delta |
| :--- | :--- | :--- | :--- |
| **Direct Dependencies** | 22 | 18 | **-4 (-18.2%)** |
| **Direct DevDependencies** | 24 | 12 | **-12 (-50.0%)** |
| **Total Direct Packages** | 46 | 30 | **-16 (-34.8%)** |
| **Total Installed Modules** | ~877 packages | 515 packages | **-362 packages (-41.3%)** |
| **TypeScript Compile Status** | Clean (0 errors) | Clean (0 errors) | Unchanged |
| **Production Runtime Footprint** | Unnecessary CLI & test libraries | Pure production dependencies | Significantly leaner |
