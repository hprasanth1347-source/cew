"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  showToast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, type: ToastType = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const success = useCallback((msg: string) => toast(msg, "success"), [toast]);
  const error = useCallback((msg: string) => toast(msg, "error"), [toast]);
  const info = useCallback((msg: string) => toast(msg, "info"), [toast]);

  return (
    <ToastContext.Provider value={{ toast, showToast: toast, success, error, info }}>
      {children}
      <div className="fixed bottom-6 right-4 sm:bottom-8 sm:right-8 z-[9999] flex flex-col gap-2.5 max-w-md w-[calc(100vw-2rem)] sm:w-auto pointer-events-none">
        <AnimatePresence>
          {toasts.map((t) => {
            const isError = t.type === "error";
            const isSuccess = t.type === "success";

            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
                style={{
                  backgroundColor: isError ? "#991B1B" : isSuccess ? "#1C130E" : "#2B1B14",
                  color: isError ? "#FFFFFF" : "#FFF9F1",
                  borderColor: isError ? "#EF4444" : isSuccess ? "#D4AF37" : "#8C7B70",
                  borderWidth: "1.5px",
                  borderStyle: "solid",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.45), 0 8px 10px -6px rgba(0, 0, 0, 0.35)",
                }}
                className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3.5 rounded-xl text-xs sm:text-sm font-medium ${
                  isError ? "toast-msg-error" : isSuccess ? "toast-msg-success" : "toast-msg-info"
                }`}
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  {isSuccess && <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />}
                  {isError && <AlertCircle className="w-5 h-5 text-red-200 shrink-0 mt-0.5" />}
                  {!isSuccess && !isError && <Info className="w-5 h-5 text-[#E7D6C1] shrink-0 mt-0.5" />}
                  <span
                    className="leading-snug break-words"
                    style={{ color: isError ? "#FFFFFF" : "#FFF9F1" }}
                  >
                    {t.message}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  aria-label="Dismiss message"
                  className="opacity-80 hover:opacity-100 p-0.5 rounded transition shrink-0 mt-0.5 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
