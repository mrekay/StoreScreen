import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          400: "#6b7280",
          600: "#2d323e",
          700: "#21252f",
          800: "#171a22",
          900: "#101218",
          950: "#0a0b0f",
        },
        accent: "#6366f1",
      },
    },
  },
  plugins: [],
} satisfies Config;
