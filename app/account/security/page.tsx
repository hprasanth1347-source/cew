"use client";

import React, { useEffect, useState } from "react";
import {
  KeyRound,
  Laptop,
  Smartphone,
  AlertTriangle,
  Eye,
  EyeOff,
} from "lucide-react";
import ConfirmationModal from "@/components/dashboard/ConfirmationModal";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import { useToast } from "@/context/ToastContext";

interface SessionRecord {
  id: string;
  isCurrent: boolean;
  device: string;
  deviceType: string;
  location: string;
}

export default function CustomerSecurityPage() {
  const { success, error: toastError } = useToast();

  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Logout all sessions modal
  const [logoutAllModalOpen, setLogoutAllModalOpen] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  // Delete account modal
  const [deleteAccountModalOpen, setDeleteAccountModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const fetchSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/sessions");
      if (!res.ok) throw new Error("Failed to load sessions");
      const json = await res.json();
      if (json.success) {
        setSessions(json.data.sessions || []);
      } else {
        throw new Error(json.message || "Failed to load sessions");
      }
    } catch (err: unknown) {
      console.error("Sessions load error:", err);
      setError("Unable to load security records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toastError("New passwords do not match.");
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await fetch("/api/me/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Password updated successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toastError(data.message || "Failed to change password.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      const res = await fetch("/api/me/sessions/logout-all", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Logged out of all other devices successfully.");
        setLogoutAllModalOpen(false);
        fetchSessions();
      } else {
        toastError(data.message || "Failed to logout devices.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsLoggingOutAll(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText !== "DELETE MY SIDZIL ACCOUNT") {
      toastError("Please type 'DELETE MY SIDZIL ACCOUNT' exactly to confirm.");
      return;
    }

    setIsDeletingAccount(true);
    try {
      const res = await fetch("/api/me/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: deletePassword,
          confirmationText: deleteConfirmText,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Your account has been deleted. Redirecting...");
        setTimeout(() => {
          window.location.href = "/";
        }, 1500);
      } else {
        toastError(data.message || "Failed to delete account.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6">
        <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
          ACCOUNT DEFENSE
        </span>
        <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
          SECURITY & PRIVACY
        </h2>
        <p className="text-xs text-[#8C7B70] mt-1 font-sans">
          Manage cryptographic authentication passwords, active authorized sessions, and data erasure.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Password Change Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleChangePassword}
            className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#6B4633]" />
                <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  CHANGE PASSWORD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="text-xs font-mono text-[#8C7B70] hover:text-[#35221A] flex items-center gap-1"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPasswords ? "Hide" : "Show"}</span>
              </button>
            </div>

            <div className="space-y-3.5 pt-1">
              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  Current Password *
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  New Password *
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters with upper, lower, number, symbol"
                  className="w-full text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  Confirm New Password *
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#F1E5D5] flex items-center justify-between">
              <span className="text-[10px] text-[#8C7B70] font-sans">
                Follows NIST SP 800-63B standards.
              </span>

              <button
                type="submit"
                disabled={isChangingPassword}
                className="px-6 py-2.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition shadow-sm active:scale-95 disabled:opacity-50"
              >
                {isChangingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>

          {/* Danger Zone: Delete Account */}
          <div className="p-6 rounded-2xl bg-[#FFF9F9] border border-[#F2C4C4] space-y-3">
            <div className="flex items-center gap-2 text-[#991B1B]">
              <AlertTriangle className="w-4 h-4" />
              <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider">
                DELETE ATELIER ACCOUNT
              </h3>
            </div>

            <p className="text-xs text-[#7F1D1D] font-sans leading-relaxed">
              Permanently close your SIDZIL account. All personal credentials, wishlists, and delivery addresses will be wiped. Previous order invoices are archived in accordance with statutory accounting regulations.
            </p>

            <button
              type="button"
              onClick={() => setDeleteAccountModalOpen(true)}
              className="px-4 py-2 rounded-full border border-[#F2C4C4] bg-white text-[#991B1B] hover:bg-[#FBEBEB] text-xs font-mono font-bold uppercase tracking-wider transition active:scale-95"
            >
              Delete Account
            </button>
          </div>
        </div>

        {/* Right Column: Active Sessions (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[#6B4633]" />
                <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  ACTIVE SESSIONS
                </h3>
              </div>

              {sessions.length > 1 && (
                <button
                  onClick={() => setLogoutAllModalOpen(true)}
                  className="text-xs font-mono font-semibold text-[#991B1B] hover:underline"
                >
                  Log out others
                </button>
              )}
            </div>

            {loading ? (
              <ListSkeleton count={2} />
            ) : error ? (
              <ErrorState message={error} onRetry={fetchSessions} />
            ) : (
              <div className="space-y-3">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                      s.isCurrent
                        ? "bg-[#FAF5EE] border-[#D3C4AC]"
                        : "bg-[#FAF9F6] border-[#E7D6C1]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white border border-[#E7D6C1] flex items-center justify-center text-[#6B4633] shrink-0">
                        {s.deviceType === "Mobile" ? (
                          <Smartphone className="w-4 h-4" />
                        ) : (
                          <Laptop className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#35221A] truncate font-mono">
                            {s.device}
                          </span>
                          {s.isCurrent && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#EAF3EA] text-[#1E562A] text-[9px] font-mono font-bold uppercase">
                              This Device
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#8C7B70] font-sans block">
                          {s.location} · Active now
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] text-[#8C7B70] pt-2 border-t border-[#F1E5D5] font-sans">
              Sessions are cryptographically protected via rotated HMAC JWT tokens.
            </p>
          </div>
        </div>
      </div>

      {/* Logout All Sessions Modal */}
      <ConfirmationModal
        isOpen={logoutAllModalOpen}
        onClose={() => setLogoutAllModalOpen(false)}
        onConfirm={handleLogoutAll}
        title="Log Out of All Other Devices?"
        message="This will instantly invalidate all active sessions across phones, tablets, or other computers. Your current browser session will remain active."
        confirmText="Log Out Other Devices"
        cancelText="Cancel"
        isLoading={isLoggingOutAll}
      />

      {/* Delete Account Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteAccountModalOpen}
        onClose={() => setDeleteAccountModalOpen(false)}
        onConfirm={() => {
          const form = document.getElementById("delete-account-form") as HTMLFormElement;
          if (form) form.requestSubmit();
        }}
        title="Confirm Account Deletion"
        message="This is a permanent, non-reversible action. Please re-authenticate with your password and confirm below."
        confirmText="Permanently Delete"
        cancelText="Keep My Account"
        isDestructive={true}
        isLoading={isDeletingAccount}
      >
        <form
          id="delete-account-form"
          onSubmit={handleDeleteAccount}
          className="space-y-3.5 text-left pt-2"
        >
          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Account Password *
            </label>
            <input
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Confirm your password"
              className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#991B1B]"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Type &ldquo;DELETE MY SIDZIL ACCOUNT&rdquo; to confirm *
            </label>
            <input
              type="text"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE MY SIDZIL ACCOUNT"
              className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#991B1B]"
            />
          </div>
        </form>
      </ConfirmationModal>
    </div>
  );
}
