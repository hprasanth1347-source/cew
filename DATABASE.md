# SIDZIL — Production E-Commerce Database Architecture & Specification

## 1. Executive Summary & Core Invariant

The SIDZIL database system is designed for high concurrency, zero data loss, strict relational integrity, and rock-solid asset management. 

### Mandatory Image Storage Rule
> **CRITICAL INVARIANT:** No product, banner, or user-uploaded image is ever stored directly as binary bytes or base64 strings inside the database. The database stores **only verified metadata and CDN references** (`imageUrl`, `storageKey`, `publicId`, `width`, `height`, `fileSize`, `mimeType`, `sortOrder`, `isPrimary`). All image binaries reside exclusively on cloud object storage (Cloudinary, Supabase Storage, Cloudflare R2, or Edge CDN).

---

## 2. Entity Relationship Hierarchy (ERD)

```text
User
├── Accounts (OAuth & Federated credentials)
├── Sessions (Token & Session revocation management)
├── UserRole ── Role ── RolePermission ── Permission (Granular RBAC)
├── Addresses (Multiple addresses: shipping, billing, default)
├── Orders (Historical order transactions)
├── Cart ── CartItem (Persistent database cart)
├── Wishlist ── WishlistItem (Unique item collection)
├── Reviews (Product reviews & verified purchase badges)
├── Notifications (In-app, transactional order updates)
├── NotificationPreferences (Opt-in/out channel control)
├── SecurityEvents (Audit of logins, MFA challenges, locks)
└── ReturnRequests ── ReturnItems (Returns & refunds workflow)

Product
├── Category (Hierarchical categories with parent/child structure)
├── Collection (Curated editorial product groupings)
├── ProductVariant (Relational SKU, size, color, compare price, weight)
│   ├── InventoryTransactions (Audit log of every stock movement)
│   └── InventoryReservations (High-concurrency race condition locks)
├── ProductImage (Cloud storage URLs, thumbnails, responsive endpoints)
├── Reviews (Customer verified feedback & ratings)
└── WishlistItems (User interest tracking)

Order
├── OrderItems (Historical price, name, SKU snapshots — never mutates)
├── Payments (Razorpay payment records, signatures, gateway references)
├── PaymentAttempts (Audit of gateway interaction attempts)
├── OrderStatusHistory (Sequential state machine transition log)
├── Shipment ── ShipmentTracking (Carrier, tracking number, milestones)
├── ReturnRequests (Dispute & return processing)
└── Refunds (Gateway refund records)
```

---

## 3. Core Database Models & Schema Specifications

### 3.1 Authentication, RBAC & Users
* **`User`**: Core identity model supporting email verification, phone verification, password hashing (bcrypt), soft deletion (`deletedAt`), RFC 6238 TOTP Multi-Factor Authentication (`mfaEnabled`, `mfaSecret`, hashed recovery codes), account locking after failed attempts, and JWT `tokenVersion` for global session revocation.
* **`Role` & `Permission`**: Relational RBAC system decoupling roles (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `STAFF`, `CUSTOMER`) from granular permissions (`product.create`, `order.update`, `inventory.adjust`, `analytics.read`).
* **`UserRole` & `RolePermission`**: Junction models ensuring server-enforced, tamper-proof authorization.

### 3.2 Product Catalog & Media Architecture
* **`Product`**: SEO-optimized entity (`slug`, `seoTitle`, `seoDescription`, `material`, `careInstructions`, `status`: `DRAFT` | `ACTIVE` | `OUT_OF_STOCK` | `ARCHIVED`).
* **`ProductVariant`**: Independent, relational variations. Every SKU has its own pricing (`price`, `compareAtPrice`, `costPrice`), inventory counters (`stock`, `reservedStock`), weight, and barcode.
* **`ProductImage`**:
  * `imageUrl`: Fully-qualified CDN URL.
  * `storageKey`: Server-generated UUID key (e.g. `products/prod_123/uuid.webp`). User-controlled filenames are strictly prohibited.
  * `publicId`: Cloud provider reference (e.g. Cloudinary public ID).
  * `width`, `height`, `fileSize`, `mimeType`: Media metadata verified by server magic-byte inspector.
  * `sortOrder`: Drag-and-drop gallery ordering index.
  * `isPrimary`: Single canonical primary image indicator per product.

### 3.3 Inventory & High-Concurrency Stock Protection
* **`availableStock` Calculation**:
  $$\text{availableStock} = \text{stock} - \text{reservedStock}$$
* **`InventoryReservation`**:
  * Prevents overselling during checkout rushes.
  * Reservations lock variant stock for a 15-minute checkout window.
  * Released automatically upon expiry or order cancellation, or committed upon payment success.
* **`InventoryTransaction`**:
  * Immutable append-only audit trail for every stock delta (`RESTOCK`, `ORDER_PLACED`, `ORDER_CANCELLED`, `MANUAL_ADJUSTMENT`, `RESERVATION_RELEASE`).

### 3.4 Orders, Pricing Invariants & Idempotency
* **Server-Authoritative Pricing**: Frontend client prices are **never trusted**. The backend recalculates order subtotal directly from database variant prices.
* **`OrderItem` Snapshots**: Copies `productName`, `variantInfo`, `unitPrice`, `quantity`, and `totalPrice` at the exact moment of order placement. Subsequent catalog edits or price updates do not mutate historical orders.
* **`OrderStatusHistory`**: Enforces the valid order state machine:
  $$\text{PLACED} \rightarrow \text{CONFIRMED} \rightarrow \text{PACKED} \rightarrow \text{SHIPPED} \rightarrow \text{OUT\_FOR\_DELIVERY} \rightarrow \text{DELIVERED}$$
