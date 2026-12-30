"use client";

import React, { useState, useRef, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Lock,
  Mail,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { isStaffRole } from "@/lib/rbac";

function isSafeRelativeUrl(url: string | null): url is string {
  return Boolean(
    url &&
      url.startsWith("/") &&
      !url.startsWith("//") &&
      !url.startsWith("/\\") &&
      !url.includes(":")
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { login, loginWithGoogle } = useAuth();
  const { success, error } = useToast();

  const isUnauthorizedAdmin = searchParams.get("error") === "admin_unauthorized";
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // 2FA state
  const [isMfaStep, setIsMfaStep] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [recoveryCode, setRecoveryCode] = useState("");
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [loading, setLoading] = useState(false);

  const totpCode = otpDigits.join("");
  const isEmailFormatValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const showEmailInlineError = emailTouched && email.trim().length > 0 && !isEmailFormatValid;

  const navigateAfterLogin = (userRole?: string) => {
    if (isSafeRelativeUrl(callbackUrl)) {
      router.push(callbackUrl);
    } else if (userRole && isStaffRole(userRole)) {
      router.push("/admin");
    } else {
      router.push("/account");
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, "");
    if (!digitsOnly) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      return;
    }

    // Handle multi-digit paste or fast typing
    if (digitsOnly.length > 1) {
      const pasted = digitsOnly.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      for (let i = 0; i < pasted.length; i++) {
        next[i] = pasted[i];
      }
      setOtpDigits(next);
      const focusIdx = Math.min(pasted.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly;
    setOtpDigits(next);
    setFormError(null);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (otpDigits[index]) {
        const next = [...otpDigits];
        next[index] = "";
        setOtpDigits(next);
      } else if (index > 0) {
        const next = [...otpDigits];
        next[index - 1] = "";
        setOtpDigits(next);
        otpRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedDigits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pastedDigits) return;

    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pastedDigits.length; i++) {
      next[i] = pastedDigits[i];
    }
    setOtpDigits(next);
    setFormError(null);
    const targetIdx = Math.min(pastedDigits.length, 5);
    otpRefs.current[targetIdx]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isMfaStep && !isEmailFormatValid) {
      setEmailTouched(true);
      setFormError("Please enter a valid email address.");
      return;
    }

    if (!isMfaStep && !password) {
      setFormError("Please enter your password.");
      return;
    }

    setLoading(true);
    const res = await login(
      email.trim(),
      password,
      isMfaStep && !useRecovery ? totpCode : undefined,
      isMfaStep && useRecovery ? recoveryCode.trim() : undefined
    );
    setLoading(false);

    if (res.success) {
      success("Welcome back to SIDZIL!");
      navigateAfterLogin(res.user?.role);
    } else if (res.mfaRequired) {
      setIsMfaStep(true);
      setOtpDigits(["", "", "", "", "", ""]);
      setFormError(null);
      success("Password verified. Enter your two-factor authentication code.");
    } else {
      const msg = res.message || "Invalid credentials";
      setFormError(msg);
      error(msg);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    setLoading(true);
    const res = await loginWithGoogle();
    setLoading(false);

    if (res.success) {
      if (!res.user) return;
      success("Welcome to SIDZIL!");
      navigateAfterLogin(res.user.role);
    } else {
      const msg = res.message || "Google sign-in failed";
      setFormError(msg);
      error(msg);
    }
  };

  const stepMotion = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -8 },
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <div className="min-h-[100svh] bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-2">
      {/* Left Panel: Pure Photographic Canvas with White Logo & Tagline */}
      <aside className="relative hidden lg:block overflow-hidden bg-[#1D140F]">
        <Image
          src="/hero-luxury.jpg"
          alt="SIDZIL Campaign"
          fill
          priority
          sizes="50vw"
          className="object-cover object-[72%_center] outline outline-1 -outline-offset-1 outline-black/10"
          draggable={false}
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute bottom-10 left-10 z-10">
          <Logo variant="light" showTagline={true} size="lg" href="/" />
        </div>
      </aside>

      {/* Right Panel: Focused Warm-Cream Sign-In Surface */}
      <section className="flex flex-col justify-between min-h-[100svh] px-6 sm:px-12 lg:px-16 py-6 sm:py-10 bg-[#FAF9F6]">
        {/* Top Utility Row */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo variant="dark" showTagline={false} size="sm" href="/" />
          </div>
          <a
            href="/"
            className="relative z-20 ml-auto inline-flex items-center gap-2 min-h-[44px] px-3 -mr-3 text-xs font-mono uppercase tracking-widest text-[#6B4633] hover:text-[#2B1B14] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Store</span>
          </a>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[420px] mx-auto my-auto py-8">
          <AnimatePresence mode="wait">
            <motion.div key={isMfaStep ? "mfa-step" : "credentials-step"} {...stepMotion}>
              <div className="mb-8">
                <p className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#8C7B70] mb-2">
                  {isMfaStep ? "SECURITY CHALLENGE" : "ACCOUNT ACCESS"}
                </p>
                <h1 className="text-3xl sm:text-[34px] font-bold font-serif text-[#2B1B14] tracking-tight leading-tight [text-wrap:balance]">
                  {isMfaStep ? "Two-Factor Verification" : "Sign In to Your Story"}
                </h1>
                <p className="text-xs sm:text-sm text-[#6B4633] mt-2 leading-relaxed [text-wrap:pretty]">
                  {isMfaStep
                    ? "Enter the 6-digit code from your authenticator app to complete sign-in."
                    : "Access order history, live tracking, wishlist, and atelier administration."}
                </p>
              </div>

              {/* Admin Protected Route Banner */}
              {isUnauthorizedAdmin && !isMfaStep && (
                <div className="mb-5 p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-amber-950 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Staff Authentication Required</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed [text-wrap:pretty]">
                    Sign in with an authorized Administrator or Staff account to access the Admin Console.
                  </p>
                </div>
              )}

              {/* Inline Submission Error Banner */}
              {formError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{formError}</span>
                </div>
              )}

              {isMfaStep ? (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="p-3.5 bg-[#F7F0E6] border border-[#E7D6C1] rounded-xl flex items-center gap-3">
                    <ShieldCheck className="w-5 h-5 text-[#4B2F23] shrink-0" />
                    <div className="text-xs text-[#35221A] min-w-0">
                      <p className="font-semibold">Authenticated as</p>
                      <p className="text-[11px] text-[#6B4633] truncate font-mono">{email}</p>
                    </div>
                  </div>

                  {!useRecovery ? (
                    <div>
                      <label className="block text-[11px] font-mono font-semibold uppercase tracking-widest text-[#4B2F23] mb-2.5">
                        6-Digit Authenticator Code
                      </label>
                      <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                        {otpDigits.map((digit, index) => (
                          <input
                            key={index}
                            ref={(el) => {
                              otpRefs.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            autoFocus={index === 0}
                            autoComplete={index === 0 ? "one-time-code" : "off"}
                            aria-label={`Verification digit ${index + 1}`}
                            value={digit}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onPaste={handleOtpPaste}
                            className="w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-mono font-bold tabular-nums text-[#2B1B14] bg-white border border-[#D3C4AC] rounded-xl focus:outline-none focus:border-[#4B2F23] focus:ring-2 focus:ring-[#4B2F23]/20 transition-[border-color,box-shadow] duration-150"
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-mono font-semibold uppercase tracking-widest text-[#4B2F23] mb-2">
                        Emergency Recovery Code
                      </label>
                      <input
                        type="text"
                        required
                        autoFocus
                        value={recoveryCode}
                        onChange={(e) => {
                          setRecoveryCode(e.target.value.toUpperCase());
                          setFormError(null);
                        }}
                        placeholder="XXXX-XXXX"
                        className="w-full min-h-[48px] bg-white border border-[#D3C4AC] rounded-xl px-4 py-3 text-center text-base tracking-[0.2em] font-mono tabular-nums text-[#2B1B14] focus:outline-none focus:border-[#4B2F23] focus:ring-2 focus:ring-[#4B2F23]/20 transition-[border-color,box-shadow] duration-150"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUseRecovery(!useRecovery);
                        setFormError(null);
                      }}
                      className="min-h-[40px] text-[#6B4633] hover:text-[#2B1B14] underline underline-offset-4 font-medium transition-colors duration-150"
                    >
                      {useRecovery ? "Use authenticator app code" : "Lost device? Use recovery code"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMfaStep(false);
                        setOtpDigits(["", "", "", "", "", ""]);
                        setRecoveryCode("");
                        setFormError(null);
                      }}
                      className="min-h-[40px] px-2 text-[#8C7B70] hover:text-[#2B1B14] font-medium transition-colors duration-150"
                    >
                      Back
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      loading ||
                      (!useRecovery && totpCode.length < 6) ||
                      (useRecovery && !recoveryCode.trim())
                    }
                    className="w-full min-h-[48px] py-3.5 px-6 bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.2em] uppercase rounded-full shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 transition-[transform,background-color,box-shadow] duration-150 ease-out flex items-center justify-center gap-2"
                  >
                    <span>{loading ? "VERIFYING..." : "VERIFY & SIGN IN"}</span>
                    <ShieldCheck className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <>
                  {/* Google Sign-In */}
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className="w-full min-h-[48px] py-3 px-5 bg-white hover:bg-[#F7F0E6] text-[#2B1B14] text-xs font-mono font-bold tracking-[0.14em] uppercase rounded-full border border-[#D3C4AC] shadow-2xs active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 transition-[transform,background-color,border-color] duration-150 ease-out flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>

                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[#E7D6C1]" />
                    </div>
                    <div className="relative flex justify-center">
                      <span className="bg-[#FAF9F6] px-3 text-[10px] font-mono uppercase tracking-[0.2em] text-[#8C7B70]">
                        or sign in with email
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-[11px] font-mono font-semibold uppercase tracking-widest text-[#4B2F23] mb-1.5"
                      >
                        Email Address
                      </label>
                      <div className="relative flex items-center">
                        <Mail className="w-4 h-4 text-[#8C7B70] absolute left-3.5 pointer-events-none" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          onBlur={() => setEmailTouched(true)}
                          placeholder="name@example.com"
                          aria-invalid={showEmailInlineError}
                          className={`w-full min-h-[46px] bg-white border rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-[#2B1B14] placeholder:text-[#B89F87] focus:outline-none focus:ring-2 transition-[border-color,box-shadow] duration-150 ${
                            showEmailInlineError
                              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
                              : "border-[#D3C4AC] focus:border-[#4B2F23] focus:ring-[#4B2F23]/20"
                          }`}
                        />
                      </div>
                      {showEmailInlineError && (
                        <p className="text-[11px] text-red-700 mt-1.5">
                          Enter a valid email address (e.g. name@domain.com).
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label
                          htmlFor="login-password"
                          className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[#4B2F23]"
                        >
                          Password
                        </label>
                        <Link
                          href="/forgot-password"
                          className="text-[11px] text-[#6B4633] hover:text-[#2B1B14] underline underline-offset-4 transition-colors duration-150"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="relative flex items-center">
                        <Lock className="w-4 h-4 text-[#8C7B70] absolute left-3.5 pointer-events-none" />
                        <input
                          id="login-password"
                          type={showPassword ? "text" : "password"}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          placeholder="••••••••"
                          className="w-full min-h-[46px] bg-white border border-[#D3C4AC] rounded-xl pl-10 pr-12 py-2.5 text-sm text-[#2B1B14] placeholder:text-[#B89F87] focus:outline-none focus:border-[#4B2F23] focus:ring-2 focus:ring-[#4B2F23]/20 transition-[border-color,box-shadow] duration-150"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute right-0.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#8C7B70] hover:text-[#2B1B14] transition-colors duration-150"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full min-h-[48px] py-3.5 px-6 bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.2em] uppercase rounded-full shadow-sm active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 transition-[transform,background-color,box-shadow] duration-150 ease-out flex items-center justify-center gap-2 mt-2"
                    >
                      <span>{loading ? "AUTHENTICATING..." : "SIGN IN"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <p className="mt-8 text-center text-xs text-[#6B4633]">
                    New to CEW?{" "}
                    <Link
                      href="/register"
                      className="font-bold text-[#2B1B14] underline underline-offset-4 hover:text-[#6B4633] transition-colors duration-150"
                    >
                      Create an account
                    </Link>
                  </p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Copyright Footer */}
        <div className="flex items-center justify-between text-[11px] font-mono text-[#8C7B70] pt-4 border-t border-[#E7D6C1]/70">
          <span>© {new Date().getFullYear()} SIDZIL</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[#2B1B14] transition-colors duration-150">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#2B1B14] transition-colors duration-150">
              Terms
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100svh] bg-[#FAF9F6] flex items-center justify-center text-xs font-mono uppercase tracking-widest text-[#6B4633]">
          Loading authentication...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
