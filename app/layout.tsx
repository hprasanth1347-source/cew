import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/context/ToastContext";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { BrandProvider } from "@/context/BrandContext";
import MotionProvider from "@/components/MotionProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MaintenanceGate from "@/components/MaintenanceGate";

// Optimized self-hosted luxury editorial fonts with zero layout shift
const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant-garamond",
  display: "swap",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500"],
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair-display",
  display: "swap",
  weight: ["600", "700"],
  style: ["normal", "italic"],
});

// Lazy-load non-critical interactive components out of the initial critical rendering path
const CartDrawer = dynamic(() => import("@/components/CartDrawer"), { ssr: false });
const CustomCursor = dynamic(() => import("@/components/CustomCursor"), { ssr: false });
const WhatsAppButton = dynamic(() => import("@/components/WhatsAppButton"), { ssr: false });
const LoadingScreen = dynamic(() => import("@/components/loading/LoadingScreen"), { ssr: false });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#251711",
};

export const metadata: Metadata = {
  title: "CEW — Wear Your Story | Premium Streetwear & Modern Fashion",
  description:
    "Explore CEW's luxury streetwear collection. Crafted with 400 GSM French terry hoodies, 240 GSM oversized tees, tactical cargo pants, and signature varsity jackets.",
  keywords: [
    "CEW",
    "streetwear India",
    "oversized tee",
    "heavyweight hoodie",
    "cargo pants",
    "varsity jacket",
    "wear your story",
  ],
  authors: [{ name: "CEW" }],
  openGraph: {
    title: "CEW — Wear Your Story",
    description: "Premium Minimalist Streetwear. Minimal designs, Maximum impact.",
    url: "https://sidzil.com",
    siteName: "CEW",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CEW — Wear Your Story",
    description: "Premium Minimalist Streetwear. Minimal designs, Maximum impact.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} ${playfairDisplay.variable}`}
    >
      <head>
        {/* Preload critical LCP Hero image for near-instant above-the-fold paint */}
        <link rel="preload" as="image" href="/hero-luxury.jpg" fetchPriority="high" />
      </head>
      <body className="antialiased min-h-screen flex flex-col justify-between selection:bg-[#251711] selection:text-[#FAF9F6]">
        <div className="film-grain-overlay" aria-hidden="true" />
        <MotionProvider>
          <ToastProvider>
            <BrandProvider>
              <AuthProvider>
                <CartProvider>
                  <WishlistProvider>
                    <LoadingScreen />
                    <CustomCursor />
                    <Header />
                    <main className="flex-1">
                      <MaintenanceGate>{children}</MaintenanceGate>
                    </main>
                    <Footer />
                    <CartDrawer />
                    <WhatsAppButton />
                  </WishlistProvider>
                </CartProvider>
              </AuthProvider>
            </BrandProvider>
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
