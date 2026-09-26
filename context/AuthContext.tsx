"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface User {
  id: string;
  name: string | null;
  email: string;
  phone?: string | null;
  role: "CUSTOMER" | "ADMIN" | "SUPER_ADMIN" | string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const getGuestId = () => {
    if (typeof window === "undefined") return undefined;
    let gid = localStorage.getItem("sidzil_guest_id");
    if (!gid) {
      gid = "guest_" + Math.random().toString(36).substring(2, 11);
      localStorage.setItem("sidzil_guest_id", gid);
    }
    return gid;
  };

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, guestId }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, message: data.message || "Login failed" };
      }

      setUser(data.data.user);
      return { success: true };
    } catch {
      return { success: false, message: "Network error occurred." };
    }
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone, guestId }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, message: data.message || "Registration failed" };
      }

      setUser(data.data.user);
      return { success: true };
    } catch {
      return { success: false, message: "Network error occurred." };
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
