/** Investor Club (/pricing) hero copy. Price data comes from `pricing` in content/site.ts. */
export const investorClubHero = {
  eyebrow: "Investor Club",
  title: ["Bessere Deals.", "Früher gesehen."],
  text: "Exklusiver Zugang. Intelligente Analysen. Fundierte Entscheidungen.",
  cancellation: "Monatlich kündbar.",
  primary: "Jetzt Mitglied werden",
  secondary: "Leistungen vergleichen",
  benefits: [
    { value: "Off-Market", label: "Diskrete Inserate sehen" },
    { value: "KI-Bietlimit", label: "Datenbasiert entscheiden" },
    { value: "Verifiziert", label: "Ihr Investorenprofil" },
  ],
};

/**
 * Former visible /pricing hero copy (shared PageHero), replaced by the compact
 * Investor Club hero. Kept for future use.
 */
export const investorClubHeroArchive = {
  lead: "Off-Market-Vorsprung, KI-Bietlimit und ein verifiziertes Profil, das Verkäufer überzeugt. Für 19 € im Monat — monatlich kündbar.",
  badges: ["Monatlich kündbar", "Verkäufer & Vermieter inserieren kostenlos", "AGG-konform"],
  image: "windowGrid",
};

/**
 * Investor Club (/pricing) closing banner copy (InvestorClubClosingCta).
 * Same wording as the approved homepage closing banner; links are unchanged
 * (appLinks.signUp and /kontakt).
 */
export const investorClubClosing = {
  label: "Ihre nächste Perspektive",
  title: ["Bereit, bessere", "Deals zu sehen?"],
  text: "Kostenlos starten. Neue Möglichkeiten entdecken.",
  note: "Den Investor Club können Sie jederzeit dazubuchen.",
  primary: "Kostenlos registrieren",
  secondary: "Kontakt aufnehmen",
};

/**
 * Former /pricing closing copy (shared <FinalCta> default text), replaced by the
 * shorter banner copy above. Kept for future use.
 */
export const investorClubClosingArchive =
  "Kostenlos starten, Profil anlegen, Markt erkunden — den Investor Club können Sie jederzeit dazubuchen.";
