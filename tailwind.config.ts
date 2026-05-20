import type { Config } from "tailwindcss";

// DESIGN §4 palette — uses Tailwind defaults (teal, slate, emerald, amber, rose).
// No custom colors needed; the brief explicitly chose Tailwind's built-in scales
// so they stay in lockstep with framework updates.
const config: Config = {
  content: ["./src/**/*.{ts,tsx,html}", "./public/**/*.html"],
  darkMode: "media", // DESIGN §4: OS preference, no manual toggle in v1.
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
