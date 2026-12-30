"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Smartphone,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Lock,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface UserSecurityProfile {
  id: string;
  name: string | null;
  email: string;
  role: string;
  mfaEnabled: boolean;
}

interface MfaEnrollmentState {
  secret: string;
  otpauthUri: string;
  recoveryCodes: string[];
}

export default function AdminSecurityPage() {
  const { success, error } = useToast();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profile, setProfile] = useState<UserSecurityProfile | null>(null);

  // Password rotation state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // MFA enrollment & management state
  const [initiatingMfa, setInitiatingMfa] = useState(false);
  const [enrollment, setEnrollment] = useState<MfaEnrollmentState | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [verifyingMfa, setVerifyingMfa] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disablingMfa, setDisablingMfa] = useState(false);

  const fetchSecurityProfile = useCallback(async () => {
    setLoadingProfile(true);
    try {
      const res = await fetch("/api/auth/me");
      const json = await res.json();
      if (res.ok && json.success && json.data?.user) {
        setProfile(json.data.user);
      }
    } catch {
      error("Failed to load account security status");
    } finally {
      setLoadingProfile(false);
    }
  }, [error]);

  useEffect(() => {
    fetchSecurityProfile();
  }, [fetchSecurityProfile]);

  const passwordRules = [
    { label: "At least 8 characters", met: newPassword.length >= 8 },
    { label: "One uppercase letter (A-Z)", met: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter (a-z)", met: /[a-z]/.test(newPassword) },
    { label: "One numeric digit (0-9)", met: /[0-9]/.test(newPassword) },
    { label: "One special symbol (!@#$%^&*)", met: /[^A-Za-z0-9]/.test(newPassword) },
  ];

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      error("New password and confirmation do not match");
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success("Admin password rotated and other active sessions invalidated.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        error(json.message || "Failed to update password");
      }
    } catch {
      error("Network error updating password");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleStartMfaSetup = async () => {
    setInitiatingMfa(true);
    try {
      const res = await fetch("/api/auth/mfa/setup", { method: "POST" });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setEnrollment({
          secret: json.data.secret,
          otpauthUri: json.data.otpauthUri,
          recoveryCodes: json.data.recoveryCodes || [],
        });
        setTotpCode("");
        success("2FA setup initialized. Add the key to your authenticator app and verify a code.");
      } else {
        error(json.message || "Failed to start 2FA setup");
      }
    } catch {
      error("Network error initiating 2FA setup");
    } finally {
      setInitiatingMfa(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totpCode.trim().length !== 6) {
      error("Enter the 6-digit code from your authenticator app");
      return;
    }

    setVerifyingMfa(true);
    try {
      const res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode.trim() }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success("Two-factor authentication is now enabled for this account.");
        setEnrollment(null);
        setTotpCode("");
        await fetchSecurityProfile();
      } else {
        error(json.message || "Invalid verification code");
      }
    } catch {
      error("Network error verifying 2FA code");
    } finally {
      setVerifyingMfa(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disablePassword) {
      error("Enter your current password to disable 2FA");
      return;
    }

    setDisablingMfa(true);
    try {
      const res = await fetch("/api/auth/mfa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success("Two-factor authentication has been disabled.");
        setDisablePassword("");
        setEnrollment(null);
        await fetchSecurityProfile();
      } else {
        error(json.message || "Failed to disable 2FA");
      }
    } catch {
      error("Network error disabling 2FA");
    } finally {
      setDisablingMfa(false);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      success(`${label} copied to clipboard`);
    } catch {
      error("Clipboard permission unavailable");
    }
  };

  const handleDownloadRecoveryCodes = () => {
    if (!enrollment?.recoveryCodes?.length) return;
    const content = [
      "SIDZIL ADMIN RECOVERY CODES",
      `Account: ${profile?.email || "admin"}`,
      `Generated: ${new Date().toISOString()}`,
      "",
      "Store these single-use backup codes in a secure password manager.",
      "",
      ...enrollment.recoveryCodes,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sidzil-recovery-codes.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
            Admin Security &amp; 2FA
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Rotate administrator credentials and manage TOTP two-factor authentication.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {profile && (
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                profile.mfaEnabled
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : "bg-amber-100 text-amber-800 border border-amber-200"
              }`}
            >
              {profile.mfaEnabled ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  2FA Active
                </>
              ) : (
                <>
                  <ShieldAlert className="w-3.5 h-3.5" />
                  2FA Not Enabled
                </>
              )}
            </span>
          )}
          <button
            type="button"
            onClick={fetchSecurityProfile}
            className="flex items-center gap-2 px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Password Rotation Card */}
      <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#6B4633]" />
              Rotate Administrator Password
            </h2>
            <p className="text-xs text-[#6B4633] mt-1">
              Updating your password immediately revokes all other active sessions for{" "}
              <span className="font-semibold text-[#2B1B14]">{profile?.email || "your account"}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#6B4633] hover:text-[#2B1B14]"
          >
            {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPasswords ? "Hide" : "Show"}
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Current Password
              </label>
              <input
                type={showPasswords ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                New Password
              </label>
              <input
                type={showPasswords ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Confirm New Password
              </label>
              <input
                type={showPasswords ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
            {passwordRules.map((rule) => (
              <div
                key={rule.label}
                className={`flex items-center gap-2 text-xs ${
                  rule.met ? "text-emerald-700 font-medium" : "text-[#8A7361]"
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    rule.met ? "text-emerald-600" : "text-[#D4C3B0]"
                  }`}
                />
                <span>{rule.label}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={updatingPassword || passwordRules.some((r) => !r.met)}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#2B1B14] text-[#FAF9F6] rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#4B2F23] disabled:opacity-50 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              {updatingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>

      {/* Two-Factor Authentication Card */}
      <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#6B4633]" />
            Two-Factor Authentication (TOTP)
          </h2>
          <p className="text-xs text-[#6B4633] mt-1">
            Require a rotating 6-digit authenticator code (Google Authenticator, 1Password, Authy) on every admin sign-in.
          </p>
        </div>

        {profile?.mfaEnabled && !enrollment ? (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Two-Factor Authentication is enabled.</p>
                <p className="mt-0.5 text-emerald-800">
                  Admin login requires either a 6-digit TOTP code or one of your single-use recovery codes.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleDisableMfa}
              className="p-5 rounded-xl border border-red-200 bg-white space-y-4"
            >
              <h3 className="text-sm font-semibold text-[#2B1B14]">
                Disable Two-Factor Authentication
              </h3>
              <p className="text-xs text-[#6B4633]">
                Confirm your current password to remove 2FA protection from this administrator account.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="password"
                  required
                  placeholder="Enter current password"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                />
                <button
                  type="submit"
                  disabled={disablingMfa}
                  className="px-6 py-2.5 bg-red-700 text-white rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-red-800 disabled:opacity-50 transition-colors"
                >
                  {disablingMfa ? "Disabling..." : "Disable 2FA"}
                </button>
              </div>
            </form>
          </div>
        ) : !enrollment ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl border border-[#E7D6C1] bg-white">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#2B1B14]">
                Protect Admin Console with Authenticator App
              </p>
              <p className="text-xs text-[#6B4633]">
                Generates a fresh TOTP secret key and 8 single-use emergency recovery codes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleStartMfaSetup}
              disabled={initiatingMfa}
              className="shrink-0 px-6 py-2.5 bg-[#2B1B14] text-[#FAF9F6] rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#4B2F23] disabled:opacity-50 transition-colors"
            >
              {initiatingMfa ? "Generating..." : "Set Up 2FA"}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step 1: Add to Authenticator */}
            <div className="p-5 rounded-xl border border-[#E7D6C1] bg-white space-y-4">
              <h3 className="text-sm font-semibold text-[#2B1B14]">
                1. Add Account Key to Authenticator App
              </h3>
              <p className="text-xs text-[#6B4633]">
                Open your authenticator app and add a time-based account using this setup key, or open the provisioning link directly on this device.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E7D6C1]">
                <code className="text-xs sm:text-sm font-mono font-bold tracking-widest text-[#2B1B14] break-all">
                  {enrollment.secret}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyText(enrollment.secret, "Setup key")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B89F87] text-xs font-semibold text-[#4B2F23] hover:bg-[#F1E5D5]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Key
                  </button>
                  <a
                    href={enrollment.otpauthUri}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2B1B14] text-[#FAF9F6] text-xs font-semibold hover:bg-[#4B2F23]"
                  >
                    Open App
                  </a>
                </div>
              </div>
            </div>

            {/* Step 2: Save Recovery Codes */}
            <div className="p-5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#2B1B14]">
                    2. Save Emergency Recovery Codes
                  </h3>
                  <p className="text-xs text-[#6B4633]">
                    Shown once. Store these codes offline in case you lose access to your authenticator device.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(enrollment.recoveryCodes.join("\n"), "Recovery codes")
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B89F87] bg-white text-xs font-semibold text-[#4B2F23] hover:bg-[#F1E5D5]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadRecoveryCodes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#B89F87] bg-white text-xs font-semibold text-[#4B2F23] hover:bg-[#F1E5D5]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .txt
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {enrollment.recoveryCodes.map((code) => (
                  <div
                    key={code}
                    className="px-3 py-2 rounded-lg bg-white border border-[#E7D6C1] text-center font-mono text-xs font-bold text-[#2B1B14]"
                  >
                    {code}
                  </div>
                ))}
              </div>
            </div>

            {/* Step 3: Verify Code to Activate */}
            <form
              onSubmit={handleVerifyMfa}
              className="p-5 rounded-xl border border-[#E7D6C1] bg-white space-y-4"
            >
              <h3 className="text-sm font-semibold text-[#2B1B14]">
                3. Enter 6-Digit Verification Code to Activate
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                  className="w-full sm:w-48 px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-center font-mono text-base tracking-[0.25em] focus:outline-none focus:border-[#4B2F23]"
                />
                <button
                  type="submit"
                  disabled={verifyingMfa || totpCode.length !== 6}
                  className="px-6 py-2.5 bg-[#2B1B14] text-[#FAF9F6] rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#4B2F23] disabled:opacity-50 transition-colors"
                >
                  {verifyingMfa ? "Verifying..." : "Verify & Enable 2FA"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEnrollment(null);
                    setTotpCode("");
                  }}
                  className="px-5 py-2.5 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
