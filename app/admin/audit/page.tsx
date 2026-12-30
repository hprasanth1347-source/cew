"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, ShieldAlert, Search, RefreshCw } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface AuditLogRow {
  id: string;
  adminEmail: string;
  action: string;
  resource: string;
  resourceId: string | null;
  details: string | null;
  ipAddress: string | null;
  status: string;
  createdAt: string;
}

interface SecurityEventRow {
  id: string;
  eventType: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: string | null;
  createdAt: string;
  user: { email: string; name: string | null; role: string } | null;
}

export default function AdminAuditPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"audit" | "security">("audit");
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/audit");
      const json = await res.json();
      if (res.ok && json.success) {
        setAuditLogs(json.data.auditLogs || []);
        setSecurityEvents(json.data.securityEvents || []);
      } else {
        showToast(json.message || "Failed to load audit logs", "error");
      }
    } catch {
      showToast("Network error loading audit logs", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const q = search.trim().toLowerCase();

  const filteredAudit = auditLogs.filter(
    (log) =>
      !q ||
      log.adminEmail.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.resource.toLowerCase().includes(q) ||
      (log.resourceId || "").toLowerCase().includes(q)
  );

  const filteredSecurity = securityEvents.filter(
    (ev) =>
      !q ||
      ev.eventType.toLowerCase().includes(q) ||
      (ev.user?.email || "").toLowerCase().includes(q) ||
      (ev.ipAddress || "").toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
            Audit Trail &amp; Security Logs
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Inspect administrative state mutations, MFA events, login failures, and security triggers.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#B89F87] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
        <div className="flex gap-2">
          <button
            onClick={() => setTab("audit")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
              tab === "audit"
                ? "bg-[#4B2F23] text-[#FAF9F6]"
                : "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Admin Audit ({auditLogs.length})
          </button>
          <button
            onClick={() => setTab("security")}
            className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
              tab === "security"
                ? "bg-[#4B2F23] text-[#FAF9F6]"
                : "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23]"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Security Events ({securityEvents.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8C7B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter action, actor, or IP..."
            className="w-full bg-[#FAF9F6] border border-[#E7D6C1] rounded-xl pl-10 pr-3 py-2 text-xs text-[#35221A] focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          {tab === "audit" ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#6B4633] bg-[#F7F0E6] text-[#35221A] font-bold">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D6C1]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#8C7B70]">
                      Loading audit logs...
                    </td>
                  </tr>
                ) : filteredAudit.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#8C7B70]">
                      No audit entries found.
                    </td>
                  </tr>
                ) : (
                  filteredAudit.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F7F0E6]/60 align-top">
                      <td className="py-3 px-4 font-mono text-[11px] text-[#6B4633] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#2B1B14]">
                        {log.adminEmail}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-[#E7D6C1] text-[#35221A] font-mono font-bold text-[10px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#4B2F23]">
                        {log.resource}
                        {log.resourceId ? ` (${log.resourceId})` : ""}
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-[#6B4633] max-w-sm break-all">
                        {log.details || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#6B4633] bg-[#F7F0E6] text-[#35221A] font-bold">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Event Type</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D6C1]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#8C7B70]">
                      Loading security events...
                    </td>
                  </tr>
                ) : filteredSecurity.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[#8C7B70]">
                      No security events recorded.
                    </td>
                  </tr>
                ) : (
                  filteredSecurity.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#F7F0E6]/60 align-top">
                      <td className="py-3 px-4 font-mono text-[11px] text-[#6B4633] whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[10px]">
                          {ev.eventType}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#2B1B14] font-semibold">
                        {ev.user?.email || "Anonymous"}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#6B4633]">
                        {ev.ipAddress || "—"}
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-[#6B4633] max-w-sm break-all">
                        {ev.metadata || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
