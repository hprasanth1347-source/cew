"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, RefreshCw, Clock, UserCheck, Activity } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface AuditLogItem {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  resource: string;
  resourceId: string | null;
  metadata: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/audit-logs");
      const data = await res.json();
      if (data.success) {
        setLogs(data.data.logs);
      }
    } catch {
      showToast("Failed to fetch audit records", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Security & Audit Trail</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Immutable log of all administrative actions, stock changes, order status overrides, and security events.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Logs
        </button>
      </div>

      {/* Logs Table */}
      <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1E5D5]/60 text-xs font-semibold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
              <tr>
                <th className="py-4 px-6">Timestamp</th>
                <th className="py-4 px-6">Administrator</th>
                <th className="py-4 px-6">Action</th>
                <th className="py-4 px-6">Resource / ID</th>
                <th className="py-4 px-6">Details / Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14] font-mono text-xs">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#B89F87] font-sans">
                    Loading security audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#B89F87] font-sans">
                    No administrative actions recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  let parsedMeta = null;
                  if (log.metadata) {
                    try {
                      parsedMeta = JSON.parse(log.metadata);
                    } catch {
                      parsedMeta = log.metadata;
                    }
                  }

                  return (
                    <tr key={log.id} className="hover:bg-[#F7F0E6]/50 transition-colors">
                      <td className="py-4 px-6 text-[#6B4633] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>

                      <td className="py-4 px-6 font-sans text-xs font-semibold text-[#4B2F23]">
                        {log.adminEmail}
                      </td>

                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E7D6C1] text-[#4B2F23] font-bold text-[10px] tracking-wider uppercase">
                          {log.action}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-stone-600">
                        {log.resource} {log.resourceId ? `(${log.resourceId.slice(0, 10)}...)` : ""}
                      </td>

                      <td className="py-4 px-6 max-w-xs truncate text-[#6B4633]">
                        {parsedMeta ? (
                          <pre className="bg-white/80 p-2 rounded-lg border border-[#E7D6C1] overflow-x-auto text-[10px]">
                            {JSON.stringify(parsedMeta, null, 2)}
                          </pre>
                        ) : (
                          "—"
                        )}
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
