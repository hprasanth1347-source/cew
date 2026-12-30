# Happiwrapz — Full Admin System & Operational Feature Specification

A comprehensive technical and functional specification of all administrative features, workflows, business logic, controls, and API endpoints for Happiwrapz. *(All UI design, CSS styling, color tokens, and visual aesthetics are excluded).*

---

## 1. Authentication, Security & Role-Based Access Control (RBAC)

### 1.1 Administrative Access Guarding
- **Dedicated Admin Authentication Pathways**: Dual entry points (`/admin/login` and `/admin-login`) validating administrative credentials via native Next.js API routes (`/api/auth/login`).
- **Role Validation**: All administrative pages, layouts, and route handlers verify session tokens and enforce strict role checking (`ADMIN` and `FLORIST` roles) via `isAdminRole` guards in `lib/rbac.ts`.
- **Session Management**: Secure, HTTP-Only, signed JWT session cookies (`happiwrapz_session`) configured with `SameSite: 'lax'` and strict expiration.
- **Unauthorized Interception**: Unauthenticated access attempts to `/admin/*` trigger redirection to `/admin-login?next=/admin/...`; non-admin user sessions are rejected with `HTTP 403 Forbidden`.

---

## 2. Orders Management & Fulfillment Engine (`/admin/orders`)

### 2.1 Order Queue & Search Architecture
- **Status Tabs & Metric Counters**: Real-time filtering across order states:
  - `All Orders`
  - `Pending Payment / Verification`
  - `Confirmed & Scheduled`
  - `Processing / Petal Shaping`
  - `Packed & Ready`
  - `Shipped / Dispatched`
  - `Delivered`
  - `Cancelled`
- **Multi-Field Order Search**: Real-time search across order number (e.g., `HW-123456`), customer name, recipient phone number, email, and city.
- **Date & Lead Time Filtering**: Filter orders by requested delivery date, booking date, or urgent upcoming crafting deadlines.

### 2.2 Lifecycle State Transitions (`/api/admin/orders/[id]/status`)
- **Authoritative Status Stepper**: Transition orders through 7 strict lifecycle milestones:
  `PENDING` ➔ `CONFIRMED` ➔ `PROCESSING` ➔ `PACKED` ➔ `SHIPPED` ➔ `DELIVERED` (or `CANCELLED`).
- **Audit-Logged History**: Every status transition generates an immutable `OrderStatusHistory` entry recording the status, timestamp, actor ID, and optional transition notes.

### 2.3 Payment Verification & Financial Settlement
- **Manual Payment Verification ("Mark as Paid")**: Approves incoming UPI transactions (Paytm, PhonePe, GPay, BHIM) upon manual bank/screenshot verification.
- **Payment State Machine**: Toggles payment states (`PENDING`, `PAID`, `FAILED`, `REFUNDED`) independently of order progress, allowing orders in "Pay Later" mode to be verified when payment arrives.
- **Order Total Reconciliation**: Displays exact server-authoritative payable amount, itemized prices, variant extras, applied discounts, and free delivery status.

### 2.4 Courier & AWB Tracking Integration (`/api/admin/orders/[id]/tracking`)
- **Carrier Assignment**: Assign courier partners (e.g., India Post, DTDC, Shiprocket, Blue Dart, Local Courier).
- **AWB Tracking Number Ingestion**: Record tracking numbers with automatic tracking URL generation for the customer tracking portal.
- **Dispatched Timestamps**: Logs exact dispatch timestamps (`shippedAt`) and estimated delivery windows.

### 2.5 Detailed Order View (`/admin/orders/[orderId]`)
- **Customer & Recipient Details**: View recipient full name, delivery contact phone, email, and parsed postal address.
- **Item Breakdown & Customization Specifications**:
  - Selected bouquet variant (Single Stem, 3 Roses, 6 Roses, 10 Roses).
  - Material finish (*Classic Satin Velvet* vs. *Sparkling Glitter*).
  - Velvet color theme specifications (e.g., Ruby Red, Midnight Black, Golden Yellow).
  - Recipient gift card messages.
  - Advance ordering lead-time requirements.
- **Order Timeline History (`/api/admin/orders/[id]/timeline`)**: Chronological audit trail of all actions, status modifications, and tracking events.

