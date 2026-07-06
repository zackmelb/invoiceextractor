import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#2563eb",
          600: "#1d4ed8",
          700: "#1e40af",
          800: "#1e3a8a",
          900: "#172554",
        },
        good: { 100: "#dcfce7", 500: "#16a34a", 700: "#15803d" },
        warn: { 100: "#fef3c7", 500: "#d97706", 700: "#b45309" },
        bad: { 100: "#fee2e2", 500: "#dc2626", 700: "#b91c1c" },
      },
      fontSize: {
        base: ["1.125rem", "1.75rem"],
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
