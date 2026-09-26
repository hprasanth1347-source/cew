"use client";

import { useEffect, useState } from "react";
import { Users, Mail, Phone, Calendar, ShoppingBag, IndianRupee, RefreshCw, Search } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface CustomerItem {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers");
      const data = await res.json();
      if (data.success) {
        setCustomers(data.data.customers);
      }
    } catch {
      showToast("Failed to load customer list", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone && c.phone.includes(q))
    );
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Customer Directory</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Registered customer accounts, lifetime order statistics, and retention analytics.
          </p>
        </div>

        <button
          onClick={fetchCustomers}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B89F87]" />
        <input
          type="text"
          placeholder="Search by customer name, email, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-2.5 rounded-full border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#6B4633]"
        />
      </div>

      {/* Table */}
      <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1E5D5]/60 text-xs font-semibold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
              <tr>
                <th className="py-4 px-6">Customer</th>
                <th className="py-4 px-6">Contact</th>
                <th className="py-4 px-6">Joined Date</th>
                <th className="py-4 px-6">Total Orders</th>
                <th className="py-4 px-6 text-right">Lifetime Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#B89F87]">
                    Loading customer directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#B89F87]">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-[#F7F0E6]/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#E7D6C1] flex items-center justify-center font-bold text-xs text-[#4B2F23]">
                          {(cust.name || cust.email).charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-[#2B1B14]">{cust.name || "Customer"}</p>
                          <p className="text-xs text-[#6B4633]">{cust.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-[#6B4633]">
                      <div className="space-y-1">
                        <span className="flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-[#B89F87]" />
                          {cust.email}
                        </span>
                        {cust.phone && (
                          <span className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-[#B89F87]" />
                            {cust.phone}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-[#6B4633]">
                      {new Date(cust.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="py-4 px-6">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1E5D5] text-xs font-semibold text-[#4B2F23]">
                        <ShoppingBag className="w-3 h-3" />
                        {cust.orderCount} orders
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right font-bold text-[#4B2F23]">
                      ₹{cust.totalSpent.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
