/**
 * Homepage copy. Facts and features are taken from the current website;
 * wording adapted to formal German (Sie).
 */
import type { ImageKey } from "./images";
import type { HeroSlide } from "@/components/home/HeroCarousel";
import type { FaqItem } from "@/components/ui/Accordion";
import { appLinks } from "./site";

export const heroSlides: HeroSlide[] = [
  { image: "villa", category: "Wohnen", caption: "Architektur, die bleibt — und Entscheidungen, die tragen." },
  { image: "brickApartments", category: "Mehrfamilienhäuser", caption: "Off-Market-Objekte finden, die nicht jeder sieht." },
  { image: "brickHouse", category: "Selbst verkaufen", caption: "Ehrlich beraten: selbst, hybrid oder mit Makler." },
  { image: "interior", category: "Mieten", caption: "Eine faire Wohnungssuche — ohne sensible Merkmale." },
];

export type Audience = {
  key: string;
  label: string;
  title: string;
  text: string;
  bullets: string[];
  cta: { label: string; href: string; external?: boolean };
  image: ImageKey;
};

/**
 * "03 — Für wen" panels.
 * VERIFY BEFORE PUBLICATION (marketing/compliance claims carried over from the
 * current website): "Unbegrenzt Inserate, kein Abo", "Bonität & Trackrecord",
 * "AGG-konforme Bewerbung", "Keine sensiblen Merkmale erforderlich".
 */
export const audiences: Audience[] = [
  {
    key: "investoren",
    label: "Investoren",
    title: "Bessere Deals, früher.",
    text: "Off-Market-Vorsprung und KI-Bietlimit pro Objekt.",
    bullets: [
      "Zugang zu Off-Market-Inseraten",
      "KI-gestützte Bietlimits — datenbasiert, nachvollziehbar",
      "Investor-Club-Badge: Verkäufer erkennen Sie als Mitglied",
    ],
    cta: { label: "Investor Club entdecken", href: "/pricing" },
    image: "balconies",
  },
  {
    key: "verkaeufer",
    label: "Verkäufer & Vermieter",
    title: "Inserieren ist kostenlos.",
    text: "Sie erreichen Investoren mit aussagekräftigem Profil.",
    bullets: [
      "Unbegrenzt Inserate, kein Abo, keine Listing-Limits",
      "Anfragen mit Bonität & Trackrecord auf einen Blick",
      "Anonymisierung: Adresse erst nach Ihrer Freigabe",
    ],
    cta: { label: "Verkaufen entdecken", href: "/verkaufen" },
    image: "audienceHouse",
  },
  {
    key: "mieter",
    label: "Mieter",
    title: "Faire Wohnungssuche.",
    text: "AGG-konforme Bewerbung — Vermieter sehen Ihre Eckdaten, nicht Ihren Familienstand.",
    bullets: [
      "Mietbörse mit anonymisierten Adressen",
      "1-Klick-Bewerbung mit Ihrem Profil",
      "Keine sensiblen Merkmale erforderlich",
    ],
    cta: { label: "Wohnung finden", href: "/mieten" },
    image: "audienceInterior",
  },
];

/**
 * "04 — Leistungen". `headline` + `summary` are shown in the compact tab showcase;
 * `title`, `text` and `points` hold the original long copy (no longer visible,
 * kept for future use).
 */
export type Service = {
  key: string;
  tab: string;
  headline: string;
  summary: string;
  title: string;
  text: string;
  points: string[];
  image: ImageKey;
  /** CSS object-position for the 16:9-ish showcase crop */
  focus?: string;
  cta: { label: string; href: string };
};

