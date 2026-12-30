import fs from "fs";
import path from "path";
import { prisma } from "../lib/prisma";

const SNAPSHOT_PATH = path.resolve(process.cwd(), "prisma/migration-snapshot.json");

interface MigrationSnapshot {
  exportedAt: string;
  brandSettings: Awaited<ReturnType<typeof prisma.brandSettings.findMany>>;
  storeSettings: Awaited<ReturnType<typeof prisma.storeSettings.findMany>>;
  users: Awaited<ReturnType<typeof prisma.user.findMany>>;
  addresses: Awaited<ReturnType<typeof prisma.address.findMany>>;
  categories: Awaited<ReturnType<typeof prisma.category.findMany>>;
  collections: Awaited<ReturnType<typeof prisma.collection.findMany>>;
  products: Awaited<ReturnType<typeof prisma.product.findMany>>;
  productImages: Awaited<ReturnType<typeof prisma.productImage.findMany>>;
  productVariants: Awaited<ReturnType<typeof prisma.productVariant.findMany>>;
  coupons: Awaited<ReturnType<typeof prisma.coupon.findMany>>;
  reviews: Awaited<ReturnType<typeof prisma.review.findMany>>;
  newsletterSubscribers: Awaited<ReturnType<typeof prisma.newsletterSubscriber.findMany>>;
  contactMessages: Awaited<ReturnType<typeof prisma.contactMessage.findMany>>;
  orders: Awaited<ReturnType<typeof prisma.order.findMany>>;
  orderItems: Awaited<ReturnType<typeof prisma.orderItem.findMany>>;
  payments: Awaited<ReturnType<typeof prisma.payment.findMany>>;
  orderStatusHistory: Awaited<ReturnType<typeof prisma.orderStatusHistory.findMany>>;
  returnRequests: Awaited<ReturnType<typeof prisma.returnRequest.findMany>>;
  returnItems: Awaited<ReturnType<typeof prisma.returnItem.findMany>>;
}

async function exportSnapshot() {
  console.log("Exporting SQLite database records to prisma/migration-snapshot.json...");

  const snapshot: MigrationSnapshot = {
    exportedAt: new Date().toISOString(),
    brandSettings: await prisma.brandSettings.findMany(),
    storeSettings: await prisma.storeSettings.findMany(),
    users: await prisma.user.findMany(),
    addresses: await prisma.address.findMany(),
    categories: await prisma.category.findMany(),
    collections: await prisma.collection.findMany(),
    products: await prisma.product.findMany(),
    productImages: await prisma.productImage.findMany(),
    productVariants: await prisma.productVariant.findMany(),
    coupons: await prisma.coupon.findMany(),
    reviews: await prisma.review.findMany(),
    newsletterSubscribers: await prisma.newsletterSubscriber.findMany(),
    contactMessages: await prisma.contactMessage.findMany(),
    orders: await prisma.order.findMany(),
    orderItems: await prisma.orderItem.findMany(),
    payments: await prisma.payment.findMany(),
    orderStatusHistory: await prisma.orderStatusHistory.findMany(),
    returnRequests: await prisma.returnRequest.findMany(),
    returnItems: await prisma.returnItem.findMany(),
  };

  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), "utf-8");

  console.log("Snapshot written successfully:");
  console.log({
    users: snapshot.users.length,
    categories: snapshot.categories.length,
    collections: snapshot.collections.length,
    products: snapshot.products.length,
    productVariants: snapshot.productVariants.length,
    productImages: snapshot.productImages.length,
    coupons: snapshot.coupons.length,
    orders: snapshot.orders.length,
  });
}

async function importSnapshot() {
  const dbUrl = process.env.DATABASE_URL || "";
  if (!dbUrl.startsWith("postgres://") && !dbUrl.startsWith("postgresql://")) {
    throw new Error(
      "Refusing to import: DATABASE_URL must point to PostgreSQL (postgres:// or postgresql://)."
    );
  }

  if (!fs.existsSync(SNAPSHOT_PATH)) {
    throw new Error(`Snapshot file not found at ${SNAPSHOT_PATH}. Run --export first.`);
  }

  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf-8")) as MigrationSnapshot;
  console.log(`Importing snapshot exported at ${snapshot.exportedAt} into PostgreSQL...`);

  for (const row of snapshot.brandSettings) {
    await prisma.brandSettings.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.storeSettings) {
    await prisma.storeSettings.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.users) {
    await prisma.user.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.addresses) {
    await prisma.address.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.categories) {
    await prisma.category.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.collections) {
    await prisma.collection.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.products) {
    await prisma.product.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.productImages) {
    await prisma.productImage.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.productVariants) {
    await prisma.productVariant.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.coupons) {
    await prisma.coupon.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.reviews) {
    await prisma.review.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.newsletterSubscribers) {
    await prisma.newsletterSubscriber.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.contactMessages) {
    await prisma.contactMessage.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.orders) {
    await prisma.order.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.orderItems) {
    await prisma.orderItem.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.payments) {
    await prisma.payment.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.orderStatusHistory) {
    await prisma.orderStatusHistory.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.returnRequests) {
    await prisma.returnRequest.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  for (const row of snapshot.returnItems) {
    await prisma.returnItem.upsert({
      where: { id: row.id },
      update: row,
      create: row,
    });
  }

  console.log("PostgreSQL import completed successfully.");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--export")) {
    await exportSnapshot();
  } else if (args.includes("--import")) {
    await importSnapshot();
  } else {
    console.log("Usage:");
    console.log("  npm run db:export       # Step 1 (on SQLite): export prisma/migration-snapshot.json");
    console.log("  npm run db:import:pg    # Step 2 (on PostgreSQL): upsert snapshot into Supabase Postgres");
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("Migration error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
