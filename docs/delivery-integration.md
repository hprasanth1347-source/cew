# SIDZIL E-Commerce — Automated Delivery & Tracking Documentation

## 1. Overview & System Architecture

SIDZIL incorporates an enterprise-grade, multi-provider delivery and shipment-tracking system designed to fulfill two operational modes:
1. **Method A — Automated Dispatch:** Generates orders, waybills (AWB), shipping labels, and pickup requests via third-party logistics APIs (Shiprocket REST v2, Delhivery B2C).
2. **Method B — Manual Tracking Entry:** Allows administrators to register tracking numbers for over 10 major Indian and global couriers (BlueDart, Delhivery, DTDC, Xpressbees, Shadowfax, Ecom Express, Ekart, India Post, FedEx, DHL), generating official track URLs and synchronized timelines.

### Architectural Flow
```
CUSTOMER
  ↓ Places order
PAYMENT GATEWAY (Razorpay)
  ↓ Server webhook verifies payment
ORDER SYSTEM
  ↓ Transitioned to PAID/CONFIRMED
ADMIN / SYSTEM DISPATCH
  ├── Method A (Automatic): POST /api/admin/orders/:id/shipments
  │     ↳ Carrier Adapter (Shiprocket / Delhivery)
  │     ↳ Generate AWB & Shipping Label
  └── Method B (Manual): POST /api/admin/orders/:id/shipments/manual
        ↳ Carrier Name & Tracking ID validation
        ↳ URL Builder generates official carrier tracking link
  ↓
PRISMA DATABASE (Shipment & ShipmentEvent)
  ↓
CUSTOMER ORDER PORTAL (/account/orders/:id)
  ↳ LiveShipmentTracker (Polled / Realtime with Milestones)
  ↳ Official Tracking Redirect Link
  ↳ IDOR verification (Only order owner or Admin can query)
  ↓
CARRIER WEBHOOK (POST /api/webhooks/delivery/:provider)
  ↳ HMAC signature verification
  ↳ Normalization of courier status to SIDZIL Standard
  ↳ Idempotent event deduplication
  ↳ Order status synchronization (PICKED_UP → SHIPPED, DELIVERED → DELIVERED)
  ↳ Customer In-App Notification dispatch
```

---

## 2. Database Schema

Implemented in `prisma/schema.prisma` and applied via Prisma migrations.

### `Shipment` Model
| Field | Type | Description |
|---|---|---|
| `id` | String (cuid) | Primary Key |
| `orderId` | String | Foreign Key to `Order` |
| `provider` | String | Logistics adapter identifier (`shiprocket`, `delhivery`, `manual`, `mock`) |
| `providerShipmentId`| String? | Third-party carrier shipment / order reference ID |
| `trackingNumber` | String? | Carrier tracking reference |
| `awbNumber` | String? | Air Waybill (AWB) number |
| `trackingUrl` | String? | Verified carrier tracking URL |
| `courierName` | String? | Logistics company name (e.g., Delhivery, BlueDart, DTDC) |
| `carrier` | String | Normalized carrier code |
| `status` | String | Current `NormalizedShipmentStatus` |
| `subStatus` | String? | Granular provider raw status text |
| `estimatedDeliveryDate` | DateTime? | Carrier calculated delivery estimate |
| `shippedAt` | DateTime? | Timestamp when dispatched |
| `pickedUpAt` | DateTime? | Timestamp when courier picked up parcel |
| `outForDeliveryAt` | DateTime? | Timestamp when out with delivery agent |
| `deliveredAt` | DateTime? | Final delivery completion timestamp |
| `cancelledAt` | DateTime? | Cancellation timestamp |
| `returnedAt` | DateTime? | Return / RTO completion timestamp |
| `failureReason` | String? | Delivery failure or exception reason |
| `shippingLabelUrl`| String? | Downloadable carrier shipping label |
| `isManual` | Boolean | True if entered manually by admin |
| `isOverridden` | Boolean | True if status was manually overridden |
| `overrideReason` | String? | Admin reason for manual status override |
| `metadata` | String? | JSON string of carrier response payload |
| `lastSyncedAt` | DateTime? | Last tracking synchronization timestamp |
| `createdAt` / `updatedAt` | DateTime | Timestamps |

**Indexes:**
- `orderId`, `trackingNumber`, `awbNumber`, `providerShipmentId`, `provider`, `status`, `createdAt`

### `ShipmentEvent` Model
| Field | Type | Description |
|---|---|---|
| `id` | String (cuid) | Primary Key |
| `shipmentId` | String | Foreign Key to `Shipment` (cascade delete) |
| `providerEventId` | String | Unique provider checkpoint ID or deterministic content hash |
| `status` | String | Raw provider event status |
| `normalizedStatus` | String | SIDZIL normalized status |
| `description` | String | Customer-facing transit event description |
| `location` | String? | Hub / city checkpoint location |
| `eventTimestamp` | DateTime | Timestamp when event occurred at carrier |
| `rawProviderEvent`| String? | JSON representation of carrier webhook data |
| `createdAt` | DateTime | Timestamp of ingestion |

**Compound Unique Index:** `[shipmentId, providerEventId]` (Guarantees zero duplicate event insertion).

---

## 3. Normalized Status System & Order Lifecycle

Courier APIs use divergent naming conventions (e.g. Shiprocket sends status `6`, Delhivery sends `"In Transit"`, BlueDart sends `"Reached Destination"`). SIDZIL translates every event into 18 standardized enum values:

