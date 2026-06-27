/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        background: "#F5F9FF",
        sidebar: "#1E3A8A",
        cardbg: "rgba(255,255,255,0.65)",
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        textPrimary: "#0F172A",
        textSecondary: "#475569",
        textMuted: "#64748B",
      },
    },
  },
  plugins: [],
};
