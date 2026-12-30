# Dependency Cleanup Changelog

## Summary of Changes

* **Branch:** `dependency-cleanup`
* **Date:** 2026-10-01
* **Action:** Removed 16 confirmed-unused direct packages, eliminating 362 transitive dependencies from `node_modules` without affecting business logic, authentication, or payment processing.

---

### Removed Direct Packages (16)

#### Runtime Dependencies (`dependencies`):
1. `- @base-ui/react` (v1.8.0) — Unused UI experiment; 0 source code references.
2. `- tw-animate-css` (v1.4.0) — Not registered or imported in Tailwind or CSS files.
3. `- shadcn` (v4.21.0) — CLI tool incorrectly present in production runtime dependencies.
4. `- cn` (v0.4.0) — Replaced by canonical `clsx` + `tailwind-merge` utility inside `lib/utils.ts`.

#### Development Dependencies (`devDependencies`):
5. `- @types/ioredis` (v4.28.10) — Deprecated v4 types; `ioredis` v6 ships built-in TypeScript declarations.
6. `- @playwright/test` (v1.63.0) — Orphaned E2E runner; all test suites were purged.
7. `- @testing-library/dom` (v10.4.2) — Orphaned DOM testing utility.
8. `- @testing-library/jest-dom` (v7.0.1) — Orphaned DOM matcher utility.
9. `- @testing-library/react` (v16.3.3) — Orphaned React component testing utility.
10. `- @testing-library/user-event` (v14.6.7) — Orphaned user interaction simulator.
11. `- @types/supertest` (v7.2.1) — Orphaned API testing types.
12. `- supertest` (v7.3.0) — Orphaned HTTP testing utility.
13. `- jsdom` (v30.1.1) — Orphaned browser environment emulator.
14. `- vitest` (v5.0.3) — Orphaned unit test runner.
15. `- @vitejs/plugin-react` (v6.1.1) — Orphaned Vite React plugin (project runs Next.js).
16. `- vite` (v8.3.1) — Orphaned Vite dev server/bundler.

---

### Files Modified & Created

* [`package.json`](file:///d:/sidzil/package.json): Pruned 16 unused packages across dependencies and devDependencies.
* [`package-lock.json`](file:///d:/sidzil/package-lock.json): Updated lockfile, removing 362 unused transitive packages.
* [`lib/utils.ts`](file:///d:/sidzil/lib/utils.ts): Updated to canonical shadcn/tailwind implementation using `clsx` and `tailwind-merge`.
* [`docs/DEPENDENCY_AUDIT_REPORT.md`](file:///d:/sidzil/docs/DEPENDENCY_AUDIT_REPORT.md): Complete audit matrix and inventory report.
* [`docs/DEPENDENCY_CLEANUP_CHANGELOG.md`](file:///d:/sidzil/docs/DEPENDENCY_CLEANUP_CHANGELOG.md): Changelog of all dependency actions.

---

### Tests & Verification Performed

* `npx tsc --noEmit`: Clean compilation with 0 errors.
* `npm run deploy:preflight`: Passed with 0 errors.
* `npm audit`: Audited remaining 515 packages.