```typescript
export type NormalizedShipmentStatus =
  | "CREATED"
  | "CONFIRMED"
  | "PACKED"
  | "READY_FOR_PICKUP"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "ARRIVED_AT_HUB"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "DELIVERY_ATTEMPTED"
  | "FAILED"
  | "CANCELLED"
  | "RTO_INITIATED"
  | "RTO_IN_TRANSIT"
  | "RTO_DELIVERED"
  | "RETURNED"
  | "LOST"
  | "EXCEPTION";
```

### Order Status Decoupling State Machine
Shipment updates strictly influence `Order.status` through formal business logic in `deriveOrderStatusFromShipment()`:
- `PICKED_UP`, `IN_TRANSIT`, `ARRIVED_AT_HUB`, `OUT_FOR_DELIVERY` ➔ Order status: **`SHIPPED`**
- `DELIVERED` ➔ Order status: **`DELIVERED`**
- `RTO_DELIVERED`, `RETURNED` ➔ Order status: **`RETURNED`**
- `CANCELLED` (only if all shipments cancelled and order unfulfilled) ➔ Order status: **`CANCELLED`**
- Terminal states (`CANCELLED`, `REFUNDED`) are protected from accidental regression.

---

## 4. Environment Variables Configuration

In `.env.example` and your production `.env`:

```bash
# Active Delivery Provider: "shiprocket" | "delhivery" | "manual" | "mock"
DELIVERY_PROVIDER=manual

# Registered warehouse name configured in carrier portal
DELIVERY_DEFAULT_PICKUP_LOCATION="Primary Warehouse"

# Shiprocket REST API v2
SHIPROCKET_EMAIL="logistics@sidzil.com"
SHIPROCKET_PASSWORD="YourShiprocketPassword"
SHIPROCKET_WEBHOOK_SECRET="YourGeneratedWebhookSecret"

# Delhivery B2C API
DELHIVERY_API_KEY="YourDelhiveryToken"
DELHIVERY_CLIENT_NAME="SIDZIL_LUXURY"
DELHIVERY_WEBHOOK_SECRET="YourDelhiveryWebhookSecret"
DELHIVERY_BASE_URL="https://track.delhivery.com/api"
```

> **Security Rule:** None of these variables are prefixed with `NEXT_PUBLIC_`. They are accessible exclusively within Node.js server routes.

---

## 5. Security & Protection Mechanisms

1. **IDOR Prevention:**
   Customer tracking endpoint (`GET /api/orders/:id/shipment`) extracts authenticated session from `getCurrentUser()`. It enforces:
   ```typescript
   if (order.userId !== user.id && !isAdminOrStaff(user.role)) {
     return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
   }
   ```
2. **Production Mock Protection:**
   The `MockDeliveryProvider` constructor explicitly asserts:
   ```typescript
   if (process.env.NODE_ENV === "production") {
     throw new Error("SECURITY FAULT: MockDeliveryProvider is forbidden in production.");
   }
   ```
3. **Webhook HMAC Signature Verification:**
   `POST /api/webhooks/delivery/:provider` enforces constant-time signature comparison (`crypto.timingSafeEqual`) to prevent timing attacks.
4. **Idempotency & Replay Protection:**
   Compound unique key `[shipmentId, providerEventId]` prevents replay attacks and duplicate in-app customer notifications.
5. **Admin RBAC:**
   All `/api/admin/shipments/*` endpoints enforce `requireAdminOrStaff()`.

---

## 6. Endpoints Reference

### Customer
- `GET /api/orders/:orderId/shipment`
  - Returns sanitized shipment tracking and chronological timeline.
  - Requires customer session owning the order or Admin/Staff.

### Administrator
- `GET /api/admin/shipments?page=1&status=ALL&search=`
  - Filterable list of all store shipments with KPI counts.
- `POST /api/admin/orders/:orderId/shipments`
  - Automated carrier dispatch (Method A).
- `POST /api/admin/orders/:orderId/shipments/manual`
  - Manual tracking number attachment (Method B).
- `POST /api/admin/shipments/:id/sync`
  - On-demand polling and synchronization with third-party carrier API.
- `POST /api/admin/shipments/:id/override`
  - Authorized manual state override with mandatory reason logging.
- `POST /api/admin/shipments/:id/cancel`
  - Cancels shipment with carrier API and transitions local records.
- `POST /api/admin/shipments/sync-active`
  - Background worker endpoint to sync all in-transit shipments in batches.

### Webhooks
- `POST /api/webhooks/delivery/:provider`
  - Ingests real-time carrier scan checkpoints.
  - Supported providers: `shiprocket`, `delhivery`, `mock`.

---

## 7. Carrier Integration Setup

### Setting Up Shiprocket
1. Create a Shiprocket API user under **Settings → API → Configure**.
2. Set `SHIPROCKET_EMAIL` and `SHIPROCKET_PASSWORD` in `.env`.
3. In Shiprocket Webhooks settings, set endpoint URL to:
   `https://sidzil.com/api/webhooks/delivery/shiprocket`
4. Set secret token and copy into `SHIPROCKET_WEBHOOK_SECRET`.

### Setting Up Delhivery
1. Generate your client token from the Delhivery One portal.
2. Set `DELHIVERY_API_KEY` and `DELHIVERY_CLIENT_NAME` in `.env`.
3. Configure webhook URL in Delhivery portal:
   `https://sidzil.com/api/webhooks/delivery/delhivery`
4. Set `DELHIVERY_WEBHOOK_SECRET`.

---

## 8. Verification & Testing

Run the automated delivery test suite:
```bash
npx tsc --noEmit
node tests/delivery-system.test.mjs
```
The test suite validates:
- Status normalization across diverse carrier codes.
- Manual tracking URL generation for all major Indian carriers.
- Prevention of Mock Provider execution in production environments.
- Method A and Method B shipment creation workflows.
- Webhook HMAC signature validation, event deduplication, and order synchronization.
- IDOR access restrictions.
