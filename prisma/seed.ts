import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting SIDZIL database seed...");

  // 1. Clean existing records in safe order
  await prisma.auditLog.deleteMany();
  await prisma.securityEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.notificationPreference.deleteMany();
  await prisma.inventoryReservation.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.review.deleteMany();
  await prisma.couponUsage.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.paymentAttempt.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.shipmentTracking.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.shippingMethod.deleteMany();
  await prisma.returnItem.deleteMany();
  await prisma.returnRequest.deleteMany();
  await prisma.orderStatusHistory.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.address.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.user.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.storeSettings.deleteMany();

  // 1.1 Seed RBAC Roles & Permissions
  const roles = await Promise.all([
    prisma.role.create({ data: { name: "SUPER_ADMIN", description: "Full unrestricted platform access" } }),
    prisma.role.create({ data: { name: "ADMIN", description: "Operational catalog, order, and customer administration" } }),
    prisma.role.create({ data: { name: "MANAGER", description: "Inventory, coupon, and fulfillment management" } }),
    prisma.role.create({ data: { name: "STAFF", description: "Order viewing and customer support" } }),
    prisma.role.create({ data: { name: "CUSTOMER", description: "Standard shopper account" } }),
  ]);

  const roleMap = new Map(roles.map((r) => [r.name, r.id]));

  const permissionsList = [
    { name: "product.read", module: "product", description: "View products" },
    { name: "product.create", module: "product", description: "Create products" },
    { name: "product.update", module: "product", description: "Update products" },
    { name: "product.delete", module: "product", description: "Archive products" },
    { name: "inventory.read", module: "inventory", description: "View stock levels" },
    { name: "inventory.update", module: "inventory", description: "Adjust stock" },
    { name: "order.read", module: "order", description: "View customer orders" },
    { name: "order.update", module: "order", description: "Update order status" },
    { name: "order.cancel", module: "order", description: "Cancel orders" },
    { name: "coupon.create", module: "coupon", description: "Create discount coupons" },
    { name: "analytics.read", module: "analytics", description: "View store metrics" },
    { name: "settings.update", module: "settings", description: "Change store settings" },
  ];

  const permissions = await Promise.all(
    permissionsList.map((p) => prisma.permission.create({ data: p }))
  );

  // Link all permissions to SUPER_ADMIN
  const superAdminRoleId = roleMap.get("SUPER_ADMIN")!;
  await Promise.all(
    permissions.map((p) =>
      prisma.rolePermission.create({
        data: { roleId: superAdminRoleId, permissionId: p.id },
      })
    )
  );

  // 1.2 Seed Shipping Methods
  await prisma.shippingMethod.createMany({
    data: [
      {
        name: "Standard Ground Delivery",
        code: "STANDARD",
        price: 99,
        minOrderFree: 1999,
        estimatedDays: "3-5 Business Days",
        isActive: true,
      },
      {
        name: "Express Air Priority",
        code: "EXPRESS",
        price: 199,
        minOrderFree: 3999,
        estimatedDays: "1-2 Business Days",
        isActive: true,
      },
    ],
  });

  // 1.3 Seed Store Settings
  await prisma.storeSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      storeName: "SIDZIL",
      currency: "INR",
      taxRate: 0.12,
      freeShippingThreshold: 1999,
      flatShippingFee: 99,
      supportEmail: "support@sidzil.com",
      supportPhone: "+91 98765 43210",
      maintenanceMode: false,
    },
    update: {},
  });

  // 2. Create Users
  const adminPasswordHash = await bcrypt.hash("Admin@Sidzil2026!", 10);
  const customerPasswordHash = await bcrypt.hash("Customer@123!", 10);

  const superAdmin = await prisma.user.create({
    data: {
      name: "SIDZIL Executive Admin",
      email: "admin@sidzil.com",
      phone: "+91 98765 43210",
      passwordHash: adminPasswordHash,
      role: "SUPER_ADMIN",
      emailVerified: new Date(),
      userRoles: {
        create: { roleId: superAdminRoleId },
      },
    },
  });

  const demoCustomer = await prisma.user.create({
    data: {
      name: "Arjun Verma",
      email: "arjun@sidzil.com",
      phone: "+91 91234 56789",
      passwordHash: customerPasswordHash,
      role: "CUSTOMER",
      emailVerified: new Date(),
      userRoles: {
        create: { roleId: roleMap.get("CUSTOMER")! },
      },
    },
  });

  // Customer default address
  const customerAddress = await prisma.address.create({
    data: {
      userId: demoCustomer.id,
      fullName: "Arjun Verma",
      phone: "+91 91234 56789",
      addressLine1: "Flat 402, Skyline Residency, Bandra West",
      addressLine2: "Near Linking Road",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400050",
      country: "India",
      isDefault: true,
    },
  });

  console.log("👤 Created Admin (admin@sidzil.com) & Customer (arjun@sidzil.com)");

  // 3. Create Categories
  const categoriesData = [
    {
      name: "Hoodies",
      slug: "hoodies",
      image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
      description: "Heavyweight premium cotton fleece hoodies engineered for structured drape and comfort.",
    },
    {
      name: "T-Shirts",
      slug: "t-shirts",
      image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80",
      description: "Drop shoulder and boxy silhouettes crafted from 240+ GSM combed luxury cotton.",
    },
    {
      name: "Cargo Pants",
      slug: "cargo-pants",
      image: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=800&q=80",
      description: "Tactical streetwear trousers with deep utility pockets and relaxed tailored cuts.",
    },
    {
      name: "Jackets",
      slug: "jackets",
      image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80",
      description: "Statement outerwear, varsity bombers, and work jackets with custom embroidery.",
    },
    {
      name: "Shirts",
      slug: "shirts",
      image: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80",
      description: "Relaxed resort collars, corduroy overshirts, and textured boxy shirts.",
    },
    {
      name: "Accessories",
      slug: "accessories",
      image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80",
      description: "Minimalist structured caps, canvas totes, and embroidered essentials.",
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const created = await prisma.category.create({ data: cat });
    categoryMap.set(cat.slug, created.id);
  }

  // 4. Create Collections
  const collectionsData = [
    {
      name: "New Drop",
      slug: "new-drop",
      image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
      description: "The latest arrivals in our seasonal release. Fresh silhouettes and color palettes.",
    },
    {
      name: "Essentials",
      slug: "essentials",
      image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80",
      description: "Timeless core pieces made for daily rotations with premium durability.",
    },
    {
      name: "Street Collection",
      slug: "street-collection",
      image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80",
      description: "Bold metropolitan streetwear aesthetics featuring raw finishes and tactical elements.",
    },
    {
      name: "Oversized",
      slug: "oversized",
      image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
      description: "Exaggerated boxy silhouettes, dropped shoulders, and relaxed heavyweight cottons.",
    },
    {
      name: "Winter Collection",
      slug: "winter-collection",
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80",
      description: "Layering garments, heavyweight fleeces, and warm wool-blend varsity jackets.",
    },
    {
      name: "Limited Edition",
      slug: "limited-edition",
      image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80",
      description: "Single-run numbered designs with specialized embroidery and artisanal washes.",
    },
  ];

  const collectionMap = new Map<string, string>();
  for (const col of collectionsData) {
    const created = await prisma.collection.create({ data: col });
    collectionMap.set(col.slug, created.id);
  }

  console.log("📁 Created 6 Categories & 6 Collections");

  // 5. Create Realistic Products
  const products = [
    {
      name: "SIDZIL Signature Hoodie",
      slug: "sidzil-signature-hoodie",
      sku: "SDZ-HD-001",
      price: 1999,
      compareAtPrice: 2499,
      categorySlug: "hoodies",
      collectionSlug: "new-drop",
      featured: true,
      isNew: true,
      shortDescription: "Ultra-heavyweight 400 GSM French Terry hoodie with embroidered S swirl emblem.",
      description:
        "Engineered for the modern trendsetter who values both form and substance. The SIDZIL Signature Hoodie features a double-layered hood with clean zero-drawstring construction, ribbed cuffs that never lose tension, and our signature tonal 'S' monogram delicately embroidered on the chest. Designed to hold a tailored yet relaxed drape that moves effortlessly with you.",
      material: "100% Combed Heavyweight French Terry Cotton (400 GSM)",
      careInstructions: "Machine wash cold inside out with mild detergent. Hang dry or tumble dry on lowest heat. Do not iron directly on embroidery.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=85",
          alt: "SIDZIL Signature Hoodie in Deep Brown - Front View",
          position: 0,
        },
        {
          url: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=1000&q=85",
          alt: "SIDZIL Signature Hoodie - Model Shoot Profile",
          position: 1,
        },
        {
          url: "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=1000&q=85",
          alt: "SIDZIL Signature Hoodie - Fabric & Embroidery Detail",
          position: 2,
        },
      ],
      colors: ["Deep Brown", "Warm Taupe"],
    },
    {
      name: "Classic Oversized Tee",
      slug: "classic-oversized-tee",
      sku: "SDZ-TS-001",
      price: 1299,
      compareAtPrice: 1799,
      categorySlug: "t-shirts",
      collectionSlug: "new-drop",
      featured: true,
      isNew: true,
      shortDescription: "Boxy dropped shoulder tee in pristine cream/off-white with chest monogram.",
      description:
        "The quintessential streetwear foundation piece. Made with 240 GSM organic ring-spun cotton that provides substantial weight without trapping heat. Features a 1.2-inch tight-knit ribbed collar that stays crisp wash after wash, a boxy drop-shoulder cut, and pre-shrunk treatment for an unwavering silhouette.",
      material: "100% Organic Ring-Spun Cotton (240 GSM)",
      careInstructions: "Machine wash cold with like light colors. Do not bleach. Cool iron on reverse side.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=85",
          alt: "Classic Oversized Tee in Cream - Front View",
          position: 0,
        },
        {
          url: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=85",
          alt: "Classic Oversized Tee - Minimalist Back Cut",
          position: 1,
        },
        {
          url: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=85",
          alt: "Classic Oversized Tee - Detail Texture",
          position: 2,
        },
      ],
      colors: ["Cream / Off-White", "Earth Brown"],
    },
    {
      name: "Urban Cargo Pants",
      slug: "urban-cargo-pants",
      sku: "SDZ-CG-001",
      price: 1799,
      compareAtPrice: 2999,
      categorySlug: "cargo-pants",
      collectionSlug: "street-collection",
      featured: true,
      isNew: true,
      shortDescription: "Washed olive tactical cargos featuring 6 gusseted utility pockets and ankle cinches.",
      description:
        "Functional utility meets refined urban aesthetics. The Urban Cargo Pants are crafted from durable cotton twill that has undergone an enzyme wash for authentic vintage softness. Features 6 deep bellowed pockets with matte snap closures, articulated knee darts for freedom of movement, and adjustable hem drawstrings to toggle between straight-leg and tapered fits.",
      material: "98% Heavy Cotton Twill, 2% Elastane for Comfort Stretch",
      careInstructions: "Machine wash warm inside out. Tumble dry medium. Warm iron if needed.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=1000&q=85",
          alt: "Urban Cargo Pants in Washed Olive - Full Fit",
          position: 0,
        },
        {
          url: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1000&q=85",
          alt: "Urban Cargo Pants - Tactical Side Pockets Detail",
          position: 1,
        },
      ],
      colors: ["Washed Olive", "Deep Chocolate"],
    },
    {
      name: "Street Varsity Jacket",
      slug: "street-varsity-jacket",
      sku: "SDZ-JK-001",
      price: 2999,
      compareAtPrice: 3999,
      categorySlug: "jackets",
      collectionSlug: "winter-collection",
      featured: true,
      isNew: true,
      shortDescription: "Wool-blend varsity jacket with contrast cream sleeves and large back chenille 'S'.",
      description:
        "Our hero outerwear piece of the season. The Street Varsity Jacket reinterprets collegiate heritage with modern streetwear proportions. Built with a rich dark chocolate wool-blend body, soft vegan leather sleeves in contrast cream, custom snap hardware, and a striking oversized chenille embroidery of the SIDZIL emblem across the back shoulders.",
      material: "Body: 65% Wool, 35% Polyester; Sleeves: Premium PU Vegan Leather; Lining: Quilted Satin",
      careInstructions: "Dry clean only. Wipe sleeve marks with a damp microfiber cloth.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85",
          alt: "Street Varsity Jacket - Back View with S Chenille Emblem",
          position: 0,
        },
        {
          url: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1000&q=85",
          alt: "Street Varsity Jacket - Front Profile with Contrast Sleeves",
          position: 1,
        },
      ],
      colors: ["Brown & Cream", "All Chocolate"],
    },
    {
      name: "Premium Oversized Shirt",
      slug: "premium-oversized-shirt",
      sku: "SDZ-SH-001",
      price: 1599,
      compareAtPrice: 2199,
      categorySlug: "shirts",
      collectionSlug: "essentials",
      featured: false,
      isNew: false,
      shortDescription: "Textured waffle-weave drop-shoulder button-down in warm earthy taupe.",
      description:
        "Versatile for layered streetwear or clean standalone styling. Crafted from a custom woven waffle-textured cotton blend that breathes naturally while providing visual depth. Features mother-of-pearl finish buttons, a relaxed spread collar, and a gently curved hem.",
      material: "100% Waffle Weave Combed Cotton",
      careInstructions: "Machine wash cold on gentle cycle. Lay flat to dry to preserve woven texture.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=85",
          alt: "Premium Oversized Shirt in Taupe",
          position: 0,
        },
      ],
      colors: ["Earthy Taupe", "Soft Beige"],
    },
    {
      name: "Essential Minimalist Hoodie",
      slug: "essential-minimalist-hoodie",
      sku: "SDZ-HD-002",
      price: 1899,
      compareAtPrice: 2399,
      categorySlug: "hoodies",
      collectionSlug: "essentials",
      featured: false,
      isNew: false,
      shortDescription: "Subtle washed charcoal hoodie with concealed side pockets and clean finish.",
      description:
        "A stripped-back, minimalist essential. Features a clean seamless front without kangaroo pouch, integrating concealed side-seam zipper pockets instead. Heavy 380 GSM fleece with brushed interior.",
      material: "80% Cotton, 20% Polyester Fleece (380 GSM)",
      careInstructions: "Machine wash cold inside out. Tumble dry low.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=1000&q=85",
          alt: "Essential Minimalist Hoodie",
          position: 0,
        },
      ],
      colors: ["Washed Charcoal", "Deep Chocolate"],
    },
    {
      name: "Raw Edge Boxy Tee",
      slug: "raw-edge-boxy-tee",
      sku: "SDZ-TS-002",
      price: 1199,
      compareAtPrice: 1599,
      categorySlug: "t-shirts",
      collectionSlug: "street-collection",
      featured: false,
      isNew: true,
      shortDescription: "Distressed raw-edge hem boxy tee with vintage enzyme acid wash finish.",
      description:
        "Embracing imperfect beauty. Each Raw Edge Boxy Tee is hand-finished with subtle raw-edge sleeve cuffs and hem, then subjected to a mineral wash giving each piece a distinct, non-replicable gradient patina.",
      material: "100% Ring-Spun Vintage Washed Cotton (260 GSM)",
      careInstructions: "Machine wash cold with mild detergent. Do not wring.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=85",
          alt: "Raw Edge Boxy Tee in Earth Brown",
          position: 0,
        },
      ],
      colors: ["Earth Brown", "Sand Beige"],
    },
    {
      name: "Tactical Relaxed Parachute Pants",
      slug: "tactical-relaxed-parachute-pants",
      sku: "SDZ-CG-002",
      price: 1899,
      compareAtPrice: 2699,
      categorySlug: "cargo-pants",
      collectionSlug: "limited-edition",
      featured: false,
      isNew: true,
      shortDescription: "Ultra-lightweight technical parachute trousers with multi-pleats and elastic toggles.",
      description:
        "Modern architectural silhouette designed with exaggerated volume. Features technical water-resistant nylon, 3D cargo compartments, and bungee cord ankle toggles to transition from flowing balloon pants to locked cuffs.",
      material: "100% Water-Repellent Technical Ripstop Nylon",
      careInstructions: "Hand wash cold or gentle machine cycle. Air dry only.",
      images: [
        {
          url: "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1000&q=85",
          alt: "Tactical Relaxed Parachute Pants",
          position: 0,
        },
      ],
      colors: ["Deep Sand", "Night Black"],
    },
  ];

  const sizes = ["XS", "S", "M", "L", "XL", "XXL"];

  for (const p of products) {
    const categoryId = categoryMap.get(p.categorySlug);
    const collectionId = collectionMap.get(p.collectionSlug);

    const createdProduct = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        shortDescription: p.shortDescription,
        description: p.description,
        material: p.material,
        careInstructions: p.careInstructions,
        featured: p.featured,
        isNew: p.isNew,
        isActive: true,
        categoryId,
        collectionId,
        images: {
          create: p.images.map((img, idx) => ({
            imageUrl: img.url,
            storageKey: `products/seed/${p.sku.toLowerCase()}-${idx}.webp`,
            altText: img.alt,
            sortOrder: img.position ?? idx,
            isPrimary: (img.position ?? idx) === 0,
            fileSize: 245000,
            mimeType: "image/webp",
            // Legacy compatibility
            url: img.url,
            alt: img.alt,
            position: img.position ?? idx,
          })),
        },
      },
    });

    // Create Variants for every size and primary color
    for (const color of p.colors) {
      for (const size of sizes) {
        const variantSku = `${p.sku}-${color.substring(0, 3).toUpperCase()}-${size}`;
        const stock = Math.floor(Math.random() * 25) + 10; // 10 to 35 in stock

        const variant = await prisma.productVariant.create({
          data: {
            productId: createdProduct.id,
            size,
            color,
            sku: variantSku,
            price: p.price,
            stock,
            reservedStock: 0,
          },
        });

        // Initial inventory transaction log
        await prisma.inventoryTransaction.create({
          data: {
            variantId: variant.id,
            change: stock,
            reason: "INITIAL_STOCK",
            previousStock: 0,
            newStock: stock,
          },
        });
      }
    }

    // Add 2 realistic reviews per product
    await prisma.review.createMany({
      data: [
        {
          productId: createdProduct.id,
          userId: demoCustomer.id,
          userName: "Karan Singhal",
          rating: 5,
          title: "The drape and weight is phenomenal",
          comment: "I've tried almost every Indian streetwear label and SIDZIL's fabric quality is easily on par with international luxury brands. The stitch density and color richness are unmatched.",
          isVerifiedPurchase: true,
          isApproved: true,
        },
        {
          productId: createdProduct.id,
          userName: "Meera Nair",
          rating: 5,
          title: "True to size, premium feel",
          comment: "Got this for my brother and he hasn't stopped wearing it. The packaging, tag details, and embroidery finish make it feel very high-end.",
          isVerifiedPurchase: true,
          isApproved: true,
        },
      ],
    });
  }

  console.log("🛍️ Created 8 Products with complete variant matrix (XS-XXL) and verified reviews");

  // 6. Create Coupons
  await prisma.coupon.createMany({
    data: [
      {
        code: "STORY10",
        type: "PERCENTAGE",
        value: 10,
        minOrderAmount: 1000,
        maxDiscountAmount: 500,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
        usageLimit: 1000,
        perUserLimit: 2,
        isActive: true,
      },
      {
        code: "WELCOME200",
        type: "FIXED",
        value: 200,
        minOrderAmount: 1499,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        usageLimit: 500,
        perUserLimit: 1,
        isActive: true,
      },
      {
        code: "VIP500",
        type: "FIXED",
        value: 500,
        minOrderAmount: 2999,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        usageLimit: 200,
        perUserLimit: 1,
        isActive: true,
      },
    ],
  });

  // 7. Create Demo Order for Customer
  const firstVariant = await prisma.productVariant.findFirst({
    where: { product: { slug: "sidzil-signature-hoodie" }, size: "L" },
    include: { product: true },
  });

  if (firstVariant) {
    const order = await prisma.order.create({
      data: {
        orderNumber: "SID-2026-000001",
        userId: demoCustomer.id,
        customerName: demoCustomer.name || "Arjun Verma",
        customerEmail: demoCustomer.email,
        customerPhone: demoCustomer.phone || "+91 91234 56789",
        addressId: customerAddress.id,
        shippingAddress: JSON.stringify(customerAddress),
        subtotal: firstVariant.price,
        discount: 200,
        shipping: 0,
        total: firstVariant.price - 200,
        status: "CONFIRMED",
        paymentStatus: "PAID",
        fulfillmentStatus: "PROCESSING",
        idempotencyKey: "idem_demo_order_001",
        notes: "Leave package with building security if unavailable.",
        statusHistory: {
          create: [
            {
              fromStatus: "PLACED",
              toStatus: "CONFIRMED",
              reason: "Payment verified and captured via Razorpay UPI",
              changedBy: "SYSTEM",
            },
          ],
        },
        items: {
          create: [
            {
              variantId: firstVariant.id,
              productName: firstVariant.product.name,
              variantInfo: `Size: ${firstVariant.size} / Color: ${firstVariant.color}`,
              unitPrice: firstVariant.price,
              quantity: 1,
              totalPrice: firstVariant.price,
            },
          ],
        },
        payments: {
          create: [
            {
              gateway: "RAZORPAY",
              paymentId: "pay_sidzil_demo_success_001",
              orderIdRef: "order_sidzil_razorpay_001",
              amount: firstVariant.price - 200,
              currency: "INR",
              status: "SUCCESS",
              safeMetadata: JSON.stringify({ method: "UPI", vpa: "arjun@okhdfcbank" }),
            },
          ],
        },
      },
    });

    console.log(`📦 Created Demo Order ${order.orderNumber} for Arjun Verma`);
  }

  // 8. Audit Log
  await prisma.auditLog.create({
    data: {
      adminId: superAdmin.id,
      adminEmail: superAdmin.email,
      action: "SYSTEM_INITIALIZED",
      resource: "Database",
      details: JSON.stringify({ message: "SIDZIL production-ready seed applied successfully." }),
    },
  });

  console.log("✨ SIDZIL Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
