import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sidzil: {
          espresso: "#251711",    // Deep Architectural Espresso
          primary: "#6B4633",     // Primary Warm Bronze
          dark: "#4B2F23",        // Dark Brown
          chocolate: "#35221A",   // Deep Chocolate
          softBeige: "#E7D6C1",   // Champagne Sand
          lightBeige: "#F1E5D5",  // Light Beige
          cream: "#F7F0E6",       // Cream
          offWhite: "#FAF9F6",    // Soft Ivory
          text: "#251711",        // Deep Espresso Text
          taupe: "#B89F87",       // Taupe
          muted: "#8C7B70",
          accent: "#9E6D52",
        },
      },
      fontFamily: {
        display: ["var(--font-cormorant-garamond)", "Georgia", "serif"],
        heading: ["var(--font-cormorant-garamond)", "Georgia", "serif"],
        sans: ["var(--font-plus-jakarta-sans)", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        serif: ["var(--font-cormorant-garamond)", "Georgia", "serif"],
        luxury: ["var(--font-cormorant-garamond)", "var(--font-playfair-display)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "'Fira Code'", "ui-monospace", "monospace"],
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        marquee: "marquee 25s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
