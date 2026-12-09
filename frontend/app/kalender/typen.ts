// Kalender – gemeinsame Typen, Farben und Datums-Helfer.

export type Art = "VERSTEIGERUNG" | "NOTAR" | "BESICHTIGUNG" | "BANK" | "HANDWERKER" | "SONSTIGES";

export type Eintrag = {
  key: string;
  art: Art;
  titel: string;
  datum: string;
  bisDatum: string;
  uhrzeit: string | null;
  bisUhrzeit: string | null;
  startIso: string;
  endeIso: string | null;
  ganztaegig: boolean;
  ort: string | null;
  notiz: string | null;
  quelle: "TERMIN" | "DEAL" | "VERKAUF";
  link: string | null;
  bearbeitbar: boolean;
  terminId: string | null;
  propertyId: string | null;
  details: { aktenzeichen?: string | null; verkehrswert?: number | null; bietlimit?: number | null; objekt?: string | null } | null;
};

export type GoogleStatus = {
  eingerichtet: boolean;
  verbunden: boolean;
  email: string | null;
  letzterSync: string | null;
  letzterFehler: string | null;
  anzahl: number;
};

export type KalenderAntwort = { eintraege: Eintrag[]; google: GoogleStatus };

export type ArtMeta = { id: Art; name: string; kurz: string; farbe: string; hell: string; text: string; ring: string };

// Farben bewusst gut unterscheidbar; jede Art traegt zusaetzlich ein eigenes Symbol.
export const ARTEN: ArtMeta[] = [
  { id: "VERSTEIGERUNG", name: "Versteigerung", kurz: "Versteigerung", farbe: "#e11d48", hell: "#fff1f2", text: "#9f1239", ring: "#fecdd3" },
  { id: "NOTAR", name: "Notartermin", kurz: "Notar", farbe: "#059669", hell: "#ecfdf5", text: "#065f46", ring: "#a7f3d0" },
  { id: "BESICHTIGUNG", name: "Besichtigung", kurz: "Besichtigung", farbe: "#0284c7", hell: "#f0f9ff", text: "#075985", ring: "#bae6fd" },
  { id: "BANK", name: "Bank & Finanzierung", kurz: "Bank", farbe: "#d97706", hell: "#fffbeb", text: "#92400e", ring: "#fde68a" },
  { id: "HANDWERKER", name: "Handwerker", kurz: "Handwerker", farbe: "#7c3aed", hell: "#f5f3ff", text: "#5b21b6", ring: "#ddd6fe" },
  { id: "SONSTIGES", name: "Sonstiges", kurz: "Termin", farbe: "#4f46e5", hell: "#eef2ff", text: "#3730a3", ring: "#c7d2fe" }
];
export const META = Object.fromEntries(ARTEN.map((a) => [a.id, a])) as Record<Art, ArtMeta>;

export const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export function iso(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function ausIso(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
export function heuteIso() { return iso(new Date()); }
export function plusTage(s: string, n: number) {
  const d = ausIso(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}
export function tageZwischen(von: string, bis: string) {
  return Math.round((ausIso(bis).getTime() - ausIso(von).getTime()) / 86_400_000);
}

/** 42 Tage (6 Wochen, Montag-Start) fuer das Monatsraster. */
export function monatsRaster(jahr: number, monat: number) {
  const erster = new Date(jahr, monat, 1, 12);
  const versatz = (erster.getDay() + 6) % 7;
  const start = new Date(jahr, monat, 1 - versatz, 12);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { datum: iso(d), tag: d.getDate(), imMonat: d.getMonth() === monat, wochenende: d.getDay() === 0 || d.getDay() === 6 };
  });
}

export function nachTag(eintraege: Eintrag[]) {
  const m = new Map<string, Eintrag[]>();
  for (const e of eintraege) {
    const n = Math.min(Math.max(tageZwischen(e.datum, e.bisDatum), 0), 60);
    for (let i = 0; i <= n; i++) {
      const t = plusTage(e.datum, i);
      if (!m.has(t)) m.set(t, []);
      m.get(t)!.push(e);
    }
  }
  for (const l of m.values()) l.sort((a, b) => (a.uhrzeit ?? "").localeCompare(b.uhrzeit ?? ""));
  return m;
}

export function datumLang(s: string) {
  return ausIso(s).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
export function datumKurz(s: string) {
  return ausIso(s).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
}
export function zeitText(e: Eintrag) {
  if (e.ganztaegig) return e.bisDatum !== e.datum ? `bis ${datumKurz(e.bisDatum)}` : "ganztägig";
  return e.bisUhrzeit ? `${e.uhrzeit} – ${e.bisUhrzeit} Uhr` : `${e.uhrzeit} Uhr`;
}
export function inTagen(s: string) {
  const n = tageZwischen(heuteIso(), s);
  if (n === 0) return "heute";
  if (n === 1) return "morgen";
  if (n === -1) return "gestern";
  return n > 0 ? `in ${n} Tagen` : `vor ${-n} Tagen`;
}
export function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
export function vorZeit(isoStr: string) {
  const min = Math.round((Date.now() - Date.parse(isoStr)) / 60_000);
  if (min < 1) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const h = Math.round(min / 60);
  if (h < 24) return `vor ${h} Std.`;
  return `vor ${Math.round(h / 24)} Tagen`;
}
