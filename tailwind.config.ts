import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-be-vietnam-pro)", "system-ui", "sans-serif"],
      },
      colors: {
        ocean: {
          DEFAULT: "#0058E1",
          hover: "#0049BD",
          dark: "#003B99",
          soft: "#DBEAFE",
          tint: "#EFF6FF",
          light: "#3B82F6",
        },
        surface: {
          card: "#FFFFFF",
          canvas: "#F8FAFC",
          border: "#E2E8F0",
          borderStrong: "#CBD5E1",
        },
        ink: {
          primary: "#0F172A",
          secondary: "#475569",
          muted: "#64748B",
        },
        status: {
          success: "#16A34A",
          successSoft: "#DCFCE7",
          danger: "#DC2626",
          dangerSoft: "#FEE2E2",
          warning: "#D97706",
          warningSoft: "#FEF3C7",
        },
      },
    },
  },
  plugins: [],
};

export default config;
