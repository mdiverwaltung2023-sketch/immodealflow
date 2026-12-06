// Zwangsversteigerungen: taeglicher Abruf der amtlichen Terminliste vom ZVG-Portal der Justiz
// (www.zvg-portal.de, betrieben vom Land NRW im Auftrag von Bund und Laendern).
//
// Marco 06.12.2026: Oikos braucht echte Objekte, ohne dass jemand Verkaeufer anschreiben muss.
// Die Terminliste ist oeffentlich. Wir rufen sie EINMAL am Tag mit EINER Abfrage je Bundesland ab
// (schonend), lesen sie ohne KI aus und halten sie als Katalog vor. Nutzer uebernehmen einzelne
// Termine in ihre eigenen Deals; dort greift die vorhandene Bietlimit-Rechnung.
//
// Ehrlichkeit:
//  - Massgeblich ist immer die Bekanntmachung des Gerichts; wir verlinken sie bei jedem Eintrag.
//  - Die Wertgrenzen (5/10, 7/10) gelten fuer den ersten Termin; ob ein Termin der erste ist,
//    steht nicht in der Liste. Das sagt die Oberflaeche dazu.
//  - Bricht der Abruf ab oder liefert auffaellig wenig, bleibt der Bestand unveraendert.

import { prisma } from "./prisma.js";

export type ZvgRow = {
  zvgId: string;
  court: string;
  caseNumber: string | null;
  objectType: string;
  address: string | null;
  plz: string | null;
  city: string | null;
  marketValue: number | null;
  auctionDate: Date | null;
  sourceUpdated: string | null;
  detailUrl: string;
};

const BASE = "https://www.zvg-portal.de";

// Amtsgerichte im Umkreis von Krefeld, Essen, Wuppertal, Duesseldorf (ueberschreibbar: ZVG_NAH="Krefeld,Essen,…")
const NAH_STANDARD = [
  "Krefeld", "Kempen", "Viersen", "Nettetal", "Moers", "Geldern", "Neuss", "Mönchengladbach",
  "Mönchengladbach-Rheydt", "Düsseldorf", "Ratingen", "Mettmann", "Langenfeld", "Velbert", "Wuppertal",
  "Solingen", "Remscheid", "Essen", "Essen-Borbeck", "Essen-Steele", "Mülheim an der Ruhr", "Oberhausen",
  "Duisburg", "Duisburg-Hamborn", "Duisburg-Ruhrort", "Dinslaken", "Bottrop", "Gelsenkirchen", "Bochum"
];

export function nahGerichte(): string[] {
  const env = (process.env.ZVG_NAH || "").split(",").map((s) => s.trim()).filter(Boolean);
  return env.length > 0 ? env : NAH_STANDARD;
}

const MONATE: Record<string, number> = {
  januar: 0, februar: 1, "märz": 2, maerz: 2, april: 3, mai: 4, juni: 5, juli: 6, august: 7,
  september: 8, oktober: 9, november: 10, dezember: 11
};

function entities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&euro;/g, "€").replace(/&auml;/g, "ä").replace(/&ouml;/g, "ö")
    .replace(/&uuml;/g, "ü").replace(/&Auml;/g, "Ä").replace(/&Ouml;/g, "Ö").replace(/&Uuml;/g, "Ü")
    .replace(/&szlig;/g, "ß").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
}

