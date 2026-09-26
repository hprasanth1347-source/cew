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
          primary: "#6B4633",     // Primary Brown
          dark: "#4B2F23",        // Dark Brown
          chocolate: "#35221A",   // Deep Chocolate
          softBeige: "#E7D6C1",   // Soft Beige
          lightBeige: "#F1E5D5",  // Light Beige
          cream: "#F7F0E6",       // Cream
          offWhite: "#FFF9F1",    // Off White
          text: "#2B1B14",        // Dark Text
          taupe: "#B89F87",       // Taupe
          muted: "#8C7B70",
          accent: "#9E6D52",
        },
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "'Playfair Display'", "'Cinzel'", "Georgia", "serif"],
        serif: ["'Cormorant Garamond'", "'Playfair Display'", "'Cinzel'", "Georgia", "serif"],
        luxury: ["'Cinzel'", "'Cormorant Garamond'", "'Italiana'", "'Playfair Display'", "Georgia", "serif"],
        sans: ["'Plus Jakarta Sans'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
        heading: ["'Cormorant Garamond'", "'Playfair Display'", "'Cinzel'", "Georgia", "serif"],
        mono: ["'JetBrains Mono'", "'Fira Code'", "ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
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