---

## 3. Bespoke Custom Gifts & Requests Management (`/admin/custom-requests`)

### 3.1 Custom Gift Inquiry Workbench
- **Inquiry Ingestion & Review**: Review bespoke gift requests submitted by patrons via `/custom-gifts`.
- **Customer Specification Inspection**:
  - Occasion type (Birthday, Anniversary, Proposal, Wedding, Festival).
  - Desired budget range.
  - Required delivery deadline.
  - Customer description & floral requirements.
  - Reference photo / inspiration image inspection (hosted via Cloudinary).

### 3.2 Dynamic Price Quoting Engine
- **Admin Quoting**: Atelier admins calculate floral crafting costs and enter a binding custom quote amount (₹).
- **Atelier Notes**: Attach internal or customer-facing crafting notes explaining materials, petal counts, or delivery arrangements.
- **Quote Status Updates**: Updates request state (`PENDING` ➔ `QUOTED` ➔ `ACCEPTED` ➔ `PAID` ➔ `DECLINED`).

### 3.3 WhatsApp Payment Link Bridge (`/api/admin/custom-requests/reply`)
- **1-Click WhatsApp Invoice Dispatch**: Generates RFC 3986 URL-encoded WhatsApp messages containing the exact quoted amount, order ID, and a direct 1-tap checkout link (`https://happiwrapz.in/account/custom-requests/[id]`).
- **Copy Link Utility**: 1-click clipboard copy of the direct bespoke payment link for alternate messaging channels.

---

## 4. Standalone Custom Payment Generator (`/admin/payments`)

### 4.1 Ad-Hoc UPI Payment Request Generator
- **Arbitrary Amount Invoicing**: Create standalone payment requests for arbitrary rupee amounts (e.g., ₹500, ₹1,200, ₹3,500) for custom floral work, expedited crafting fees, or phone orders.
- **Customer Identifier Association**: Link custom payment requests to customer phone number, name, or order reference.
- **Dynamic UPI QR Code Generation**: Generates live, scanned UPI QR codes with encoded VPA (`7708354636@ptyes`), exact 2-decimal payable amount (`am=...`), and custom transaction notes.

### 4.2 Payment Reconciliation & Settlement
- **1-Click WhatsApp Payment Request Dispatch**: Sends instant payment requests with QR codes directly to the customer's WhatsApp.
- **Manual Settlement**: Mark custom payments as settled with transaction IDs and notes.
- **Payment Request History**: Search and filter past custom payment requests by date, customer, amount, and settlement status.

---

## 5. Catalog & Product Variant Management (`/admin/products`)

### 5.1 Product Catalog CRUD
- **Create New Product**: Form with product name, URL slug, category assignment, base price, description, primary image URL, and gallery images JSON.
- **Edit Existing Products**: Update product details, descriptions, tags, and category relationships.
- **Active / Inactive Status Toggle**: Instantly hide products from the public storefront without deleting historical order associations.
- **Stock Status Toggle**: Mark products as "In Stock • Made to Order" or "Out of Stock / Sold Out".

### 5.2 Product Variant Pricing Architecture
- **Multi-Size Variant Configuration**: Create and edit variant records (e.g., 1 Rose / Single Stem, 3 Roses, 6 Roses, 10 Roses) with distinct pricing.
- **Glitter & Finish Options**: Assign variant material finishes (`WITHOUT_GLITTER` vs. `WITH_GLITTER`) linked to individual prices.
- **Ascending Price Synchronization**: Ensures base price and variant prices are synchronized so storefront catalog displays reflect the lowest starting option (`From ₹...`).

### 5.3 Advance Crafting Lead Time Controls
- **Per-Product Lead Times**: Define minimum crafting preparation days (e.g., 7 days, 10 days) per product.
- **Custom Notice Overrides**: Configure bespoke notice text displayed on the product page and checkout screen.

---

## 6. Category Management (`/admin/categories` & `/api/admin/categories`)

- **Category Taxonomy CRUD**: Create, edit, and delete store categories (e.g., Rose Bouquets, Sunflower Bouquets, Keychains, Custom Sets).
- **Slug Management**: Define URL-friendly slugs for storefront catalog filtering (`/shop?category=...`).
- **Active Visibility Control**: Toggle category visibility across navigation bars and catalog filters.

