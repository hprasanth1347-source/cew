import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { BrandProvider } from "@/context/BrandContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

import CustomCursor from "@/components/CustomCursor";
import WhatsAppButton from "@/components/WhatsAppButton";


export const metadata: Metadata = {
  title: "SIDZIL — Wear Your Story | Premium Streetwear & Modern Fashion",
  description:
    "Explore SIDZIL's luxury streetwear collection. Crafted with 400 GSM French terry hoodies, 240 GSM oversized tees, tactical cargo pants, and signature varsity jackets.",
  keywords: [
    "SIDZIL",
    "streetwear India",
    "oversized tee",
    "heavyweight hoodie",
    "cargo pants",
    "varsity jacket",
    "wear your story",
  ],
  authors: [{ name: "SIDZIL" }],
  openGraph: {
    title: "SIDZIL — Wear Your Story",
    description: "Premium Minimalist Streetwear. Minimal designs, Maximum impact.",
    url: "https://sidzil.com",
    siteName: "SIDZIL",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SIDZIL — Wear Your Story",
    description: "Premium Minimalist Streetwear. Minimal designs, Maximum impact.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700;800;900&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,600&family=Italiana&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col justify-between selection:bg-[#6B4633] selection:text-[#FFF9F1]">
        <ToastProvider>
          <BrandProvider>
            <AuthProvider>
              <CartProvider>
                <WishlistProvider>
                  <CustomCursor />
                  <Header />
                  <main className="flex-1">{children}</main>
                  <Footer />
                  <CartDrawer />
                  <WhatsAppButton />
                </WishlistProvider>
              </CartProvider>
            </AuthProvider>
          </BrandProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
