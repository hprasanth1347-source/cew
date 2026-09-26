"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useToast } from "./ToastContext";

export interface WishlistItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string;
}

interface WishlistContextType {
  items: WishlistItem[];
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  itemCount: number;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const { success, info } = useToast();

  const getGuestId = () => {
    if (typeof window === "undefined") return undefined;
    let gid = localStorage.getItem("sidzil_guest_id");
    if (!gid) {
      gid = "guest_" + Math.random().toString(36).substring(2, 11);
      localStorage.setItem("sidzil_guest_id", gid);
    }
    return gid;
  };

  const refreshWishlist = useCallback(async () => {
    try {
      const guestId = getGuestId();
      const res = await fetch(`/api/wishlist?guestId=${guestId || ""}`);
      if (res.ok) {
        const json = await res.json();
        setItems(json.data.items || []);
      }
    } catch {
      // quiet fallback
    }
  }, []);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isInWishlist = (productId: string) => {
    return items.some((i) => i.productId === productId);
  };

  const toggleWishlist = async (productId: string) => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, guestId }),
      });

      const json = await res.json();
      if (res.ok) {
        if (json.data.isSaved) {
          success("Added to your wishlist ♥");
        } else {
          info("Removed from wishlist");
        }
        await refreshWishlist();
      }
    } catch {
      // fallback
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        isInWishlist,
        toggleWishlist,
        itemCount: items.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
}
