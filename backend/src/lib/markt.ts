// Marktangebote fuer das Deal-Radar (Marco 09.12.2026): Kleinanzeigen privat und ImmoScout24.
//
// Woher: Marco speichert bei Kleinanzeigen bzw. ImmoScout24 Suchen mit E-Mail-Benachrichtigung. Eidos liest diese
// Mails (modules/kleinanzeigen/suche.py) und stellt die Funde unter GET /api/v1/oikos/angebote bereit.
// Oikos holt sie alle 2 Stunden ab (geteiltes Geheimnis EIDOS_API_SECRET = Eidos' OIKOS_API_SECRET).
// Die Portale selbst werden NICHT ausgelesen (Nutzungsbedingungen, Sperrgefahr).
//
// Sichtbar nur fuer das Konto, dem die Suchen gehoeren: Admins und EIDOS_OWNER_ID.

import { prisma } from "./prisma.js";
import { fehlerText } from "./zvg.js";

export const MARKT_QUELLEN = ["KLEINANZEIGEN", "IMMOSCOUT24"] as const;
export type MarktQuelle = (typeof MARKT_QUELLEN)[number];
export const QUELLE_NAME: Record<string, string> = {
  ZVG: "Zwangsversteigerungen",
  KLEINANZEIGEN: "Kleinanzeigen privat",
  IMMOSCOUT24: "ImmoScout24"
};

const EIDOS_STANDARD = "https://automatic-leadsystem-production.up.railway.app";

type EidosFund = {
  quelle: string; id: string; url: string; titel: string; preis: number | null; ort: string | null;
  suche: string | null; eingang: string; score: number; gruende: string[]; kontakt: string;
};
type EidosQuelle = { letzte_mail: string | null; suche: string | null; erkannt_letzte_mail: number; anzahl: number; leer_mails: number };

const abruf: { am: Date | null; fehler: string | null; quellen: Record<string, EidosQuelle>; laeuft: boolean } = {
  am: null, fehler: null, quellen: {}, laeuft: false
};

export async function marktErlaubt(userId: string): Promise<boolean> {
  const owner = (process.env.EIDOS_OWNER_ID || "").trim();
  if (owner && owner === userId) return true;
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } });
  return !!u?.isAdmin;
}

/** Wohnflaeche, PLZ und Stadt aus Titel/Ort lesen ("MFH 6 Parteien, 320 m²", "47798 Krefeld"). */
export function marktDetails(titel: string, ort: string | null) {
  const qm = titel.match(/(\d{2,4}(?:[.,]\d+)?)\s*(?:m²|m2|qm|Quadratmeter)/i);
  // "Baugrundstück 600 m²" ist keine Wohnflaeche
  const nurGrund = /grundst|baugrund|bauland/i.test(titel) && !/wohnfl|wfl/i.test(titel);
  const wohnflaeche = qm && !nurGrund ? Math.round(Number(qm[1]!.replace(/\./g, "").replace(",", "."))) : null;
  const o = (ort ?? "").match(/\b(\d{5})\s+([^,]+)/);
  return {
    wohnflaeche: wohnflaeche && wohnflaeche >= 20 && wohnflaeche <= 5000 ? wohnflaeche : null,
    plz: o?.[1] ?? null,
    stadt: o?.[2]?.trim() ?? (ort?.replace(/^\d{5}\s*/, "").trim() || null)
  };
}

/** Objektart-Gruppen aus dem Anzeigentitel (gleiche Gruppen wie im Versteigerungskatalog). */
export function marktGruppen(titel: string): string[] {
  const t = titel.toLowerCase();
  const g: string[] = [];
  if (/mehrfamilien|\bmfh\b|[2-9]\s*-?\s*familienhaus|(?:drei|vier|fünf|sechs|acht)familien|zinshaus|wohn- und gesch|wohn-\/gesch|anlageobjekt|renditeobjekt|\d+\s*(?:we\b|wohneinheiten|parteien)/.test(t) && !/zweifamilien/.test(t)) g.push("mfh");
  if (/(?<!einlieger)wohnung|\betw\b|apartment|appartement|maisonette|penthouse/.test(t)) g.push("wohnung");
  if (/einfamilien|zweifamilien|doppelhaus|reihenhaus|bungalow|\befh\b|\bdhh\b|\bhaus\b/.test(t) && !g.includes("mfh")) g.push("haus");
  if (/gewerbe|laden|büro|praxis|halle|gastronomie/.test(t)) g.push("gewerbe");
  if (/grundstück|baugrund|bauland/.test(t)) g.push("grundstueck");
  return g.length ? g : ["haus"];
}

