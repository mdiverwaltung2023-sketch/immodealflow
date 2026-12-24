/**
 * Verified business information — source: www.infinityoikos.com
 * (Startseite, /verkaufen, /mieten, /impressum, /datenschutz; abgerufen 09.12.2026).
 * Change values here, not in components.
 */

/** Base URL of the existing application (Clerk sign-in / sign-up, Stripe, Dashboard). */
export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "https://app.infinityoikos.com").replace(/\/$/, "");
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.infinityoikos.com").replace(/\/$/, "");

/** Oikos-API: Verkaufsberater (KI-Bericht) und Anfragen. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "https://api.infinityoikos.com").replace(/\/$/, "");

export const appLinks = {
  signUp: `${APP_URL}/sign-up`,
  signIn: `${APP_URL}/sign-in`,
};

export const company = {
  brand: "Infinity Oikos",
  tagline: "KI-gestützte Investmentplattform für Immobilien",
  legalName: "MD Baukonzept UG (haftungsbeschränkt)",
  street: "St.-Anton-Str. 116",
  zip: "47798",
  city: "Krefeld",
  country: "Deutschland",
  managingDirector: "Marco Dahm",
  register: "Amtsgericht Krefeld, HRB 18591",
  /** Einzige zustellbare Adresse: infinityoikos.com (ohne Bindestrich) hat keinen Mailserver. */
  emailContact: "info@infinity-oikos.com",
  emailLegal: "info@infinity-oikos.com",
};

export const pricing = {
  monthly: { price: "19 €", period: "pro Monat", note: "kündbar zum Periodenende" },
  yearly: { price: "190 €", period: "pro Jahr", note: "2 Monate gratis" },
};

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "Investor Club", href: "/pricing" },
  { label: "Verkaufen", href: "/verkaufen" },
  { label: "Mieten", href: "/mieten" },
  { label: "So funktioniert’s", href: "/#ablauf" },
  { label: "Kontakt", href: "/kontakt" },
];

export const legalNav: NavItem[] = [
  { label: "Impressum", href: "/impressum" },
  { label: "Datenschutzerklärung", href: "/datenschutz" },
];

/** Verified figures as published on the current homepage. */
/**
 * Homepage "01 — Die Plattform" statistics (bento grid).
 * Quelle 800+: Katalog ZvgListing der App, 808 Termine am 06.12.2026.
 * Die früheren Zahlen (1.200+ Objekte, Ø 4,2 %) hatten keinen Beleg.
 * Keine Kennzahl ohne Quelle ergänzen.
 */
export const platformFacts = {
  market: { kicker: "01 / Marktanalyse", value: 800, prefix: "", suffix: "+", decimals: 0, label: "Zwangsversteigerungstermine in NRW aus dem amtlichen Portal, täglich abgeglichen (Stand Dezember 2026)" },
  ai: { kicker: "02 / Tempo", value: 30, prefix: "", suffix: " Sek.", decimals: 0, label: "bis zur ersten Marktorientierung, kostenlos und ohne Anmeldung" },
  fairness: { kicker: "03 / Fairness", text: "AGG", label: "konform — Anti-Diskriminierung by design" },
} as const;
