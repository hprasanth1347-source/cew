"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useToast } from "./ToastContext";
import { DEFAULT_FREE_SHIPPING_THRESHOLD } from "@/lib/shipping-constants";

export interface CartItem {
  id: string;
  variantId: string;
  quantity: number;
  productName: string;
  productSlug: string;
  size: string;
  color: string;
  sku: string;
  price: number;
  totalPrice: number;
  stock: number;
  imageUrl: string;
}

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeShippingThreshold: number;
  freeShippingShortfall: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (variantId: string, quantity?: number) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  appliedCoupon: string | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message?: string }>;
  removeCoupon: () => void;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [total, setTotal] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(DEFAULT_FREE_SHIPPING_THRESHOLD);
  const [freeShippingShortfall, setFreeShippingShortfall] = useState(DEFAULT_FREE_SHIPPING_THRESHOLD);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);

  const { success, error } = useToast();

  const getGuestId = () => {
    if (typeof window === "undefined") return undefined;
    let gid = localStorage.getItem("sidzil_guest_id");
    if (!gid) {
      gid = "guest_" + Math.random().toString(36).substring(2, 11);
      localStorage.setItem("sidzil_guest_id", gid);
    }
    return gid;
  };

  const updateStateFromData = (data: {
    items?: CartItem[];
    subtotal?: number;
    discount?: number;
    shipping?: number;
    total?: number;
    itemCount?: number;
    freeShippingThreshold?: number;
    freeShippingShortfall?: number;
  }) => {
    setItems(data.items || []);
    setSubtotal(data.subtotal || 0);
    setDiscount(data.discount || 0);
    setShipping(data.shipping || 0);
    setTotal(data.total || 0);
    setItemCount(data.itemCount || 0);
    setFreeShippingThreshold(data.freeShippingThreshold ?? DEFAULT_FREE_SHIPPING_THRESHOLD);
    setFreeShippingShortfall(data.freeShippingShortfall ?? DEFAULT_FREE_SHIPPING_THRESHOLD);
  };

  const refreshCart = useCallback(async () => {
    try {
      const guestId = getGuestId();
      const res = await fetch(`/api/cart?guestId=${guestId || ""}`);
      if (res.ok) {
        const json = await res.json();
        updateStateFromData(json.data);
      }
    } catch {
      // quiet fallback
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  const addToCart = async (variantId: string, quantity = 1): Promise<boolean> => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId, quantity, guestId }),
      });

      const json = await res.json();
      if (!res.ok) {
        error(json.message || "Could not add to cart");
        return false;
      }

      updateStateFromData(json.data);
      success("Added to cart ✓");
      openCart();
      return true;
    } catch {
      error("Network error adding to cart");
      return false;
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity, guestId }),
      });

      const json = await res.json();
      if (!res.ok) {
        error(json.message || "Failed to update quantity");
        return;
      }

      updateStateFromData(json.data);
    } catch {
      error("Network error updating quantity");
    }
  };

  const removeFromCart = async (itemId: string) => {
    try {
      const guestId = getGuestId();
      const res = await fetch(`/api/cart?itemId=${itemId}&guestId=${guestId || ""}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (res.ok) {
        updateStateFromData(json.data);
        success("Item removed from cart");
      }
    } catch {
      error("Could not remove item");
    }
  };

  const applyCoupon = async (code: string) => {
    try {
      const guestId = getGuestId();
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          guestId,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        return { success: false, message: json.message || "Invalid coupon" };
      }

      const serverSubtotal = typeof json.data.subtotal === "number" ? json.data.subtotal : subtotal;
      const disc = json.data.discountAmount;
      setSubtotal(serverSubtotal);
      setDiscount(disc);
      setTotal(Math.max(0, serverSubtotal - disc + shipping));
      setAppliedCoupon(code.trim().toUpperCase());
      success(`Coupon ${code.trim().toUpperCase()} applied! Saved ₹${disc}`);
      return { success: true };
    } catch {
      return { success: false, message: "Failed to validate coupon" };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setDiscount(0);
    setTotal(subtotal + shipping);
    success("Coupon removed");
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        discount,
        shipping,
        total,
        freeShippingThreshold,
        freeShippingShortfall,
        isCartOpen,
        openCart,
        closeCart,
        addToCart,
        updateQuantity,
        removeFromCart,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