---

## 7. Atelier Crafting Capacity & Lead Time Manager (`/admin/settings`)

### 7.1 Daily Crafting Capacity Quotas
- **Maximum Daily Orders Limit (`maxOrdersPerDay`)**: Configure the maximum number of floral arrangements the atelier can handcraft per day (default: 8 bouquets/day).
- **Automatic Slot Locking Engine**: When active orders on any given date reach `maxOrdersPerDay`, that date is automatically locked on checkout calendars, preventing overbooking.

### 7.2 Minimum Advance Lead Time Control
- **Global Minimum Lead Time (`minAdvanceNoticeDays`)**: Configure the required advance preparation window (default: 7 days).
- **Checkout Enforcement**: Dates earlier than the minimum lead time are blocked from customer selection at checkout.

### 7.3 Blackout & Holiday Dates Manager
- **1-Click Date Blocking**: Interactive date picker to add atelier closed dates, holidays, or maintenance days.
- **Active Blackout Badges**: View and remove active blocked dates.
- **Checkout Interception**: Blocked dates are immediately disabled on customer checkout date selectors.

### 7.4 Live 14-Day Crafting Schedule Preview
- **Upcoming Workload Calendar**: Real-time view of the next 14 days showing:
  - Total booked bouquets for each date.
  - Remaining open capacity slots.
  - Closed / holiday dates.
  - Capacity progress indicators (e.g., `3/8 slots booked`, `8/8 FULL`).

---

## 8. Inventory & Stock Reservation Control (`/admin/inventory`)

### 8.1 Stock Tracking & Allocation
- **Atomic Stock Reservation**: Inventory is validated and reserved atomically inside database transactions upon order placement (`InventoryService.validateAndReserveStock`).
- **Stock Threshold Management**: Monitor available physical units, reserved units, and allocated orders.
- **Stock Depletion Safeguards**: Prevents overselling when physical raw materials (ribbons, wrapping paper, stems) are depleted.

---

## 9. Customer Directory & CRM (`/admin/customers` & `/api/admin/customers`)

### 9.1 Customer Profile & Order History
- **Customer Directory**: Search and filter patrons by name, email, phone number, or registration date.
- **Lifetime Value Metrics**: View customer total spend, total order count, and average order value.
- **Saved Address Directory**: View registered delivery addresses for each customer.
- **Direct WhatsApp Bridge**: 1-click launcher to open a direct WhatsApp chat with the customer for order coordination.

---

## 10. Multi-Channel Customer Support Desk (`/admin/support`)

### 10.1 In-Order Support Chat Console
- **Conversation Inbox (`/api/admin/support/conversations`)**: Centralized view of all active support conversations linked to specific order IDs.
- **Two-Way Real-Time Messaging**: Read and reply to customer inquiries directly from the admin dashboard (`/api/admin/support/conversations/[id]`).
- **Conversation State**: Filter conversations by `OPEN`, `RESOLVED`, or `PENDING_RESPONSE`.

### 10.2 AI Reply Suggestion Engine (`/api/admin/support/ai-suggest`)
- **Context-Aware Suggestions**: Analyzes customer inquiry text and order status to generate 1-click suggested artisan replies.
- **Common Atelier Inquiry Handling**: Rapid response templates for delivery date queries, color changes, and payment verification proofs.

---

## 11. Homepage Content & Announcement Marquee (`/admin/content` & `/admin/settings`)

### 11.1 Trust Marquee Banner Control
- **Marquee On/Off Switch**: Enable or disable the scrolling announcement bar on the homepage.
- **Custom Marquee Items**: Configure announcement snippets (e.g., "🌸 100% Handmade Flowers", "✨ Handcrafted to Order (3–7 Days)", "🔒 Secure UPI Payments").

### 11.2 Brand Identity & Store Configuration
- **Store Metadata**: Configure store display name, brand tagline, and currency display (`INR (₹)`).
- **Official Contact Settings**: Configure official support email, phone number, and official WhatsApp number (`+91 7708354636`).

---

## 12. Business Analytics & Revenue Metrics (`/admin/analytics` & `/api/admin/metrics`)

