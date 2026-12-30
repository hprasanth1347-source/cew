# SIDZIL — Functional & Technical Feature Specification

> **Scope Note:** This document strictly outlines the **functional, architectural, and business logic features** of the SIDZIL platform. Visual design, styling tokens, color schemes, and aesthetic themes are deliberately excluded to focus purely on functional capabilities, system workflows, and operational specifications.

---

## Table of Contents
1. [Platform Overview & Architecture](#1-platform-overview--architecture)
2. [Customer Storefront Features](#2-customer-storefront-features)
   - [2.1 Product Discovery & Navigation](#21-product-discovery--navigation)
   - [2.2 Faceted Search & Filtering Engine](#22-faceted-search--filtering-engine)
   - [2.3 Product Details Page (PDP) & Variant Matrix](#23-product-details-page-pdp--variant-matrix)
   - [2.4 Shopping Cart & Session Persistence](#24-shopping-cart--session-persistence)
   - [2.5 Wishlist System](#25-wishlist-system)
   - [2.6 Checkout Engine & Order Generation](#26-checkout-engine--order-generation)
   - [2.7 Payments & Transaction Verification](#27-payments--transaction-verification)
   - [2.8 WhatsApp Support Channel](#28-whatsapp-support-channel)
3. [Customer Account & Self-Service Portal](#3-customer-account--self-service-portal)
   - [3.1 Identity, Authentication & MFA](#31-identity-authentication--mfa)
   - [3.2 Session & Device Management](#32-session--device-management)
   - [3.3 Profile & Address Book Management](#33-profile--address-book-management)
   - [3.4 Order Tracking & Status Milestones](#34-order-tracking--status-milestones)
   - [3.5 Returns & Cancellations Workflow](#35-returns--cancellations-workflow)
   - [3.6 Verified Review Management](#36-verified-review-management)
   - [3.7 In-App Notifications & Alert Preferences](#37-in-app-notifications--alert-preferences)
   - [3.8 Privacy & Account Deletion (GDPR)](#38-privacy--account-deletion-gdpr)
4. [Administrative Control Panel (`/admin`)](#4-administrative-control-panel-admin)
   - [4.1 Executive Dashboard & Business Analytics](#41-executive-dashboard--business-analytics)
   - [4.2 Catalog & Product Lifecycle Management](#42-catalog--product-lifecycle-management)
   - [4.3 Digital Asset & Media Management](#43-digital-asset--media-management)
   - [4.4 Inventory Control & Stock Reservation](#44-inventory-control--stock-reservation)
   - [4.5 Order Processing & State Machine](#45-order-processing--state-machine)
   - [4.6 Multi-Carrier Logistics & Shipments](#46-multi-carrier-logistics--shipments)
   - [4.7 Payment Monitoring & Automated Refunds](#47-payment-monitoring--automated-refunds)
   - [4.8 Discount & Coupon Rules Engine](#48-discount--coupon-rules-engine)
   - [4.9 Review Moderation Queue](#49-review-moderation-queue)
   - [4.10 Customer CRM & LTV Tracking](#410-customer-crm--ltv-tracking)
   - [4.11 Store Configuration & Operational Settings](#411-store-configuration--operational-settings)
   - [4.12 Immutable Security Audit Logging](#412-immutable-security-audit-logging)
5. [Security, Integrity & Data Protection](#5-security-integrity--data-protection)
6. [API Endpoints Directory](#6-api-endpoints-directory)

---

## 1. Platform Overview & Architecture

SIDZIL is a production-grade, multi-tier e-commerce platform built with **Next.js 14 (App Router)**, **Prisma ORM**, and **Node.js runtime**, providing end-to-end commerce operations from discovery to post-purchase fulfillment.

### Architectural Core
- **Full-Stack Next.js 14 Engine:** Server-rendered views (SSR), dynamic Route Handlers (`/api/*`), and client components for real-time reactivity.
- **Relational Data Modeling:** Managed through Prisma with cross-engine portability (PostgreSQL in production, SQLite in local development).
- **Zero-Trust Pricing Architecture:** Client payloads (prices, discounts, totals) are never trusted; all computations are executed and validated on the server.
- **Atomic Concurrency Guarantee:** Inventory deductions, reservation lifecycles, and order records execute within atomic database transactions (`$transaction`) to eliminate overselling and race conditions.
- **Event-Driven Webhook Reconciliation:** Asynchronous payment and shipping status reconciliation via cryptographically signed webhooks.

---

## 2. Customer Storefront Features

### 2.1 Product Discovery & Navigation
- **Hierarchical Categorization:** Categorized catalog browsing (Hoodies, T-Shirts, Cargo Pants, Jackets, Shirts, Accessories) with nested category support.
- **Capsule Collections:** Grouping products into targeted capsules (e.g., *New Drop*, *Essentials*, *Street Collection*, *Limited Edition*).
- **Product Badging Engine:** Dynamic status badges on catalog items (`NEW`, `SALE`, `FEATURED`, `LOW STOCK`, `SOLD OUT`).
- **Dynamic Homepage Aggregators:**
  - Automated "New Arrivals" carousel based on product creation timestamp.
  - Featured collection showcases.
  - Category quick-navigation grid.

### 2.2 Faceted Search & Filtering Engine
- **Debounced Instant Search:** Real-time client-side debounced queries querying title, description, SKU, tags, and category names.
- **Multi-Facet Filtering:**
  - **Category & Collection:** Filter by one or multiple taxonomies simultaneously.
  - **Size Matrix:** Filter by available garment sizes (`XS`, `S`, `M`, `L`, `XL`, `XXL`).
  - **Color:** Dynamic filtering by available fabric and apparel colors.
  - **Price Range:** Min/Max numerical range slider with real-time query updates.
  - **Availability:** Toggle in-stock items only.
- **Sorting Mechanisms:**
  - Featured / Recommended
  - Newest Arrivals
  - Price: Low to High
  - Price: High to Low
  - Customer Rating / Popularity
- **URL Query Sync:** All active search terms, filter selections, and pagination states serialize directly into URL query parameters for shareability and browser history navigation.

### 2.3 Product Details Page (PDP) & Variant Matrix
- **Multi-Attribute Variant Selector:** Independent selection of size and color with instant SKU and price resolution.
- **Real-Time Stock Availability:**
  - Shows real-time in-stock availability for the specific variant selected.
  - Disables out-of-stock variant combinations.
  - Displays low stock warning threshold (e.g., *"Only 2 left"*).
- **Media Gallery:** Multi-image gallery with high-resolution inspection, primary thumbnail focus, and variant-associated image switching.
- **Interactive Size Guide:** Embedded garment specification charts with exact body and product measurements per size.
- **Material & Fabric Specifications:** Structured display of fabric composition, weight, and wash/care instructions.
- **Verified Reviews Summary:** Aggregate star rating (1–5 scale), total review count, rating distribution bars, and individual customer feedback entries.
- **Related Recommendations:** Algorithmic product recommendations based on matching category or shared collection tags.

### 2.4 Shopping Cart & Session Persistence
- **Dual Session Support:**
  - **Guest Cart:** Persistent local storage / cookie-based cart for unauthenticated shoppers.
  - **User Cart:** Server-persisted cart linked to the customer account in the database.
- **Automatic Cart Merging:** When a guest logs in, their guest cart items merge seamlessly into their authenticated user cart without overwriting existing selections.
- **Slide-Over Quick Cart Drawer:** Instant drawer feedback upon adding items, allowing quantity updates without leaving the browsing page.
- **Live Server Recalculation:**
  - Itemized variant subtotals.
  - Free shipping progress threshold indicator (e.g., *"Add ₹400 more for Free Shipping"*).
  - Estimated tax calculation.
  - Discount reduction display.
- **Stock Guard:** Real-time inventory check prevents increasing item quantity beyond available variant stock.

### 2.5 Wishlist System
- **Dual-State Wishlist:** Operates for both guest users (session-backed) and registered accounts (database-persisted).
- **Single-Click Move-to-Cart:** Move an item directly from the wishlist into the shopping cart, prompting for variant size if not pre-selected.
- **Global Wishlist Indicator:** Header badge dynamically reflects total saved wishlist items.

### 2.6 Checkout Engine & Order Generation
- **Unified Multi-Step Checkout:**
  - **Step 1: Contact & Delivery Address:** Select from saved customer addresses or input new delivery details with postal code validation.
  - **Step 2: Shipping Method Selection:** Choose delivery tier (Standard Ground vs. Express Air) with dynamic rate calculation and free shipping threshold rule application.
  - **Step 3: Coupon Application:** Real-time promo code validation against cart subtotal, minimum order amount, per-user limits, and expiration date.
  - **Step 4: Payment Selection:** Choose gateway method (Razorpay online payment, Cash on Delivery, or Demo test mode).
- **Server-Side Idempotent Order Creation:**
  - UUID/CUID idempotency key generation prevents duplicate orders during network retries or double clicks.
  - Atomic Prisma `$transaction` executes:
    1. Variant stock verification.
    2. Stock deduction / reservation.
    3. Order record creation with unique sequential human-readable identifier (e.g., `SID-2026-000001`).
    4. Address snapshot serialization (ensuring future user address edits do not mutate historical orders).
    5. Coupon usage recording.
    6. Cart item clearing.

### 2.7 Payments & Transaction Verification
- **Razorpay Payment Gateway:**
  - Server-side Razorpay order creation (`orders.create`) with exact paise calculation.
  - Razorpay modal launch with customer prefill (name, email, phone).
  - Cryptographic verification via HMAC-SHA256 signature matching (`razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`).
  - Safe audit metadata recording of payment method (UPI, Card, NetBanking).
- **Zero-Downtime Test Mode Fallback:** Built-in development mode that safely mocks payment processing when gateway credentials are in sandbox or offline mode.
- **Asynchronous Webhook Ingestion:**
  - Listens to `payment.authorized`, `payment.captured`, and `payment.failed` webhooks.
  - Verifies webhook signatures using `RAZORPAY_WEBHOOK_SECRET`.
  - Reconciles order state even if the user closes the browser before frontend redirection.

### 2.8 WhatsApp Support Channel
- **Floating Action Button (FAB):** Persistent bottom-corner WhatsApp launcher pre-filling order or product inquiries directly to the support team.

---

## 3. Customer Account & Self-Service Portal

### 3.1 Identity, Authentication & MFA
- **Credentials Authentication:** Email and password registration/login with bcrypt/Argon2id password hashing.
- **Social Authentication:** Google OAuth 2.0 single sign-on integration.
- **Multi-Factor Authentication (MFA/2FA):**
  - Time-based One-Time Password (TOTP) setup with QR code and secret key.
  - Backup/recovery code generation (SHA-256 hashed storage).
  - Challenge validation during sensitive actions and logins.
- **Account Recovery:**
  - Secure token-based password reset via email (`/reset-password?token=...`).
  - Time-limited token expiration (1 hour) with single-use invalidation.
- **Email Verification:** Token-based email verification flow to confirm customer ownership.
- **Brute Force Protection:** Automatic account lock and failed attempt tracking after consecutive invalid logins.

### 3.2 Session & Device Management
- **HTTP-Only Secure Cookies:** Stateless and stateful session token management shielded against XSS attacks.
- **Active Session Inspector:** View all currently active devices, browsers, and IP locations.
- **Remote Sign-Out:** Single-click "Logout from all devices" invalidating all active session tokens via `tokenVersion` bumping.

### 3.3 Profile & Address Book Management
- **Customer Profile:** Edit name, contact phone number, and upload cloud CDN avatar.
- **Multi-Address Book:**
  - Store multiple addresses (Home, Work, Other).
  - Designate default delivery address.
  - Full CRUD operations (Add, Edit, Delete) with validation on postal code and state.

### 3.4 Order Tracking & Status Milestones
- **Order History:** Paginated list of historical purchases with status indicators, items summary, and total cost.
- **Visual Milestone Timeline:** Visual order progress tracker covering full lifecycle:
  1. `PLACED`
  2. `CONFIRMED`
  3. `PACKED`
  4. `SHIPPED` (with tracking number and carrier link)
  5. `OUT_FOR_DELIVERY`
  6. `DELIVERED`
- **Downloadable Invoices:** Order summary view containing invoice number, tax breakdown, and itemization.

### 3.5 Returns & Cancellations Workflow
- **Pre-Dispatch Order Cancellation:** Self-serve cancellation button active while order is in `PLACED` or `CONFIRMED` status, automatically restoring reserved stock.
- **Post-Delivery Return Requests:**
  - Multi-item return request form allowing customer to select specific items, quantities, reason, and garment condition (`UNWORN`, `DAMAGED`, `DEFECTIVE`).
  - Return status tracking: `REQUESTED` ➔ `APPROVED` ➔ `PICKUP` ➔ `RECEIVED` ➔ `REFUNDED`.

### 3.6 Verified Review Management
- **Verified Buyer Guard:** Only users with confirmed delivered orders for a product can submit a verified buyer review.
- **Customer Reviews Dashboard:** View, update, or remove personal product reviews.

### 3.7 In-App Notifications & Alert Preferences
- **Real-Time Notification Bell:** In-app inbox receiving transactional alerts (order placed, tracking updated, refund processed).
- **Notification Controls:** Granular preference toggles for order updates, promotional announcements, and security alerts.

### 3.8 Privacy & Account Deletion (GDPR)
- **Self-Serve Account Deletion:** Secure endpoint to anonymize or delete customer personal data, honoring transactional record-keeping requirements for past fiscal orders.

---

## 4. Administrative Control Panel (`/admin`)

### 4.1 Executive Dashboard & Business Analytics
- **Live KPI Metrics:**
  - Gross Merchandise Value (GMV) / Total Revenue
  - Total Order Volume & Average Order Value (AOV)
  - Active Customer Count
  - Low Stock Item Alerts
- **Trend Visualizations:** Interactive daily/weekly sales charts, order volume curves, and top-selling apparel pieces.
- **Recent Activity Feed:** Real-time log of recent orders, incoming reviews, and low-inventory warnings.

### 4.2 Catalog & Product Lifecycle Management
- **Full Product CRUD:** Create, update, archive, and delete products.
- **Automated Multi-Variant Generation:** Automatically generates size variant records (`XS`, `S`, `M`, `L`, `XL`, `XXL`) upon product creation with unique SKUs.
- **Pricing & Discounts:** Manage regular price, compare-at price (for sale display), and internal cost price (for gross margin reporting).
- **Status Controls:** Lifecycle toggles (`DRAFT`, `ACTIVE`, `OUT_OF_STOCK`, `ARCHIVED`).
- **Category & Collection Assignment:** Organize products into single or multiple categories and collections.
- **SEO Metadata:** Configurable custom SEO titles and meta descriptions per product.

### 4.3 Digital Asset & Media Management
- **Multi-Image File Upload:** Direct image uploads to cloud storage / CDN.
- **Drag-and-Drop Image Reordering:** Customize display sort order of product imagery.
- **Primary Thumbnail Designation:** Select which image serves as the catalog card thumbnail.
- **Variant-Image Association:** Link specific images to individual color variants.
- **Orphaned Image Cleanup:** Automated background routine to purge uploaded images no longer attached to active products.

### 4.4 Inventory Control & Stock Reservation
- **Unified Inventory Matrix:** Consolidated table of every SKU across all garments, colors, and sizes.
- **Inline Stock Adjustments:** Fast stock balance edits directly from the table.
- **Stock Reservation Engine:**
  - Distinguishes between physical stock, reserved stock (orders in progress), and available-to-promise (ATP) stock.
  - Automatic expiration and release of abandoned checkout reservations.
- **Audit-Logged Inventory Ledger:** Every stock change records an `InventoryTransaction` with reason (`RESTOCK`, `ORDER_PLACED`, `ORDER_CANCELLED`, `MANUAL_ADJUSTMENT`).

### 4.5 Order Processing & State Machine
- **Order Management Console:** Filter orders by status (`PLACED`, `CONFIRMED`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- **Fulfillment Management:** Mark items packed, generate packing slips, and assign shipping details.
- **Order Status History:** Immutable log documenting every status transition, timestamp, and responsible admin identity.

### 4.6 Multi-Carrier Logistics & Shipments
- **Shipment Record Generation:** Create shipments linked to orders with Air Waybill (AWB) numbers, tracking URLs, and carrier names (Delhivery, Shiprocket, BlueDart, etc.).
- **Carrier Webhook Ingestion:** Ingest real-time milestone events (`IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `RTO_INITIATED`) from delivery partners.
- **Manual Override & Sync:** Administrative tools to manually override shipment status, resync active packages, or mark exceptions.

### 4.7 Payment Monitoring & Automated Refunds
- **Payment Inspector:** Audit payment attempts, transaction IDs, gateway responses, and failure reasons.
- **Direct Refund Processing:**
  - Issue full or partial refunds directly to the customer's original payment method via the gateway API.
  - Record refund audit records with mandatory reason documentation.

### 4.8 Discount & Coupon Rules Engine
- **Promo Code Creation:**
  - Discount Types: Percentage discount (e.g., 10%) or Fixed amount (e.g., ₹200).
  - Maximum discount cap for percentage discounts.
  - Minimum order amount eligibility threshold.
  - Total overall usage limit and per-user usage cap.
  - Expiry date and activation toggle.
- **Coupon Usage Auditing:** Track which customer used which coupon on which order with timestamp.

### 4.9 Review Moderation Queue
- **Content Moderation:** Dedicated queue for pending customer reviews.
- **Approval Actions:** One-click Approve, Reject, or Hide controls before reviews appear publicly on the storefront.

### 4.10 Customer CRM & LTV Tracking
- **Customer Directory:** Searchable directory of registered users.
- **Customer Analytics:** Computed Lifetime Value (LTV), total purchase count, average order value, and date of last purchase.
- **Account Actions:** Suspend, unblock, or manage roles for customer accounts.

### 4.11 Store Configuration & Operational Settings
- **Brand Metadata Management:** Configure store name, legal entity name, support email, phone, and physical address.
- **Logistics Parameters:** Configurable free shipping cart threshold and standard shipping fees.
- **System Health Monitor:** API and database readiness probes (`/api/health`, `/api/health/ready`).

### 4.12 Immutable Security Audit Logging
- **Audit Log Ledger:** High-fidelity audit logging recording every administrative mutation (creating products, modifying stock, overriding shipments, approving reviews, processing refunds).
- **Audit Attributes:** Records Admin User ID, Email, Action type, Target Resource, IP Address, User Agent, and JSON state snapshot.

---

## 5. Security, Integrity & Data Protection

| Security Mechanism | Implementation Details |
| :--- | :--- |
| **Authentication & Password Security** | Argon2id / bcrypt hashing with per-user salt; secure HTTP-only cookies; token versioning for instant multi-device revocation. |
| **Role-Based Access Control (RBAC)** | Strict server-side route and API middleware checking (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `SUPPORT`, `CUSTOMER`). |
| **Input Validation & Sanitization** | Strict schema validation with **Zod** across all API inputs, eliminating malformed requests and parameter tampering. |
| **Rate Limiting & Abuse Prevention** | Upstash Redis and in-memory token bucket rate limiting on authentication routes, checkout, coupons, and public APIs. |
| **Payment Integrity** | HMAC-SHA256 signature verification on Razorpay orders and webhooks; duplicate order replay protection via cached payment IDs. |
| **Concurrency & Race Conditions** | Atomic database transactions (`$transaction`) and database row locking during order checkout to prevent negative stock. |
| **IDOR Protection** | Strict ownership verification ensuring customers can only query or mutate their own addresses, orders, and cart items. |

---

## 6. API Endpoints Directory

### 6.1 Storefront & Public APIs
- `GET /api/products` — List catalog products with search, category, and price filters.
- `GET /api/products/[slug]` — Detailed product payload with variants, stock, and approved reviews.
- `GET /api/categories` — Category list and nested hierarchies.
- `GET /api/collections` — Capsule collections list.
- `GET /api/collections/[slug]` — Specific collection products.
- `POST /api/newsletter` — Newsletter subscription dispatch.
- `POST /api/contact` — Customer inquiry submission.

### 6.2 Cart & Checkout APIs
- `GET /api/cart` — Retrieve active cart items and server-calculated totals.
- `POST /api/cart` — Add product variant to cart with stock validation.
- `PUT /api/cart` — Update variant item quantity.
- `DELETE /api/cart` — Remove item from cart.
- `POST /api/coupons/validate` — Validate promo code against current cart value and user limits.
- `POST /api/checkout` — Finalize checkout and trigger order creation.

### 6.3 Payment APIs
- `POST /api/payments/razorpay/create-order` — Generate Razorpay payment order.
- `POST /api/payments/razorpay/verify` — Verify cryptographic HMAC-SHA256 signature.
- `POST /api/payments/razorpay/webhook` — Asynchronous payment event webhook handler.

### 6.4 Customer Account APIs
- `POST /api/auth/register` — Create new customer account.
- `POST /api/auth/login` — Authenticate and issue secure session cookie.
- `POST /api/auth/logout` — Terminate current session.
- `GET /api/me/profile` — Fetch customer profile details.
- `PUT /api/me/profile` — Update name, phone, and avatar.
- `GET /api/me/addresses` — List saved shipping addresses.
- `POST /api/me/addresses` — Add new delivery address.
- `PUT /api/me/addresses/[id]` — Edit existing address.
- `DELETE /api/me/addresses/[id]` — Delete address.
- `PUT /api/me/addresses/[id]/default` — Designate default address.
- `GET /api/me/orders` — List customer orders.
- `GET /api/me/orders/[id]` — Detailed order breakdown and timeline.
- `POST /api/me/orders/[id]/cancel` — Request order cancellation.
- `POST /api/me/orders/[id]/return` — Submit return/exchange request.
- `GET /api/me/wishlist` — Retrieve customer wishlist.
- `POST /api/me/wishlist` — Toggle item in wishlist.
- `POST /api/me/wishlist/[id]/move-to-cart` — Move wishlist item to cart.
- `GET /api/me/notifications` — Retrieve customer in-app notifications.
- `PUT /api/me/notifications/read-all` — Mark all notifications as read.
- `DELETE /api/me/delete-account` — GDPR self-serve account deletion.

### 6.5 Administrative APIs (`/api/admin/*`)
- `GET /api/admin/analytics` — Business metrics, revenue stats, top products.
- `GET /api/admin/products` / `POST /api/admin/products` — List and create products.
- `PUT /api/admin/products/[id]` / `DELETE /api/admin/products/[id]` — Update and delete products.
- `POST /api/admin/products/[id]/images` — Upload product imagery.
- `PUT /api/admin/products/[id]/images/reorder` — Reorder gallery images.
- `GET /api/admin/inventory` — Matrix of all variant stock balances.
- `PUT /api/admin/inventory` — Direct variant stock updates.
- `GET /api/admin/orders` — List orders with status filters.
- `GET /api/admin/orders/[id]` — Complete order detail inspector.
- `POST /api/admin/orders/[id]/shipments` — Generate shipment and assign tracking.
- `POST /api/admin/payments/[id]/refund` — Process full or partial gateway refund.
- `GET /api/admin/coupons` / `POST /api/admin/coupons` — Coupon rules management.
- `GET /api/admin/reviews` — Pending review queue.
- `PUT /api/admin/reviews` — Approve or reject customer reviews.
- `GET /api/admin/settings` / `PUT /api/admin/settings` — Store operational settings.
