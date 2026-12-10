// Antworten der Deal-Radar-Endpunkte (Backend: lib/radar.ts)

export type Strategie = "FLIP" | "HOLD" | "BEIDES";
export type Gebiet = "UMKREIS" | "LAENDER" | "BUNDESWEIT";
export type Vorlieben = {
  gebiet: Gebiet;
  laender: string[];
  homePlz: string | null;
  radiusKm: number | null;
  regionen: string[];
  minPreis: number | null;
  maxPreis: number | null;
  arten: string[];
  strategie: Strategie;
  sanierungsbudget: number | null;
  eigenkapital: number | null;
  steuerModus: "PRIVAT" | "GMBH";
  ohneTeilung: boolean;
  filter?: Suchfilter[];
};
// Suchfilter: benannte Suche (wo, was, bis welchem Preis), je Portal an- und abschaltbar. Leeres Feld = keine Grenze.
export type RegelSatz = {
  minWohnflaeche?: number | null;
  maxWohnflaeche?: number | null;
  maxEinsatz?: number | null;
  minGewinn?: number | null;
  maxEinsatzAnteil?: number | null;
  minVerkaufQm?: number | null;
  maxSanierungQm?: number | null;
};
export type Suchfilter = RegelSatz & {
  id: string;
  name: string;
  portale: QuelleId[];
  gebiet: Gebiet;
  laender: string[];
  homePlz: string | null;
  radiusKm: number | null;
  regionen: string[];
  arten: string[];
  minPreis: number | null;
  maxPreis: number | null;
};
// Vorlage "Fix & Flip mit kleinem Kapital": kleine Wohnung, Einsatz hoechstens 75 % des Verkaufspreises
export const REGEL_VORLAGE_FLIP: RegelSatz = {
  minWohnflaeche: 45, maxWohnflaeche: 65, maxEinsatz: 85000, minGewinn: 15000, maxEinsatzAnteil: 75, minVerkaufQm: 1600, maxSanierungQm: 500
};
export function filterText(f: Suchfilter): string {
  const t = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)} T€` : `${n} €`);
  const wo = f.gebiet === "BUNDESWEIT" ? "bundesweit"
    : f.gebiet === "LAENDER" ? (f.laender.length > 2 ? `${f.laender.length} Länder` : f.laender.map((l) => LAND_KURZ[l] ?? l).join(", ") || "Länder")
      : f.homePlz ? `${f.radiusKm ?? 50} km um ${f.homePlz}` : f.regionen.join(", ") || "Umkreis";
  const was = f.arten.length ? f.arten.map((a) => ARTEN.find((x) => x.id === a)?.label ?? a).join(", ") : "alle Wohnobjekte";
  const preis = f.minPreis != null && f.maxPreis != null ? `${t(f.minPreis)}–${t(f.maxPreis)}` : f.maxPreis != null ? `bis ${t(f.maxPreis)}` : f.minPreis != null ? `ab ${t(f.minPreis)}` : null;
  return [was, preis, wo].filter(Boolean).join(" · ");
}
export type KiKandidat = {
  id: string;
  eignung: number;
  strategie: "FLIP" | "HOLD" | "BEIDES" | "KEINE";
  wohnflaeche_qm: number;
  wohnflaeche_geschaetzt: boolean;
  miete_qm: number;
  verkaufspreis_qm_saniert: number;
  sanierung_qm: number;
  zustand: "gut" | "mittel" | "schlecht" | "unbekannt";
  lage: "sehr gut" | "gut" | "mittel" | "einfach";
  risiken: string[];
  begruendung: string;
};
export type DetailAuszug = {
  wohnflaeche: number | null;
  grundstueck: number | null;
  baujahr: number | null;
  teilungsversteigerung: boolean;
  art: string | null;
  gutachten: boolean;
  anhaenge: number;
  beschreibung: string | null;
};
export type Kennzahlen = {
  gebot: number;
  wohnflaeche: number;
  flipGewinn: number;
  flipRenditeJahr: number;
  flipMarge: number;
  holdBrutto: number;
  holdCashflowMonat: number;
  holdIrr: number | null;
  sanierung: number;
  einsatz?: number;
  erloes?: number;
  flipGewinnVorSteuer?: number;
};
export type QuelleId = "ZVG" | "KLEINANZEIGEN" | "IMMOSCOUT24";
export type Kandidat = {
  id: string;
  quelle?: QuelleId;           // fehlt bei Laeufen vor dem 09.12.2026 = ZVG
  url?: string | null;
  eingang?: string | null;
  kontakt?: string | null;     // Kleinanzeigen: neu | gesendet | uebersprungen (aus Eidos)
  zvgId: string | null;
  land: string;
  court: string;
  caseNumber: string | null;
  objectType: string;
  gruppe: string;
  address: string | null;
  plz: string | null;
  city: string | null;
  marketValue: number | null;
  auctionDate: string | null;
  entfernungKm: number | null;
  vorab: number;
  filter?: string;             // Name des Suchfilters, der getroffen hat
  score: number;
  detail: DetailAuszug | null;
  ki: KiKandidat | null;
  kennzahlen: Kennzahlen | null;
};
export type RadarAntwort = {
  status: "leer" | "laeuft" | "fertig" | "fehler";
  beobachtet?: Record<string, string>; // Radar-Objekt-ID -> Deal-ID
  fehler: string | null;
  aktualisiert: string | null;
  ergebnis: {
    stand: string;
    vorlieben: Vorlieben;
    geprueft: { katalog: number; nachFilter: number; gelesen: number; bewertet: number };
    jeQuelle?: Record<QuelleId, { katalog: number; nachFilter: number; regeln?: number }>;
    hinweis: string;
    kiFehler: string | null;
    kandidaten: Kandidat[];
  } | null;
  quellen?: {
    ZVG: { aktiv: number; stand: string | null };
    markt: null | {
      eingerichtet: boolean;
      abrufAm: string | null;
      abrufFehler: string | null;
      anbieter?: string;
      zugang?: "eigen" | "server" | null;
      praefix?: string;
      kontingent?: { limit: number | null; used: number | null; hidden: number };
      suchen?: { name: string; abrufAm: string | null }[];
      quellen: Record<"KLEINANZEIGEN" | "IMMOSCOUT24", {
        aktiv: number; letzterEingang: string | null; letzteSuche: string | null; erkanntLetzteMail: number | null; mailsOhneTreffer: number;
      }>;
    };
  };
  vorlieben: {
    gespeichert: Partial<Vorlieben>;
    vorschlag: Partial<Vorlieben>;
    grundlage: number;
    wirksam: Vorlieben;
    vollstaendig: boolean;
    filterGespeichert?: boolean;
  };
};

export const LAND_KURZ: Record<string, string> = {
  bw: "BW", by: "BY", be: "BE", br: "BB", hb: "HB", hh: "HH", he: "HE", mv: "MV",
  ni: "NI", nw: "NW", rp: "RP", sl: "SL", sn: "SN", st: "ST", sh: "SH", th: "TH"
};
export const LAND_NAME: Record<string, string> = {
  bw: "Baden-Württemberg", by: "Bayern", be: "Berlin", br: "Brandenburg", hb: "Bremen", hh: "Hamburg",
  he: "Hessen", mv: "Mecklenburg-Vorpommern", ni: "Niedersachsen", nw: "Nordrhein-Westfalen",
  rp: "Rheinland-Pfalz", sl: "Saarland", sn: "Sachsen", st: "Sachsen-Anhalt", sh: "Schleswig-Holstein", th: "Thüringen"
};
export const ARTEN: { id: string; label: string }[] = [
  { id: "mfh", label: "Mehrfamilienhäuser" },
  { id: "wohnung", label: "Wohnungen" },
  { id: "haus", label: "Ein-/Zweifamilienhäuser" },
  { id: "gewerbe", label: "Gewerbe" },
  { id: "grundstueck", label: "Grundstücke" }
];
export const STRATEGIE_TEXT: Record<string, string> = {
  FLIP: "Fix & Flip", HOLD: "Buy & Hold", BEIDES: "Flip oder Hold", KEINE: "eher ungeeignet"
};

export function tageBis(iso: string) {
  const d = Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
  return d === 0 ? "heute" : d === 1 ? "morgen" : `in ${d} Tagen`;
}
export function terminText(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}

// ── Quellen: was gehoert wozu ────────────────────────────────────────────────
export const QUELLEN: {
  id: QuelleId; name: string; kurz: string; farbe: string; hell: string; text: string;
  woher: string; funktionen: string[];
}[] = [
  {
    id: "ZVG", name: "Zwangsversteigerungen", kurz: "Versteigerung", farbe: "#4f46e5", hell: "#eef2ff", text: "#3730a3",
    woher: "Amtliche Termine aller Amtsgerichte (zvg-portal.de), täglich automatisch abgerufen – bundesweit.",
    funktionen: ["Verkehrswert und Wertgrenzen 5/10 · 7/10", "Bekanntmachung und Gutachten lesen", "Gebot, Sicherheitsleistung, 4 % Zinsen bis zum Verteilungstermin", "Straßenansicht"]
  },
  {
    id: "KLEINANZEIGEN", name: "Kleinanzeigen privat", kurz: "Kleinanzeigen", farbe: "#16a34a", hell: "#f0fdf4", text: "#166534",
    woher: "Private Anzeigen von Kleinanzeigen, gebündelt über immoMetrica. Oikos holt alle 30 Minuten nur neue Angebote aus Ihren immoMetrica-Suchen „Oikos …“.",
    funktionen: ["Privatverkauf: kein Makler, Preis verhandelbar (gerechnet mit 93 %)", "Wohnfläche, Zimmer, Baujahr direkt aus den Anzeigedaten", "Marktpreis je m² der Umgebung als Vergleich", "Frische zählt: neue Anzeigen weiter oben"]
  },
  {
    id: "IMMOSCOUT24", name: "ImmoScout24 · Immowelt", kurz: "Portale", farbe: "#ea580c", hell: "#fff7ed", text: "#9a3412",
    woher: "Angebote von ImmoScout24, Immowelt und weiteren Portalen (auch gewerbliche Kleinanzeigen), gebündelt über immoMetrica – alle 30 Minuten nur neue Angebote.",
    funktionen: ["Meist über Makler: 3,57 % Käuferprovision eingerechnet", "Kaufpreis gerechnet mit 95 % des Angebots", "Anzeige direkt im Portal öffnen", "Doppelte Inserate über mehrere Portale werden zusammengeführt"]
  }
];
export function quelleVon(k: { quelle?: QuelleId }): QuelleId {
  return k.quelle ?? "ZVG";
}
export function vorTagen(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "heute" : d === 1 ? "gestern" : `vor ${d} Tagen`;
}