export const services: Service[] = [
  {
    key: "offmarket",
    tab: "Off-Market-Zugang",
    headline: "Bessere Chancen. Früher entdecken.",
    summary: "Zugang zu Off-Market-Immobilien für Mitglieder des Investor Club.",
    title: "Deals in dem Fenster, in dem die besten Preise gemacht werden.",
    text: "Mitglieder des Investor Club sehen Off-Market-Inserate gebündelt an einem Ort.",
    points: ["Frühzeitiger Zugang zu neuen Objekten", "Mehrfamilienhäuser, Eigentumswohnungen, Gewerbe"],
    image: "serviceOffMarket",
    focus: "50% 40%",
    cta: { label: "Investor Club ansehen", href: "/pricing" },
  },
  {
    key: "bietlimit",
    tab: "KI-Bietlimit",
    headline: "Fundierter entscheiden.",
    summary: "Datenbasierte Bietlimits als Orientierung für Ihre Immobilienentscheidungen.",
    title: "Ein Bietlimit pro Objekt — datenbasiert und nachvollziehbar.",
    text: "Die volle KI-Analyse berücksichtigt Mietspiegel, Lage, Energiestatus und Off-Market-Vergleiche.",
    points: ["Transparente Faktoren statt Black Box", "Bietlimit-Kalkulation auch für Zwangsversteigerungen"],
    image: "serviceBidLimit",
    focus: "50% 45%",
    cta: { label: "Tarife im Detail", href: "/pricing" },
  },
  {
    key: "profile",
    tab: "Investorenprofile",
    headline: "Vertrauen durch Transparenz.",
    summary: "Aussagekräftige Profile für mehr Transparenz auf dem Marktplatz.",
    title: "Keine Phantomanfragen mehr.",
    text: "Verkäufer sehen Bonität, Trackrecord und Finanzierungsstatus jedes Investors — vor der ersten Anfrage.",
    points: ["Investor-Profile mit Bonität & Trackrecord", "Beidseitiges Bewertungssystem nach Notartermin"],
    image: "serviceProfiles",
    focus: "50% 30%",
    cta: { label: "Kostenlos registrieren", href: appLinks.signUp },
  },
  {
    key: "inserate",
    tab: "Anonymisierte Inserate",
    headline: "Ihre Privatsphäre zählt.",
    summary: "Sie entscheiden, wann Ihre Immobilienadresse freigegeben wird.",
    title: "Sie entscheiden, wer Ihre Adresse sieht.",
    text: "Verkäufer- und Vermieter-Inserate mit Anonymisierungsstufen. Die Adresse wird erst nach Ihrer Freigabe sichtbar.",
    points: ["Unbegrenzt inserieren — kostenlos", "Anfragen transparent vergleichen"],
    image: "ornateStreet",
    focus: "50% 50%",
    cta: { label: "Mehr zum Verkaufen", href: "/verkaufen" },
  },
  {
    key: "berater",
    tab: "KI-Verkaufsberater",
    headline: "Der passende Verkaufsweg.",
    summary: "Selbst, hybrid oder mit Makler – entdecken Sie Ihre Möglichkeiten.",
    title: "Selbst verkaufen oder Makler beauftragen?",
    text: "Eine neutrale Empfehlung in 30 Sekunden — auf Basis von Objektart, Lage, Zustand, Zeitrahmen und Ihrer Erfahrung.",
    points: ["Selbst · Hybrid · Makler — nachvollziehbar bewertet", "Kostenlos und ohne Anmeldung"],
    image: "serviceAdvisor",
    focus: "55% 55%",
    cta: { label: "Empfehlung starten", href: "/verkaufen#berater" },
  },
];

export type Area = { key: string; category: string; title: string; text: string; image: ImageKey; href: string };

export const areas: Area[] = [
  {
    key: "mfh",
    category: "Asset-Typ",
    title: "Mehrfamilienhäuser",
    text: "Two-Sided Marketplace mit Off-Market-Vorsprung und KI-Bietlimit für Investoren.",
    image: "areaMfh",
    href: "/pricing",
  },
  {
    key: "etw",
    category: "Asset-Typ",
    title: "Eigentumswohnungen",
    text: "Marktorientierung in 30 Sekunden — und eine ehrliche Empfehlung für den Verkauf.",
    image: "areaEtw",
    href: "/verkaufen",
  },
  {
    key: "gewerbe",
    category: "Asset-Typ",
    title: "Gewerbe",
    text: "Gewerbeobjekte inserieren oder analysieren — mit transparenten Gegenübern.",
    image: "areaGewerbe",
    href: "/pricing",
  },
  {
    key: "zvg",
    category: "Werkzeug",
    title: "Zwangsversteigerungen",
    text: "ZVG-Importer mit Bietlimit-Kalkulation. Termine aus dem öffentlichen ZVG-Portal der Justiz.",
    image: "areaZvg",
    href: "/pricing",
  },
  {
    key: "miete",
    category: "Mietbörse",
    title: "Mietwohnungen",
    text: "Anonymisierte Adressen, 1-Klick-Bewerbung und keine Fragen nach sensiblen Merkmalen.",
    image: "areaMiete",
    href: "/mieten",
  },
];

export const steps = [
  { title: "Kostenlos registrieren", text: "In 60 Sekunden — keine Karte nötig, kein Limit." },
  {
    title: "Analyse oder Inserat",
    text: "Investoren erhalten KI-Analyse und Off-Market-Zugang. Verkäufer und Vermieter inserieren unbegrenzt.",
  },
  { title: "Match → Deal", text: "Aussagekräftige Profile, anonymisierte Adressen, transparente Anfragen." },
];