* **Idempotency Keys**: Unique index on `idempotencyKey` and `paymentId` guarantees network retries or duplicate webhook events never duplicate orders or double-charge payments.

---

## 4. Cloud Image Storage Architecture

### 4.1 Storage Abstraction (`ImageStorageService`)
The application communicates with a decoupled interface:
```typescript
interface ImageStorageProvider {
  name: string;
  uploadImage(buffer: Buffer, fileName: string, mimeType: string, options?: ImageUploadOptions): Promise<ImageUploadResult>;
  deleteImage(storageKey: string, publicId?: string): Promise<boolean>;
  replaceImage(oldKey: string, oldPublicId: string | undefined, newBuffer: Buffer, newFileName: string, mimeType: string, options?: ImageUploadOptions): Promise<ImageUploadResult>;
  getImageUrl(storageKey: string, publicId?: string): string;
  generateOptimizedUrl(storageKey: string, publicId: string | undefined, options: ImageOptimizationOptions): string;
  generateThumbnailUrl(storageKey: string, publicId?: string, size?: number): string;
}
```

### 4.2 Priority Provider Hierarchy
1. **Cloudinary (`CloudinaryProvider`)**: Primary cloud provider with on-the-fly auto-format (`f_auto`), quality optimization (`q_auto`), and responsive image generation.
2. **Supabase Storage (`SupabaseStorageProvider`)**: S3-compatible cloud object store with immutable cache control headers.
3. **Local CDN (`LocalCdnProvider`)**: Development fallback saving to `/public/uploads/` with CDN path mapping.

### 4.3 Validation & Anti-Spoofing Pipeline (`ImageValidator`)
* **Magic-Byte Signature Verification**:
  * JPEG: `FF D8 FF`
  * PNG: `89 50 4E 47 0D 0A 1A 0A`
  * WebP: `RIFF .... WEBP`
  * AVIF: `ftyp` box with `avif`/`mif1` brand.
* **Strict Rejections**: Blocks HTML, SVG, JS, and PE/binary executables to eliminate Stored Cross-Site Scripting (XSS).
* **Upload Quota**: Enforces a strict 10MB maximum file size limit.
* **Sanitized Storage Keys**: Generates cryptographic UUIDs: `products/{productId}/{uuid}.{ext}`.

### 4.4 Safe Image Replacement & Deletion Workflow
* **Replacement (PUT)**:
  1. Validate incoming binary with magic bytes.
  2. Upload new image to cloud storage.
  3. Verify cloud storage upload confirmation and URL.
  4. Update database record within Prisma transaction.
  5. Delete superseded cloud object **only after** the database update is confirmed.
* **Deletion (DELETE)**:
  1. Verify admin RBAC authorization.
  2. Retrieve `storageKey` and `publicId` from database.
  3. Delete cloud object via provider API.
  4. Remove database record.
  5. Re-assign `isPrimary` to the next image if the primary image was deleted.
* **Orphan Cleanup (`ImageCleanupService`)**:
  * Compares active database records against storage buckets.
  * Respects a 24-hour grace period to prevent deleting files during active multi-part uploads.
  * Triggerable via authenticated admin API: `POST /api/admin/images/cleanup`.

---

## 5. Setup, Migrations & Seeding

### 5.1 Local Development (SQLite)
```bash
# 1. Install dependencies
npm install

# 2. Validate Prisma Schema
npx prisma validate

# 3. Generate Prisma Client
npx prisma generate

# 4. Push Schema & Seed Initial Database
npx prisma db push
npm run seed

# 5. Run Complete Test Suite (53 Tests)
npm test
```

### 5.2 Production Deployment (PostgreSQL)
1. Configure `.env` with your production PostgreSQL credentials:
   ```env
   DATABASE_URL="postgresql://user:password@db.example.com:5432/sidzil?sslmode=require"
   DIRECT_URL="postgresql://user:password@db.example.com:5432/sidzil?sslmode=require"
   ```
2. Apply migrations:
   ```bash
   npx prisma migrate deploy --schema=prisma/schema.postgresql.prisma
   ```
3. Run the database seed:
   ```bash
   npm run seed
   ```

---

## 6. Backup, Recovery & Disaster Recovery

* **Automated Daily Backups**: Managed PostgreSQL instances (Supabase, Neon, AWS RDS) execute continuous WAL archiving and daily automated snapshots.
* **Manual Snapshot**:
  ```bash
  pg_dump -Fc --no-acl --no-owner -h <host> -U <user> -d sidzil > backup_$(date +%Y%m%d_%H%M%S).dump
  ```
* **Point-in-Time Recovery (PITR)**: Restores the database to any millisecond within a 30-day retention window in case of accidental corruption or data loss.
* **See also**: [`BACKUP_RECOVERY.md`](file:///d:/sidzil/BACKUP_RECOVERY.md) for full disaster recovery runbooks.

---

## 7. Performance & Indexing Strategy

Targeted composite and single indexes are maintained for high-throughput queries:
* `User`: `[email]`, `[role]`, `[status]`
* `Product`: `[slug]`, `[categoryId]`, `[status]`, `[createdAt]`
* `ProductVariant`: `[productId]`, `[sku]` (unique)
* `ProductImage`: `[productId]`, `[variantId]`, `[isPrimary]`, `[sortOrder]`
* `Order`: `[userId]`, `[orderNumber]` (unique), `[status]`, `[paymentStatus]`, `[createdAt]`
* `Payment`: `[orderId]`, `[paymentId]` (unique), `[orderIdRef]`
* `AuditLog`: `[adminId]`, `[action]`, `[resource]`, `[createdAt]`
* `SecurityEvent`: `[userId]`, `[eventType]`, `[createdAt]`
