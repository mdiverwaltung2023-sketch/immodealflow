import type { Config } from "tailwindcss";

/**
 * Oikos-Design (Rahki, Dezember 2026): warme Neutraltöne, Terrakotta als Markenfarbe, Haarlinien, rechteckig, ohne Schatten.
 * Quelle der Werte: marketing/app/globals.css. Die vorhandenen Klassen der App bleiben,
 * nur ihre Bedeutung ändert sich hier an einer Stelle:
 *   zinc/slate/gray → warme Neutralreihe (canvas, stone, line, ink)
 *   indigo          → Terrakotta (Marke)
 *   violet/teal/…   → Tinte, damit nur eine Farbe führt
 *   emerald/amber/rose → Signalfarben nur für Bedeutung. Rot ist Karmin, damit Fehler nicht wie die Marke aussehen
 */
const NEUTRAL = {
  50: "#fbf7f2", 100: "#f4ece3", 200: "#e6dbcf", 300: "#d0c1b2", 400: "#8c7d73", 500: "#6a5d55",
  600: "#574b44", 700: "#41362f", 800: "#3a2a23", 900: "#241a16", 950: "#160f0c"
};
const INK = {
  50: "#f4ece3", 100: "#ece1d5", 200: "#e6dbcf", 300: "#d0c1b2", 400: "#8c7d73", 500: "#41362f",
  600: "#241a16", 700: "#3a2a23", 800: "#241a16", 900: "#241a16", 950: "#160f0c"
};
// Terrakotta: die Oikos-Farbe (24.12.2026). Knöpfe, Links, aktive Zustände.
const MARKE = {
  50: "#fbf1ec", 100: "#f6e3da", 200: "#ecc9ba", 300: "#dca48d", 400: "#cb7757", 500: "#bb5534",
  600: "#b0452a", 700: "#8f3520", 800: "#732b1a", 900: "#5a2215", 950: "#37130b"
};
const GRUEN = {
  50: "#f1f5f0", 100: "#e2ebe1", 200: "#c8d8c8", 300: "#a4bfa6", 400: "#7a9f7f", 500: "#4f7f58",
  600: "#3a6a45", 700: "#2e5638", 800: "#25452d", 900: "#1c3522", 950: "#122417"
};
const OCKER = {
  50: "#faf6ec", 100: "#f3ead3", 200: "#e6d6ad", 300: "#d4ba7a", 400: "#bf9c4c", 500: "#a5802f",
  600: "#8a6822", 700: "#6f531b", 800: "#574116", 900: "#3f2f10", 950: "#2a1f0a"
};
const KARMIN = {
  50: "#fdf1f3", 100: "#fbe0e5", 200: "#f4c0ca", 300: "#e795a5", 400: "#d65f78", 500: "#c43553",
  600: "#b0183a", 700: "#8f1230", 800: "#711128", 900: "#540d1e", 950: "#350812"
};

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#fbf7f2", stone: { ...NEUTRAL, DEFAULT: "#f4ece3" }, paper: "#ffffff",
        ink: { DEFAULT: "#241a16", soft: "#6a5d55", mute: "#8c7d73" },
        line: { DEFAULT: "#e6dbcf", strong: "#d0c1b2" },
        brand: { ...MARKE, DEFAULT: "#b0452a", dark: "#8f3520", tint: "#f6e3da", hell: "#e88d6c" },
        night: { DEFAULT: "#241a16", soft: "#c2aea2" },
        zinc: NEUTRAL, slate: NEUTRAL, gray: NEUTRAL, neutral: NEUTRAL,
        indigo: MARKE, violet: INK, purple: INK, fuchsia: INK, blue: INK, sky: INK, cyan: INK, teal: INK, pink: INK,
        emerald: GRUEN, green: GRUEN, lime: GRUEN,
        amber: OCKER, yellow: OCKER, orange: OCKER,
        rose: KARMIN, red: KARMIN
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
