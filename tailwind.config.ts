import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#eef3fb",
          100: "#d7e3f5",
          200: "#b0c6ea",
          300: "#7fa3da",
          400: "#4f7cc3",
          500: "#2f5da8",
          600: "#234a8a",
          700: "#1b3a6f",
          800: "#162f5a",
          900: "#0f2347",
          950: "#0a1730",
        },
        sky: {
          50: "#eff9ff",
          100: "#dbf1ff",
          200: "#bce6ff",
          300: "#8ed6ff",
          400: "#59bfff",
          500: "#33a5fb",
          600: "#1b87f0",
          700: "#166fdc",
          800: "#1859b2",
          900: "#1a4d8c",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        bangla: ["var(--font-bangla)", "var(--font-sans)", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,35,71,.06), 0 8px 24px -12px rgba(15,35,71,.18)",
      },
    },
  },
  plugins: [],
};

export default config;