export async function syncMarkt(): Promise<{ gelesen: number; neu: number }> {
  if (abruf.laeuft) return { gelesen: 0, neu: 0 };
  const secret = (process.env.EIDOS_API_SECRET || "").trim();
  if (!secret) throw new Error("EIDOS_API_SECRET ist nicht gesetzt – ohne das gemeinsame Geheimnis kein Abruf von Eidos");
  const base = (process.env.EIDOS_API_URL || EIDOS_STANDARD).replace(/\/+$/, "");
  abruf.laeuft = true;
  abruf.am = new Date();
  try {
    const r = await fetch(`${base}/api/v1/oikos/angebote?tage=90&secret=${encodeURIComponent(secret)}`, {
      signal: AbortSignal.timeout(30_000), headers: { Accept: "application/json" }
    });
    if (!r.ok) throw new Error(`Eidos antwortet mit HTTP ${r.status}${r.status === 404 ? " (Eidos-Stand mit /oikos/angebote noch nicht live?)" : ""}`);
    const j = (await r.json()) as { quellen?: Record<string, EidosQuelle>; funde?: EidosFund[] };
    abruf.quellen = j.quellen ?? {};
    let neu = 0;
    const funde = (j.funde ?? []).filter((f) => MARKT_QUELLEN.includes(f.quelle as MarktQuelle) && f.url && f.id);
    for (const f of funde) {
      const d = marktDetails(f.titel ?? "", f.ort);
      const daten = {
        url: f.url.slice(0, 1500), titel: (f.titel || "Anzeige").slice(0, 400), preis: f.preis ?? null, ort: f.ort,
        plz: d.plz, stadt: d.stadt, wohnflaeche: d.wohnflaeche, suche: f.suche, eingang: new Date(f.eingang),
        eidosScore: f.score, eidosGruende: f.gruende as object, kontakt: f.kontakt,
        aktiv: f.kontakt !== "uebersprungen"
      };
      const vorher = await prisma.marktAngebot.findUnique({
        where: { quelle_externeId: { quelle: f.quelle, externeId: f.id } }, select: { id: true }
      });
      await prisma.marktAngebot.upsert({
        where: { quelle_externeId: { quelle: f.quelle, externeId: f.id } },
        create: { quelle: f.quelle, externeId: f.id, ...daten },
        update: daten
      });
      if (!vorher) neu++;
    }
    // Anzeigen sind schnell weg: nach 45 Tagen ohne neue Meldung nicht mehr anbieten
    await prisma.marktAngebot.updateMany({
      where: { aktiv: true, eingang: { lt: new Date(Date.now() - 45 * 86_400_000) } },
      data: { aktiv: false }
    });
    abruf.fehler = null;
    return { gelesen: funde.length, neu };
  } catch (e) {
    abruf.fehler = fehlerText(e);
    throw new Error(abruf.fehler);
  } finally {
    abruf.laeuft = false;
  }
}

export function startMarktScheduler(): void {
  if ((process.env.MARKT_SYNC || "").toLowerCase() === "off") return;
  if (!process.env.EIDOS_API_SECRET) return;
  const lauf = () => syncMarkt()
    .then((r) => { if (r.gelesen) console.log(`[markt] ${r.gelesen} Angebote von Eidos, ${r.neu} neu`); })
    .catch((e) => console.error("[markt] Abruf fehlgeschlagen:", fehlerText(e)));
  setTimeout(lauf, 120_000);
  setInterval(lauf, 2 * 3600 * 1000);
}

/** Stand je Quelle fuer die Reiter im Deal-Radar. */
export async function marktStatus() {
  const je = await prisma.marktAngebot.groupBy({
    by: ["quelle"], where: { aktiv: true }, _count: { _all: true }, _max: { eingang: true }
  });
  const m = new Map(je.map((x) => [x.quelle, x]));
  return {
    eingerichtet: !!process.env.EIDOS_API_SECRET,
    abrufAm: abruf.am?.toISOString() ?? null,
    abrufFehler: abruf.fehler,
    quellen: Object.fromEntries(MARKT_QUELLEN.map((q) => [q, {
      aktiv: m.get(q)?._count._all ?? 0,
      letzterEingang: m.get(q)?._max.eingang?.toISOString() ?? abruf.quellen[q]?.letzte_mail ?? null,
      letzteSuche: abruf.quellen[q]?.suche ?? null,
      erkanntLetzteMail: abruf.quellen[q]?.erkannt_letzte_mail ?? null,
      mailsOhneTreffer: abruf.quellen[q]?.leer_mails ?? 0
    }]))
  };
}
