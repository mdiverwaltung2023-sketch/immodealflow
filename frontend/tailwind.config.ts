import type { Config } from "tailwindcss";

/**
 * Oikos-Design (Rahki, Dezember 2026): monochrom, Haarlinien, rechteckig, ohne Schatten.
 * Quelle der Werte: marketing/app/globals.css. Die vorhandenen Klassen der App bleiben,
 * nur ihre Bedeutung ändert sich hier an einer Stelle:
 *   zinc/slate/gray      → warme Neutralreihe (canvas, stone, line, ink)
 *   indigo/violet/teal/… → Tinte. Bunte Akzente gibt es nicht mehr.
 *   emerald/amber/rose   → gedämpfte Signalfarben, nur für Bedeutung (gut, Achtung, schlecht)
 */
const NEUTRAL = {
  50: "#f7f7f5", 100: "#efefed", 200: "#dededa", 300: "#c9c9c4", 400: "#858580", 500: "#686864",
  600: "#565652", 700: "#3f3f3c", 800: "#2b2b2b", 900: "#171717", 950: "#0f0f0f"
};
const INK = {
  50: "#efefed", 100: "#e7e7e3", 200: "#dededa", 300: "#c9c9c4", 400: "#858580", 500: "#3f3f3c",
  600: "#171717", 700: "#2b2b2b", 800: "#171717", 900: "#171717", 950: "#0f0f0f"
};
const GRUEN = {
  50: "#f1f5f0", 100: "#e2ebe1", 200: "#c8d8c8", 300: "#a4bfa6", 400: "#7a9f7f", 500: "#4f7f58",
  600: "#3a6a45", 700: "#2e5638", 800: "#25452d", 900: "#1c3522", 950: "#122417"
};
const OCKER = {
  50: "#faf6ec", 100: "#f3ead3", 200: "#e6d6ad", 300: "#d4ba7a", 400: "#bf9c4c", 500: "#a5802f",
  600: "#8a6822", 700: "#6f531b", 800: "#574116", 900: "#3f2f10", 950: "#2a1f0a"
};
const ZIEGEL = {
  50: "#fbf2ef", 100: "#f5e2dc", 200: "#eac6bb", 300: "#d99c8b", 400: "#c46b54", 500: "#b2452b",
  600: "#a1260d", 700: "#861f0a", 800: "#6b1a0a", 900: "#4f1407", 950: "#330c04"
};

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f7f7f5", stone: { ...NEUTRAL, DEFAULT: "#efefed" }, paper: "#ffffff",
        ink: { DEFAULT: "#171717", soft: "#686864", mute: "#858580" },
        line: { DEFAULT: "#dededa", strong: "#c9c9c4" },
        night: { DEFAULT: "#171717", soft: "#a3a39e" },
        zinc: NEUTRAL, slate: NEUTRAL, gray: NEUTRAL, neutral: NEUTRAL,
        indigo: INK, violet: INK, purple: INK, fuchsia: INK, blue: INK, sky: INK, cyan: INK, teal: INK, pink: INK,
        emerald: GRUEN, green: GRUEN, lime: GRUEN,
        amber: OCKER, yellow: OCKER, orange: OCKER,
        rose: ZIEGEL, red: ZIEGEL
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-manrope)", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      fontSize: {
        lg: ["1.125rem", { lineHeight: "1.4", letterSpacing: "-0.015em" }],
        xl: ["1.3125rem", { lineHeight: "1.3", letterSpacing: "-0.02em" }],
        "2xl": ["1.75rem", { lineHeight: "1.15", letterSpacing: "-0.03em" }],
        "3xl": ["2.125rem", { lineHeight: "1.1", letterSpacing: "-0.035em" }],
        "4xl": ["2.75rem", { lineHeight: "1.05", letterSpacing: "-0.04em" }],
        "5xl": ["3.5rem", { lineHeight: "1", letterSpacing: "-0.045em" }]
      },
      fontWeight: { bold: "600", extrabold: "700" },
      borderRadius: {
        sm: "2px", DEFAULT: "2px", md: "2px", lg: "2px", xl: "3px", "2xl": "4px", "3xl": "4px"
      },
      boxShadow: {
        sm: "none", DEFAULT: "none", md: "none", inner: "none",
        lg: "0 12px 32px -16px rgba(23,23,23,0.18)",
        xl: "0 24px 56px -24px rgba(23,23,23,0.28)",
        "2xl": "0 32px 80px -24px rgba(23,23,23,0.36)"
      },
      transitionTimingFunction: { premium: "cubic-bezier(0.22, 1, 0.36, 1)" }
    }
  },
  plugins: []
} satisfies Config;
