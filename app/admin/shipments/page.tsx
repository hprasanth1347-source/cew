import React from "react";
import AdminShipmentsClient from "./AdminShipmentsClient";

export const dynamic = "force-dynamic";

export default function AdminShipmentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif uppercase tracking-wider text-[#35221A]">
          DISPATCH & SHIPMENT MANAGEMENT
        </h1>
        <p className="text-xs text-[#6B4633] mt-0.5">
          Track couriers, monitor transit milestones, sync third-party tracking, and manage automated AWB generation.
        </p>
      </div>

      <AdminShipmentsClient />
    </div>
  );
}
