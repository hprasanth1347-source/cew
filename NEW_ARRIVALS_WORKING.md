# New Arrivals Feature — Functional & Technical Working Specification

> **Scope Note:** This document strictly defines the **technical architecture, data flow, state management, and functional mechanics** of the **New Arrivals** section. Design, styling tokens, color palettes, and aesthetic choices are intentionally omitted to focus solely on how the feature functions.

---

## 1. Feature Summary & Objectives

The **New Arrivals** feature is a high-performance, real-time product discovery strip on the homepage (`/`) that surfaces recently added catalog items.

### Key Functional Objectives
1. **Automated Catalog Surfacing:** Dynamically queries the most recently created, active products from the database without requiring manual homepage curation.
2. **Infinite Auto-Scrolling Carousel:** Keeps products in perpetual motion using a sub-pixel `requestAnimationFrame` loop with seamless loop wrap-around.
3. **Interactive Touch & Cursor Controls:** Allows users to pause on hover, drag/swipe on mobile, and paginate using manual arrow controls.
4. **Instant Wishlist Operations:** Enables shoppers to bookmark products directly from the carousel without page reloads.
5. **Direct Product Details Navigation:** Routes users to the corresponding `/products/[slug]` detail page with full variant preservation.

---

## 2. Technical Stack & Component Tree

```mermaid
flowchart TD
    DB[(Prisma Database)] --> Cache["Redis / In-Memory Cache (cacheRemember - 60s)"]
    Cache --> Page["app/page.tsx (Server Component)"]
    Page --> BestSellers["components/BestSellers.tsx (Client Component)"]
    BestSellers --> Carousel["HexsonCarousel (Auto-Scroll Engine)"]
    Carousel --> Cards["HexsonCard (Product Item Cards)"]
    Cards --> WishlistCtx["WishlistContext (Global State & API Sync)"]
    Cards --> PDP["Link -> /products/[slug]"]
```

### Component Roles
- **`app/page.tsx` (Next.js Server Component):** Executes cached data queries, extracts newest active products, formats payloads, and passes props down.
- **`components/BestSellers.tsx` (Client Component):** Renders section container, header bar, "View All" link, and the carousel container.
- **`HexsonCarousel`:** Orchestrates the auto-scrolling engine, user interaction listeners, touch events, and manual step-scroll buttons.
- **`HexsonCard`:** Handles individual item interactions (dual-image hover toggle, pricing math, wishlist toggling, and routing).

---

## 3. Data Schema & Retrieval Pipeline

### 3.1 Database Query (Prisma ORM)
The data pipeline retrieves products from the relational database adhering to these rules:

```typescript
const products = await prisma.product.findMany({
  where: { 
    isActive: true 
  },
  orderBy: { 
    createdAt: "desc" 
  },
  take: 12,
  include: {
    category: { select: { name: true, slug: true } },
    images: { orderBy: { position: "asc" } },
    variants: { orderBy: { price: "asc" } },
  },
});
```

#### Query Invariants
- `isActive: true`: Excludes draft, disabled, or soft-deleted products.
- `orderBy: { createdAt: "desc" }`: Orders newest products first.
- `take: 12`: Caps query to a maximum of 12 items for lightweight payload.
- `images.position: "asc"`: Ensures index 0 is primary, index 1 is secondary (for hover).
- `variants.price: "asc"`: Orders variant pricing to expose lowest price entry point.

### 3.2 Caching Strategy
- **Layer 1: Redis / In-Memory Key:** Keyed under `"homepage:catalog:v1"` with a 60-second Time-To-Live (TTL) via `cacheRemember()`.
- **Layer 2: Incremental Static Regeneration (ISR):** `export const revalidate = 60` revalidates the homepage statically every 60 seconds on demand.

### 3.3 Data Normalization (`ProductCardData`)
Before rendering, raw Prisma objects are sanitized and transformed:

| Field | Source / Transformation Logic | Functional Purpose |
| :--- | :--- | :--- |
| `id` | `product.id` (CUID) | Unique key for React and wishlist tracking |
| `name` | `product.name` | Display title |
| `slug` | `product.slug` | URL slug for routing (`/products/[slug]`) |
| `price` | `product.price` | Active selling price |
| `compareAtPrice` | `product.compareAtPrice` | Original reference price for discount calculation |
| `badge` | `isNew ? "NEW" : (featured ? "BESTSELLER" : null)` | Contextual product status indicator |
| `category` | `{ name: category.name, slug: category.slug }` | Uppercase category classification label |
| `colors` | `Array.from(new Set(variants.map(v => v.color)))` | Distinct color variants available |
| `stock` | `variants.reduce((acc, v) => acc + v.stock, 0)` | Aggregated total inventory count |
| `images` | Ordered array of `{ url, alt }` | Primary (index 0) and hover (index 1) assets |
| `variants` | Array of `{ id, size, color, stock, price }` | Variant matrix for inventory checks |

---

## 4. Carousel Auto-Scroll Engine (`HexsonCarousel`)

The carousel uses a custom programmatic animation engine rather than heavy external libraries to guarantee jitter-free performance across mobile and desktop.

