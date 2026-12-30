"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  Unlock,
  LogOut,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface AdminUserRow {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  mfaEnabled: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  orderCount: number;
  reviewCount: number;
  totalSpent: number;
}

const ROLES = ["ALL", "CUSTOMER", "SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"];

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const json = await res.json();
      if (res.ok && json.success) {
        setUsers(json.data.users || []);
        setCurrentUserRole(json.data.currentUserRole || "ADMIN");
        setCurrentUserId(json.data.currentUserId || "");
      } else {
        showToast(json.message || "Failed to load users", "error");
      }
    } catch {
      showToast("Network error loading users", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUpdateUser = async (
    userId: string,
    patch: { role?: string; status?: string; unlock?: boolean; revokeSessions?: boolean },
    successMsg: string
  ) => {
    setBusyId(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...patch }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast(successMsg, "success");
        await fetchUsers();
      } else {
        showToast(json.message || "Failed to update account", "error");
      }
    } catch {
      showToast("Network error updating account", "error");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.email.toLowerCase().includes(q) ||
      (u.name || "").toLowerCase().includes(q) ||
      (u.phone || "").includes(q);
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
            Customers &amp; Accounts
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Inspect customer lifetime spend, unlock locked logins, revoke sessions, and manage role permissions.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#B89F87] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-4 flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#8C7B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full bg-white border border-[#E7D6C1] rounded-xl pl-10 pr-3 py-2 text-xs text-[#35221A] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ROLES.map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition ${
                roleFilter === r
                  ? "bg-[#4B2F23] text-[#FAF9F6]"
                  : "bg-[#F7F0E6] text-[#4B2F23] hover:bg-[#E7D6C1]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#6B4633] bg-[#F7F0E6] text-[#35221A] font-bold">
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status &amp; 2FA</th>
                <th className="py-3 px-4">Orders / Spend</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8C7B70]">
                    Loading customer and staff accounts...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8C7B70]">
                    <Users className="w-8 h-8 mx-auto mb-2 text-[#B89F87]" />
                    No accounts match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const isLocked = u.lockedUntil && new Date(u.lockedUntil) > new Date();
                  const busy = busyId === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-[#F7F0E6]/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#2B1B14]">
                          {u.name || "Unnamed User"}{" "}
                          {isSelf && (
                            <span className="text-[10px] font-mono text-[#6B4633]">(You)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-[#6B4633]">{u.email}</p>
                        {u.phone && (
                          <p className="text-[10px] font-mono text-[#8C7B70]">{u.phone}</p>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {currentUserRole === "SUPER_ADMIN" && !isSelf ? (
                          <select
                            disabled={busy}
                            value={u.role}
                            onChange={(e) =>
                              handleUpdateUser(
                                u.id,
                                { role: e.target.value },
                                `Role updated to ${e.target.value}`
                              )
                            }
                            className="bg-white border border-[#E7D6C1] rounded-lg px-2 py-1 text-[11px] font-bold text-[#35221A]"
                          >
                            {["CUSTOMER", "SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-[#E7D6C1] text-[#35221A] font-mono font-bold text-[10px] uppercase">
                            {u.role}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {!isSelf ? (
                            <select
                              disabled={busy}
                              value={u.status}
                              onChange={(e) =>
                                handleUpdateUser(
                                  u.id,
                                  { status: e.target.value },
                                  `Account status set to ${e.target.value}`
                                )
                              }
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold uppercase ${
                                u.status === "ACTIVE"
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                  : "border-red-300 bg-red-50 text-red-800"
                              }`}
                            >
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="SUSPENDED">SUSPENDED</option>
                              <option value="BLOCKED">BLOCKED</option>
                            </select>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              {u.status}
                            </span>
                          )}

                          {u.mfaEnabled && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF1D6] text-[#7A5B0B] text-[10px] font-bold">
                              <ShieldCheck className="w-3 h-3" />
                              2FA
                            </span>
                          )}
                        </div>
                        {isLocked && (
                          <p className="text-[10px] text-red-700 font-semibold">
                            Locked ({u.failedLoginAttempts} failed logins)
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <p className="font-bold text-[#2B1B14]">
                          ₹{u.totalSpent.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[10px] text-[#6B4633]">{u.orderCount} order(s)</p>
                      </td>

                      <td className="py-3.5 px-4 text-[11px] text-[#6B4633]">
                        {u.lastLoginAt
                          ? new Date(u.lastLoginAt).toLocaleString("en-IN")
                          : "Never logged in"}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {(isLocked || u.failedLoginAttempts > 0) && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                handleUpdateUser(
                                  u.id,
                                  { unlock: true },
                                  `Unlocked ${u.email}`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-bold hover:bg-amber-100"
                              title="Reset Login Lockout"
                            >
                              <Unlock className="w-3 h-3" />
                              Unlock
                            </button>
                          )}
                          <button
                            disabled={busy}
                            onClick={() =>
                              handleUpdateUser(
                                u.id,
                                { revokeSessions: true },
                                `Revoked active sessions for ${u.email}`
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#B89F87] bg-white text-[#4B2F23] text-[10px] font-bold hover:bg-[#F1E5D5]"
                            title="Force Sign-Out All Devices"
                          >
                            <LogOut className="w-3 h-3" />
                            Revoke Sessions
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
