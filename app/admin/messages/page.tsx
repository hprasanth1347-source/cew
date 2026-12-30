"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, MessageSquare, Download, Trash2, RefreshCw } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  createdAt: string;
}

interface NewsletterSubscriberRow {
  id: string;
  email: string;
  status: string;
  subscribedAt: string;
}

export default function AdminMessagesPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"messages" | "newsletter">("messages");
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/messages");
      const json = await res.json();
      if (res.ok && json.success) {
        setMessages(json.data.messages || []);
        setSubscribers(json.data.subscribers || []);
      } else {
        showToast(json.message || "Failed to load inquiries", "error");
      }
    } catch {
      showToast("Network error loading messages", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusChange = async (
    type: "message" | "subscriber",
    id: string,
    status: string
  ) => {
    try {
      const res = await fetch("/api/admin/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, status }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast("Status updated", "success");
        await fetchData();
      } else {
        showToast(json.message || "Failed to update status", "error");
      }
    } catch {
      showToast("Network error updating status", "error");
    }
  };

  const handleDelete = async (type: "message" | "subscriber", id: string) => {
    if (!confirm("Delete this record permanently?")) return;
    try {
      const res = await fetch(`/api/admin/messages?type=${type}&id=${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast("Record deleted", "success");
        if (type === "message") {
          setMessages((prev) => prev.filter((m) => m.id !== id));
        } else {
          setSubscribers((prev) => prev.filter((s) => s.id !== id));
        }
      } else {
        showToast(json.message || "Delete failed", "error");
      }
    } catch {
      showToast("Network error deleting record", "error");
    }
  };

  const exportSubscribersCsv = () => {
    const active = subscribers.filter((s) => s.status === "ACTIVE");
    const rows = [
      ["Email", "Status", "Subscribed At"],
      ...active.map((s) => [s.email, s.status, new Date(s.subscribedAt).toISOString()]),
    ];
    const csv = "data:text/csv;charset=utf-8," + rows.map((r) => r.join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `sidzil_newsletter_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${active.length} active subscribers`, "success");
  };

  const unreadCount = messages.filter((m) => m.status === "UNREAD").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
            Inquiries &amp; Newsletter
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Review storefront contact form submissions and manage active newsletter subscribers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab === "newsletter" && subscribers.length > 0 && (
            <button
              onClick={exportSubscribersCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#35221A] text-[#FAF9F6] text-xs font-semibold uppercase tracking-wider hover:bg-[#4B2F23]"
            >
              <Download className="w-3.5 h-3.5" />
              Export Active CSV
            </button>
          )}
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#B89F87] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab("messages")}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            tab === "messages"
              ? "bg-[#4B2F23] text-[#FAF9F6]"
              : "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23]"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Contact Inquiries ({messages.length})
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#D4AF37] text-[#2B1B14] text-[10px]">
              {unreadCount} new
            </span>
          )}
        </button>

        <button
          onClick={() => setTab("newsletter")}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition ${
            tab === "newsletter"
              ? "bg-[#4B2F23] text-[#FAF9F6]"
              : "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23]"
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          Newsletter ({subscribers.length})
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#8C7B70]">Loading communications...</div>
      ) : tab === "messages" ? (
        messages.length === 0 ? (
          <div className="py-20 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl">
            <MessageSquare className="w-10 h-10 mx-auto text-[#B89F87] mb-3" />
            <h3 className="font-serif text-lg text-[#2B1B14]">No Customer Inquiries Yet</h3>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-[#2B1B14]">{m.name}</h3>
                    <p className="text-xs text-[#6B4633]">
                      <a href={`mailto:${m.email}`} className="underline">
                        {m.email}
                      </a>
                      {m.phone ? ` · ${m.phone}` : ""} ·{" "}
                      {new Date(m.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={(e) => handleStatusChange("message", m.id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-[#E7D6C1] bg-white text-xs font-bold text-[#35221A]"
                    >
                      <option value="UNREAD">UNREAD</option>
                      <option value="READ">READ</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                    <button
                      onClick={() => handleDelete("message", m.id)}
                      className="p-1.5 text-stone-400 hover:text-red-600"
                      title="Delete inquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-[#35221A] bg-white border border-[#E7D6C1]/70 rounded-xl p-4 whitespace-pre-wrap">
                  {m.message}
                </p>
              </div>
            ))}
          </div>
        )
      ) : subscribers.length === 0 ? (
        <div className="py-20 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl">
          <Mail className="w-10 h-10 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Newsletter Subscribers</h3>
        </div>
      ) : (
        <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#6B4633] bg-[#F7F0E6] text-[#35221A] font-bold">
                <th className="py-3 px-4">Subscriber Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Subscribed On</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]">
              {subscribers.map((s) => (
                <tr key={s.id} className="hover:bg-[#F7F0E6]/60">
                  <td className="py-3 px-4 font-semibold text-[#2B1B14]">{s.email}</td>
                  <td className="py-3 px-4">
                    <select
                      value={s.status}
                      onChange={(e) => handleStatusChange("subscriber", s.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg border border-[#E7D6C1] bg-white text-[11px] font-bold text-[#35221A]"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="UNSUBSCRIBED">UNSUBSCRIBED</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-[#6B4633]">
                    {new Date(s.subscribedAt).toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDelete("subscriber", s.id)}
                      className="p-1.5 text-stone-400 hover:text-red-600"
                      title="Delete subscriber"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