function text(html: string): string {
  return entities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Ortszeit Berlin -> UTC-Zeitpunkt (beruecksichtigt Sommerzeit). */
export function berlinZeit(y: number, mo: number, d: number, h: number, mi: number): Date {
  const roh = Date.UTC(y, mo, d, h, mi);
  const teile = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin", hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  }).formatToParts(new Date(roh));
  const g = (t: string) => Number(teile.find((p) => p.type === t)?.value ?? "0");
  const alsBerlin = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
  return new Date(roh - (alsBerlin - roh));
}

export function parseTermin(s: string): Date | null {
  const m = s.match(/(\d{1,2})\.\s*([A-Za-zäöüÄÖÜ]+)\s+(\d{4})(?:,\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const mo = MONATE[m[2].toLowerCase()];
  if (mo === undefined) return null;
  return berlinZeit(Number(m[3]), mo, Number(m[1]), m[4] ? Number(m[4]) : 9, m[5] ? Number(m[5]) : 0);
}

export function parseWert(s: string): number | null {
  const m = s.match(/(\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{1,2})?/);
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Liest die Ergebnisliste des Portals (eine HTML-Tabelle, je Termin mehrere Zeilen). */
export function parseZvgList(html: string, land = "nw"): ZvgRow[] {
  const out: ZvgRow[] = [];
  let cur: Partial<ZvgRow> | null = null;
  const fertig = () => {
    if (cur && cur.zvgId && cur.court && cur.objectType) out.push(cur as ZvgRow);
    cur = null;
  };
  const zeilen = html.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
  for (const tr of zeilen) {
    const zellen = (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) ?? []).map(text);
    const kopf = (zellen[0] ?? "").replace(/:$/, "");
    if (kopf === "Aktenzeichen") {
      fertig();
      const id = tr.match(/zvg_id=(\d+)/);
      if (!id) continue;
      const akt = tr.match(/letzte Aktualisierung\s*([0-9:\- ]+)/i);
      cur = {
        zvgId: id[1],
        caseNumber: (zellen[1] ?? "").replace(/\(Detailansicht\)/i, "").trim() || null,
        sourceUpdated: akt ? akt[1].trim() : null,
        detailUrl: `${BASE}/index.php?button=showZvg&zvg_id=${id[1]}&land_abk=${land}`,
        address: null, plz: null, city: null, marketValue: null, auctionDate: null
      };
      continue;
    }
    if (!cur) continue;
    const wert = zellen[1] ?? "";
    if (kopf === "Amtsgericht") {
      cur.court = wert.replace(/\s+in\s+[A-ZÄÖÜ][\wäöüß-]+(?:[- ][A-ZÄÖÜ][\wäöüß-]+)*\s*$/, "").trim() || wert;
    } else if (kopf === "Objekt/Lage") {
      const i = wert.indexOf(": ");
      cur.objectType = (i > 0 ? wert.slice(0, i) : wert).trim().slice(0, 200);
      const adr = i > 0 ? wert.slice(i + 2).trim() : "";
      cur.address = adr ? adr.slice(0, 300) : null;
      const p = adr.match(/\b(\d{5})\s+([^,]+)/);
      cur.plz = p ? p[1] : null;
      cur.city = p ? p[2].trim().slice(0, 120) : null;
    } else if (kopf.startsWith("Verkehrswert")) {
      cur.marketValue = parseWert(wert);
    } else if (kopf === "Termin") {
      cur.auctionDate = parseTermin(wert);
    }
  }
  fertig();
  return out;
}

export async function fetchZvgList(land = "nw"): Promise<ZvgRow[]> {
  const body = new URLSearchParams({ ger_name: "-- Alle Amtsgerichte --", order_by: "2", land_abk: land, ger_id: "0" });
  const res = await fetch(`${BASE}/index.php?button=Suchen&all=1`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "InfinityOikos/1.0 (taeglicher Abruf der Terminliste; https://infinityoikos.com)",
      Accept: "text/html"
    },
    body,
    signal: AbortSignal.timeout(90_000)
  });
  if (!res.ok) throw new Error(`ZVG-Portal antwortet mit HTTP ${res.status}`);
  return parseZvgList(await res.text(), land);
}

export function artGruppe(objectType: string): "mfh" | "wohnung" | "haus" | "sonstige" {
  if (/Mehrfamilienhaus|Wohn-\s*\/\s*Geschäftshaus|Wohn- und Geschäftshaus/i.test(objectType)) return "mfh";
  if (/Eigentumswohnung/i.test(objectType)) return "wohnung";
  if (/Einfamilienhaus|Zweifamilienhaus|Doppelhaushälfte|Reihenhaus/i.test(objectType)) return "haus";
  return "sonstige";
}

let laeuft = false;

/** Abruf + Abgleich. Fehlende Eintraege werden nur dann als "nicht mehr im Portal" markiert,
 *  wenn der Abruf plausibel vollstaendig war. */
export async function syncZvg(land = "nw"): Promise<{ gelesen: number; neu: number; entfernt: number }> {
  if (laeuft) return { gelesen: 0, neu: 0, entfernt: 0 };
  laeuft = true;
  try {
    const start = new Date();
    const rows = await fetchZvgList(land);
    const bisher = await prisma.zvgListing.count({ where: { land, active: true } });
    if (rows.length < 30 || (bisher > 100 && rows.length < bisher * 0.5)) {
      throw new Error(`Abruf unplausibel: ${rows.length} Einträge (bisher ${bisher}) – Bestand bleibt unverändert`);
    }
    const vorher = new Set(
      (await prisma.zvgListing.findMany({ where: { land }, select: { zvgId: true } })).map((r) => r.zvgId)
    );
    let neu = 0;
    for (const r of rows) {
      const daten = {
        land, court: r.court, caseNumber: r.caseNumber, objectType: r.objectType, address: r.address, plz: r.plz,
        city: r.city, marketValue: r.marketValue, auctionDate: r.auctionDate, sourceUpdated: r.sourceUpdated,
        detailUrl: r.detailUrl, active: true, lastSeenAt: new Date()
      };
      await prisma.zvgListing.upsert({ where: { zvgId: r.zvgId }, create: { zvgId: r.zvgId, ...daten }, update: daten });
      if (!vorher.has(r.zvgId)) neu++;
    }
    const weg = await prisma.zvgListing.updateMany({
      where: { land, active: true, lastSeenAt: { lt: start } },
      data: { active: false }
    });
    return { gelesen: rows.length, neu, entfernt: weg.count };
  } finally {
    laeuft = false;
  }
}

/** Einmal am Tag abrufen. Prueft alle 3 Stunden, ob der letzte Abruf aelter als 20 Stunden ist
 *  (uebersteht Neustarts, ohne mehrfach am Tag abzurufen). Abschalten: ZVG_SYNC=off */
export function startZvgScheduler(): void {
  if ((process.env.ZVG_SYNC || "").toLowerCase() === "off") return;
  const lauf = async () => {
    try {
      const letzter = await prisma.zvgListing.aggregate({ _max: { lastSeenAt: true } });
      const t = letzter._max.lastSeenAt?.getTime() ?? 0;
      if (Date.now() - t < 20 * 3600 * 1000) return;
      const r = await syncZvg("nw");
      console.log(`[zvg] Abruf NRW: ${r.gelesen} gelesen, ${r.neu} neu, ${r.entfernt} nicht mehr im Portal`);
    } catch (e) {
      console.error("[zvg] Abruf fehlgeschlagen:", e instanceof Error ? e.message : e);
    }
  };
  setTimeout(lauf, 90_000);
  setInterval(lauf, 3 * 3600 * 1000);
}