/**
 * "05 — Haltung" — compact manifesto principles (shown on the homepage).
 * Shortened from `promises` below; meaning preserved.
 * VERIFY BEFORE PUBLICATION: business-model, independence and privacy statements.
 */
export const principles = [
  { title: "Kostenlos für Eigentümer und Mieter.", text: "Unser Geschäftsmodell basiert auf der Investorenseite." },
  { title: "Keine Provision bei Eigenverkauf.", text: "Transparentes Geschäftsmodell." },
  { title: "Unabhängige Empfehlungen.", text: "Der Verkaufsweg soll zu Ihnen passen." },
  { title: "Datenschutz.", text: "Ein verantwortungsvoller Umgang mit Ihren Daten." },
];

/** Original long-form "Haltung" principles — no longer shown on the homepage, kept for future use. */
export const promises = [
  "Wir monetarisieren ausschließlich die Investorenseite. Für Verkäufer, Vermieter und Mieter ist Infinity Oikos kostenlos.",
  "Bei Selbstvermarktung verdienen wir am Investor-Club-Abo — keine Provision auf den Kaufpreis.",
  "Wir empfehlen niemals einen Makler, wenn die Heuristik ihn nicht wirklich empfiehlt. Auch nicht „zur Sicherheit“.",
  "Ihre Daten bleiben bei uns — keine Weitergabe an Dritte, kein Spam, keine Massenkampagnen.",
];

/** "05 — Haltung" › former supporting paragraph, kept for future use. */
export const haltungIntroArchive =
  "Wir verdienen nur, wenn der Weg zu Ihnen passt. Deshalb ist unsere Logik transparent — und unser Geschäftsmodell auch.";

export const homeFaq: FaqItem[] = [
  {
    q: "Was bringt mir der Off-Market-Zugang konkret?",
    a: "Verkäufer können ihr Objekt diskret anbieten, ohne die Adresse zu zeigen. Als Mitglied des Investor Club filtern Sie gezielt nach diesen Off-Market-Inseraten und fragen direkt beim Verkäufer an.",
  },
  {
    q: "Wie zuverlässig ist die KI-Analyse?",
    a: "Die Schnell-Schätzung ist eine grobe Marktorientierung mit Stadt-, Asset- und Baujahr-Faktoren. Im Investor Club erhalten Sie die volle KI-Analyse mit Mietspiegel, Lage, Energiestatus und Off-Market-Vergleichen. KI-gestützte Auswertungen ersetzen keine Rechts-, Steuer- oder Finanzierungsberatung.",
  },
  {
    q: "Warum ist es für Verkäufer und Vermieter kostenlos?",
    a: "Wir monetarisieren ausschließlich die Investorenseite. Mehr Inventar macht die Plattform für Käufer wertvoller — alle gewinnen.",
  },
  {
    q: "Gibt es eine Mindestlaufzeit?",
    a: "Nein. Der Investor Club ist monatlich zum Periodenende kündbar — über das Stripe-Kundenportal in zwei Klicks.",
  },
];

/**
 * Homepage "01 — Die Plattform" › former intro copy, removed from the visible
 * introduction in the editorial split-screen redesign. Kept for future use.
 */
export const platformIntroArchive = {
  lead: "Infinity Oikos verbindet Investoren, Verkäufer, Vermieter und Mieter auf einer Plattform — mit transparenten Daten statt Bauchgefühl.",
  secondary:
    "KI-gestützte Analysen helfen bei der Einordnung von Objekten und Bietlimits. Aussagekräftige Profile und anonymisierte Adressen sorgen für Vertrauen auf beiden Seiten. Und wer verkauft, bekommt eine ehrliche Empfehlung — auch wenn sie „ohne Makler“ lautet.",
};

/** Homepage closing banner (HomeClosingCta). Destinations: appLinks.signUp and /kontakt (unchanged). */
export const closingCta = {
  label: "Ihre nächste Perspektive",
  title: ["Bereit, bessere", "Deals zu sehen?"],
  text: "Kostenlos starten. Neue Möglichkeiten entdecken.",
  note: "Den Investor Club können Sie jederzeit dazubuchen.",
  primary: "Kostenlos registrieren",
  secondary: "Kontakt aufnehmen",
};

/**
 * Former homepage closing copy (FinalCta default text), removed from the visible
 * homepage banner in the cinematic redesign. Kept for future use.
 */
export const closingCtaArchive =
  "Kostenlos starten, Profil anlegen, Markt erkunden — den Investor Club können Sie jederzeit dazubuchen.";
