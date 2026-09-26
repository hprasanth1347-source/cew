import React from "react";
import { prisma } from "@/lib/prisma";
import AdminOrdersClient from "./AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    include: {
      items: true,
      payments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif uppercase tracking-wider text-[#35221A]">
          CUSTOMER ORDERS & FULFILLMENT
        </h1>
        <p className="text-xs text-[#6B4633] mt-0.5">
          Process shipments, update delivery milestones, view payment reconciliation, and manage returns.
        </p>
      </div>

      <AdminOrdersClient initialOrders={orders as any} />
    </div>
  );
}