### 4.1 Infinite Ribbon Duplication
To create an endless scrolling illusion without running out of items:
- If `products.length < 5`: The product array is quadrupled (`[...products, ...products, ...products, ...products]`).
- If `products.length >= 5`: The product array is doubled (`[...products, ...products]`).

### 4.2 Frame-by-Frame Motion Engine (`requestAnimationFrame`)
- **Velocity:** Fixed at `46` pixels per second.
- **Delta-Time Calculation (`dt`):**
  ```typescript
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  ```
  Using delta time ensures the animation speed remains constant regardless of whether the user’s monitor runs at 60Hz, 120Hz, or 144Hz.
- **Modulo Wrap-Around Logic:**
  ```typescript
  scrollPos.current += speed * dt;
  const half = el.scrollWidth / 2;
  if (half > 0) {
    if (scrollPos.current >= half) {
      scrollPos.current -= half;
    }
    if (scrollPos.current < 0) {
      scrollPos.current += half;
    }
  }
  el.scrollLeft = scrollPos.current;
  ```
  When the scroll position crosses the exact midpoint (`scrollWidth / 2`), it instantly subtracts half the width without visible disruption.

### 4.3 User Interaction & State Handling

```mermaid
stateDiagram-v2
    [*] --> AutoDrifting: Component Mounted
    AutoDrifting --> Paused: Hover (onMouseEnter)
    AutoDrifting --> Paused: Touch Start (onTouchStart)
    Paused --> AutoDrifting: Hover Leave (delay: 300ms)
    Paused --> AutoDrifting: Touch End (delay: 1200ms)
    Paused --> AutoDrifting: Manual Scroll Button (delay: 2000ms)
    Paused --> AutoDrifting: Safety Watchdog (Every 3500ms if not touching)
```

1. **Hover State (Desktop):**
   - `onMouseEnter`: Sets `isPaused.current = true`. Movement halts immediately so users can read product info or click the card.
   - `onMouseLeave`: Calls `resume(300)` with a 300ms debounce before motion resumes.
2. **Touch Gestures (Mobile/Tablet):**
   - `onTouchStart`: Sets `isUserTouching.current = true` and pauses motion.
   - `onScroll`: Synchronizes `scrollPos.current = container.scrollLeft` while the user drags manually.
   - `onTouchEnd`: Clears touch flag, reads final scroll position, and delays restart by `1200ms` so the user finishes viewing.
3. **Manual Stepper Navigation:**
   - Left button: Scrolls `-280px` (`scrollByAmount(-280)`).
   - Right button: Scrolls `+280px` (`scrollByAmount(+280)`).
   - Pauses auto-drift for `2000ms` after manual click.
4. **Safety Watchdog Timer:**
   - An active interval runs every `3500ms`. If `isPaused.current` is true but `isUserTouching` is false, it forces `isPaused.current = false` to prevent the carousel from getting permanently stuck on edge-case mobile gesture cancellation.

---

## 5. Product Card Functional Mechanics (`HexsonCard`)

Each card within the carousel executes the following behaviors:

### 5.1 Dual-Image Swap on Hover
- **Default Asset:** `product.images[0]?.url`.
- **Hover Asset:** `product.images[1]?.url` (falls back to default if only 1 image exists).
- **Trigger:** `onMouseEnter` / `onMouseLeave` state triggers image swap.
- **Optimization:** Native `loading="lazy"` on all images to preserve initial load bandwidth.

### 5.2 Price & Discount Math
- **Standard Price:** Rendered with Indian Rupee formatting:
  ```typescript
  ₹Math.round(product.price).toLocaleString("en-IN")
  ```
- **Discount Percentage Computation:**
  ```typescript
  if (compareAtPrice && compareAtPrice > price) {
    const discountPercent = Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
    // Renders strikethrough original price and badge: "X% OFF"
  }
  ```

### 5.3 Wishlist Action
- Subscribed to global `useWishlist()` context.
- `isInWishlist(product.id)` checks if the product is currently bookmarked.
- Clicking the heart icon invokes:
  ```typescript
  e.preventDefault();
  e.stopPropagation();
  toggleWishlist(product.id);
  ```
  - Stops click propagation so the user is not redirected to the product details page.
  - Toggles state in local storage (for guests) or database (for authenticated users).

### 5.4 Routing & CTA
- **Card Click:** Entire card wraps `<Link href="/products/${product.slug}">`, taking the user directly to the product view.
- **"View All" CTA:** The section header includes a direct navigation link to `/shop`, directing users to the full catalog with search and facet filters.

---

## 6. Edge Cases & Error Handling

| Scenario | System Behavior |
| :--- | :--- |
| **Zero Products Found** | Displays a graceful empty state notification: *"No products have been added yet. Check back soon."* |
| **Fewer than 5 Products** | Carousel ribbon quadruples array to prevent empty whitespace during horizontal auto-scrolling. |
| **Single Product Image** | Suppresses image swap on hover, maintaining primary image steadily. |
| **Database Failure / Offline** | `try / catch` in `app/page.tsx` logs the error, falls back to empty array, and prevents server crash (HTTP 500). |
| **Touch Cancellation** | `onTouchCancel` handler captures aborted gestures and resumes animation after 600ms. |
| **Out-of-Stock Variants** | Total product stock is computed across variants (`stock = sum(variant.stock)`), allowing card status adjustments. |