### 12.1 Revenue & Financial Analytics
- **Authoritative Revenue Aggregation**: Total sales, daily revenue, and historical revenue tracking.
- **Average Order Value (AOV)**: Real-time calculation of average spend per customer order.
- **Payment Method Distribution**: Breakdown of orders paid via Instant UPI vs. Bank Transfer vs. Pay Later.

### 12.2 Order & Crafting Metrics
- **Order Volume Trends**: Daily, weekly, and monthly order counts.
- **Status Distribution**: Percentage of orders currently pending, in petal crafting, packed, and delivered.
- **Lead-Time Utilization**: Analysis of average advance booking notice chosen by customers.

---

## 13. Audit Logging & System Diagnostics (`/admin/audit-logs` & `/admin/system`)

### 13.1 Administrative Audit Trail (`/api/admin/audit-logs`)
- **Immutable Action Logging**: Records all administrative actions:
  - Order status modifications.
  - Payment verifications.
  - Catalog price changes.
  - Capacity & lead time alterations.
- **Actor & Telemetry Capture**: Logs user ID, actor email, IP address, user agent, and timestamp for every change.

### 13.2 System Health & Diagnostics (`/admin/system`)
- **Database Connection Status**: Verifies active connection to Supabase PostgreSQL (Port 6543 pooler).
- **Redis Cache Status**: Monitors Upstash Redis latency, memory fallback status, and rate-limiting counters.
- **Server Telemetry (`/api/log-error`)**: Centralized error ingestion capturing client-side runtime errors and failed API calls with stack traces.

---

## 14. Complete Admin API Route Handlers Reference

| Endpoint | Method | Role Guard | Function & Capabilities |
| :--- | :---: | :---: | :--- |
| `/api/admin/orders` | `GET` | `ADMIN` / `FLORIST` | Fetch paginated orders with filters (status, search, dates) |
| `/api/admin/orders/[id]/status` | `PATCH` | `ADMIN` / `FLORIST` | Update order status and append to `OrderStatusHistory` |
| `/api/admin/orders/[id]/tracking` | `PATCH` | `ADMIN` / `FLORIST` | Assign courier carrier and AWB tracking number |
| `/api/admin/orders/[id]/timeline` | `GET` | `ADMIN` / `FLORIST` | Retrieve chronological audit trail for a specific order |
| `/api/admin/products` | `GET`, `POST`, `PUT`, `DELETE` | `ADMIN` | Catalog CRUD: create products, update variants, toggle stock |
| `/api/admin/categories` | `GET`, `POST`, `PUT`, `DELETE` | `ADMIN` | Category taxonomy management and visibility toggles |
| `/api/admin/custom-requests` | `GET` | `ADMIN` / `FLORIST` | Retrieve bespoke inquiries with customer photos and budgets |
| `/api/admin/custom-requests/reply` | `POST` | `ADMIN` / `FLORIST` | Set custom quote price and generate WhatsApp payment link |
| `/api/admin/settings` | `GET`, `PUT` | `ADMIN` | Manage capacity limits, blackout dates, lead times, marquee |
| `/api/crafting-capacity` | `GET` | Public / Admin | Calculate 30-day schedule, booked slots, and blackout dates |
| `/api/admin/customers` | `GET` | `ADMIN` | Search customer directory, order counts, and total spend |
| `/api/admin/inventory` | `GET`, `PATCH` | `ADMIN` / `FLORIST` | Stock tracking, allocation limits, and inventory adjustments |
| `/api/admin/support/conversations` | `GET`, `POST` | `ADMIN` / `FLORIST` | Fetch and respond to in-order customer support messages |
| `/api/admin/support/conversations/[id]` | `GET`, `PATCH` | `ADMIN` / `FLORIST` | Fetch single chat thread and toggle resolution status |
| `/api/admin/support/ai-suggest` | `POST` | `ADMIN` / `FLORIST` | Generate contextual AI reply suggestions for support chats |
| `/api/admin/metrics` | `GET` | `ADMIN` | Revenue metrics, order volumes, and conversion analytics |
| `/api/admin/audit-logs` | `GET` | `ADMIN` | Query immutable audit logs by action, actor, or date |
| `/api/admin/content` | `GET`, `PUT` | `ADMIN` | Manage homepage promotional banners and trust marquee items |
