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

import https from "node:https";
import { prisma } from "./prisma.js";
import { Prisma } from "@prisma/client";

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

// Marco 09.12.2026: Katalog fuer ganz Deutschland. Kuerzel = land_abk des Portals (am Portal geprueft).
export const LAENDER: Record<string, { name: string; kurz: string }> = {
  bw: { name: "Baden-Württemberg", kurz: "BW" },
  by: { name: "Bayern", kurz: "BY" },
  be: { name: "Berlin", kurz: "BE" },
  br: { name: "Brandenburg", kurz: "BB" },
  hb: { name: "Bremen", kurz: "HB" },
  hh: { name: "Hamburg", kurz: "HH" },
  he: { name: "Hessen", kurz: "HE" },
  mv: { name: "Mecklenburg-Vorpommern", kurz: "MV" },
  ni: { name: "Niedersachsen", kurz: "NI" },
  nw: { name: "Nordrhein-Westfalen", kurz: "NW" },
  rp: { name: "Rheinland-Pfalz", kurz: "RP" },
  sl: { name: "Saarland", kurz: "SL" },
  sn: { name: "Sachsen", kurz: "SN" },
  st: { name: "Sachsen-Anhalt", kurz: "ST" },
  sh: { name: "Schleswig-Holstein", kurz: "SH" },
  th: { name: "Thüringen", kurz: "TH" }
};
export const LAND_CODES = Object.keys(LAENDER);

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

// Marco 09.12.2026: "CharlottenstraÃŸe" im Katalog. Das Portal mischt UTF-8 und Latin-1 auf einer Seite;
// scheitert das strenge UTF-8-Dekodieren, werden die echten UTF-8-Stellen als Ã¤/ÃŸ/â‚¬ gelesen. Das wird hier repariert.
const MOJIBAKE: [RegExp, string][] = [
  [/Ã¤/g, "ä"], [/Ã¶/g, "ö"], [/Ã¼/g, "ü"], [/ÃŸ/g, "ß"], [/Ã„/g, "Ä"], [/Ã–/g, "Ö"], [/Ãœ/g, "Ü"],
  [/Ã©/g, "é"], [/Ã¨/g, "è"], [/Ã¡/g, "á"], [/Ã /g, "à"], [/Ã§/g, "ç"], [/Ã±/g, "ñ"], [/Ã³/g, "ó"],
  [/â‚¬/g, "€"], [/â€“/g, "–"], [/â€”/g, "—"], [/â€ž/g, "„"], [/â€œ/g, "“"], [/â€™/g, "’"], [/Â²/g, "²"],
  [/Â /g, " "], [/Â§/g, "§"], [/Â°/g, "°"]
];
export function repariere(s: string): string;
export function repariere(s: string | null): string | null;
export function repariere(s: string | null): string | null {
  if (s == null || !/[ÃÂâ]/.test(s)) return s;
  let r = s;
  for (const [re, ok] of MOJIBAKE) r = r.replace(re, ok);
  return r;
}

/** Einmalig beim Start: kaputte Umlaute (Ã¼, ÃŸ …) im Bestand reparieren – Katalog, uebernommene
 *  Objekte (Titel, Lage) und Versteigerungsdaten. Laeuft nur ueber Zeilen, die Ã/Â/â enthalten. */
export async function reparierBestand(): Promise<number> {
  // Feldname dynamisch -> fuer Prisma als passender Where-Typ ausgeben
  const enthaelt = <T>(f: string): T[] => ["Ã", "Â", "â"].map((z) => ({ [f]: { contains: z } }) as unknown as T);
  type ZW = Prisma.ZvgListingWhereInput; type PW = Prisma.PropertyWhereInput; type AW = Prisma.AuctionInfoWhereInput;
  let n = 0;
  for (const z of await prisma.zvgListing.findMany({
    where: { OR: [...enthaelt<ZW>("address"), ...enthaelt<ZW>("city"), ...enthaelt<ZW>("court"), ...enthaelt<ZW>("objectType")] }
  })) {
    await prisma.zvgListing.update({ where: { id: z.id }, data: {
      address: repariere(z.address), city: repariere(z.city), court: repariere(z.court), objectType: repariere(z.objectType)
    } });
    n++;
  }
  for (const p of await prisma.property.findMany({
    where: { OR: [...enthaelt<PW>("title"), ...enthaelt<PW>("location")] }, select: { id: true, title: true, location: true }
  })) {
    await prisma.property.update({ where: { id: p.id }, data: { title: repariere(p.title), location: repariere(p.location) } });
    n++;
  }
  for (const a of await prisma.auctionInfo.findMany({
    where: { OR: [...enthaelt<AW>("auctionLocation"), ...enthaelt<AW>("notes")] }, select: { id: true, auctionLocation: true, notes: true }
  })) {
    await prisma.auctionInfo.update({ where: { id: a.id }, data: {
      auctionLocation: repariere(a.auctionLocation), notes: repariere(a.notes)
    } });
    n++;
  }
  if (n > 0) katalogVeraltet();
  return n;
}

function text(html: string): string {
  return repariere(entities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim());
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

// Marco 09.12.2026: "13 €" statt 202.000 € – die alte Regel nahm die erste Zahl, hier die "13" aus dem Datum
// "13.02.2025". Jetzt zaehlen nur Betraege mit €/EUR. Vorrang hat ein ausdruecklicher Gesamtwert
// ("Gesamt:", "festgesetzt auf"), sonst werden Einzelwerte mehrerer Grundstuecke addiert.
const BETRAG = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?\s*(?:€|EUR\b|Euro\b)/gi;
function zahlAus(roh: string): number {
  return Number(roh.replace(/\./g, ""));
}
export function parseWert(s: string): number | null {
  const t = s.replace(/&euro;/g, "€");
  const gesamt = t.match(/(?:Gesamt(?:wert)?|insgesamt|festgesetzt(?:\s+auf)?|Verkehrswert\s+(?:von|betr(?:ä|ae)gt))\s*:?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?\s*(?:€|EUR\b|Euro\b)/i);
  const aufFest = t.match(/auf\s+(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?\s*(?:€|EUR\b|Euro\b)\s*festgesetzt/i);
  if (aufFest?.[1]) {
    const n = zahlAus(aufFest[1]);
    if (n > 0) return n;
  }
  if (gesamt?.[1]) {
    const n = zahlAus(gesamt[1]);
    if (n > 0) return n;
  }
  const betraege = [...t.matchAll(BETRAG)].map((m) => zahlAus(m[1] ?? "")).filter((n) => Number.isFinite(n) && n > 0);
  if (betraege.length > 1 && /Einzelwert|lfd\.?\s*Nr|BV\s*lfd|Blatt\s+\d/i.test(t)) return betraege.reduce((a, b) => a + b, 0);
  if (betraege.length >= 1) return betraege[0]!;
  // Ohne Waehrungsangabe: nur eine alleinstehende Zahl akzeptieren (kein Datum)
  const nur = t.trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/);
  return nur?.[1] ? zahlAus(nur[1]) || null : null;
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

/** Macht aus einem Netzwerkfehler einen lesbaren Text samt Fehlercode (ETIMEDOUT, ENETUNREACH, …).
 *  "fetch failed" allein sagt nichts; der eigentliche Grund steckt im Code bzw. in den Einzelfehlern. */
export function fehlerText(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const mitCode = e as Error & { code?: string; errors?: unknown[]; cause?: unknown };
  const teile: string[] = [];
  if (e.message) teile.push(e.message);
  if (mitCode.code && !e.message.includes(mitCode.code)) teile.push(`Code ${mitCode.code}`);
  if (Array.isArray(mitCode.errors)) {
    const einzel = mitCode.errors.map((x) => fehlerText(x)).filter(Boolean);
    if (einzel.length > 0) teile.push(`(${einzel.join("; ")})`);
  }
  if (mitCode.cause) teile.push(`Ursache: ${fehlerText(mitCode.cause)}`);
  return teile.join(" ") || "unbekannter Fehler";
}

/** Das Portal liefert teils ISO-8859-1, obwohl der Kopf UTF-8 nennt: erst streng UTF-8, sonst Latin-1. */
function dekodiere(buf: Buffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return repariere(new TextDecoder("windows-1252").decode(buf));
  }
}

/** Eine POST-Abfrage ans Portal ueber node:https. family 4 = nur IPv4 (viele Hoster haben ausgehend
 *  kein IPv6, dann haengt der Verbindungsaufbau), family 0 = das System entscheidet. */
function portalPost(pfad: string, body: string, family: 0 | 4): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: "www.zvg-portal.de",
        path: pfad,
        method: "POST",
        family,
        timeout: 60_000,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(body),
          "User-Agent": "InfinityOikos/1.0 (taeglicher Abruf der Terminliste; https://infinityoikos.com)",
          Referer: `${BASE}/index.php?button=Termine%20suchen`,
          Accept: "text/html"
        }
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`ZVG-Portal antwortet mit HTTP ${res.statusCode}`));
          return;
        }
        const teile: Buffer[] = [];
        res.on("data", (c: Buffer) => teile.push(c));
        res.on("end", () => resolve(Buffer.concat(teile)));
        res.on("error", reject);
      }
    );
    req.on("timeout", () => {
      req.destroy(Object.assign(new Error("keine Antwort vom ZVG-Portal innerhalb von 60 Sekunden"), { code: "ZEITLIMIT" }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

export async function fetchZvgList(land = "nw"): Promise<ZvgRow[]> {
  const body = new URLSearchParams({
    ger_name: "-- Alle Amtsgerichte --", order_by: "2", land_abk: land, ger_id: "0"
  }).toString();
  const pfad = "/index.php?button=Suchen&all=1";
  let buf: Buffer;
  try {
    buf = await portalPost(pfad, body, 4);
  } catch (erster) {
    try {
      buf = await portalPost(pfad, body, 0);
    } catch (zweiter) {
      throw new Error(`Portal nicht erreichbar – IPv4: ${fehlerText(erster)} | Standard: ${fehlerText(zweiter)}`);
    }
  }
  return parseZvgList(dekodiere(buf), land);
}

// Objektarten genau wie im Suchformular des Portals. Ein Termin kann mehrere haben ("Garage, Mehrfamilienhaus").
// Achtung: "Gewerbeeinheit (z.B. Laden, Büro)" enthaelt selbst ein Komma, darum wird nach bekannten Namen gesucht
// statt am Komma zu trennen.
export type ZvgGruppe = "mfh" | "wohnung" | "haus" | "gewerbe" | "grundstueck" | "stellplatz" | "sonstige";
export const OBJEKTARTEN: { id: string; label: string; gruppe: ZvgGruppe; muster: RegExp }[] = [
  { id: "mfh", label: "Mehrfamilienhaus", gruppe: "mfh", muster: /Mehrfamilienhaus/i },
  { id: "wgh", label: "Wohn-/Geschäftshaus", gruppe: "mfh", muster: /Wohn-\s*\/\s*Gesch(?:ä|ae)ftshaus|Wohn- und Gesch(?:ä|ae)ftshaus/i },
  { id: "etw12", label: "Wohnung 1–2 Zimmer", gruppe: "wohnung", muster: /Eigentumswohnung\s*\(1 bis 2/i },
  { id: "etw34", label: "Wohnung 3–4 Zimmer", gruppe: "wohnung", muster: /Eigentumswohnung\s*\(3 bis 4/i },
  { id: "etw5", label: "Wohnung ab 5 Zimmer", gruppe: "wohnung", muster: /Eigentumswohnung\s*\(ab 5/i },
  { id: "etw", label: "Wohnung (o. Zimmerzahl)", gruppe: "wohnung", muster: /Eigentumswohnung(?!\s*\((?:1 bis|3 bis|ab 5))/i },
  { id: "efh", label: "Einfamilienhaus", gruppe: "haus", muster: /Einfamilienhaus/i },
  { id: "zfh", label: "Zweifamilienhaus", gruppe: "haus", muster: /Zweifamilienhaus/i },
  { id: "dhh", label: "Doppelhaushälfte", gruppe: "haus", muster: /Doppelhaush(?:ä|ae)lfte/i },
  { id: "rh", label: "Reihenhaus", gruppe: "haus", muster: /Reihenhaus/i },
  { id: "gewerbe", label: "Gewerbeeinheit", gruppe: "gewerbe", muster: /Gewerbeeinheit/i },
  { id: "gewgrund", label: "Gewerbegrundstück", gruppe: "gewerbe", muster: /gewerblich genutztes Grundst/i },
  { id: "bau", label: "Baugrundstück", gruppe: "grundstueck", muster: /Baugrundst/i },
  { id: "unbebaut", label: "Unbebautes Grundstück", gruppe: "grundstueck", muster: /unbebautes Grundst/i },
  { id: "landforst", label: "Land-/Forstwirtschaft", gruppe: "grundstueck", muster: /land- und forstwirtschaftlich/i },
  { id: "garage", label: "Garage", gruppe: "stellplatz", muster: /(?<![a-zäöüß])Garage/i },
  { id: "stellplatz", label: "Stellplatz", gruppe: "stellplatz", muster: /Kfz-Stellplatz(?!\s*\(Tiefgarage)/i },
  { id: "tg", label: "Tiefgaragenplatz", gruppe: "stellplatz", muster: /Stellplatz\s*\(Tiefgarage/i },
  { id: "teileigentum", label: "Sonstiges Teileigentum", gruppe: "sonstige", muster: /sonstiges Teileigentum/i },
  { id: "sonstiges", label: "Sonstiges", gruppe: "sonstige", muster: /(?:^|,\s*)Sonstiges\s*(?:,|$)/i }
];
export const GRUPPEN: { id: ZvgGruppe; label: string }[] = [
  { id: "mfh", label: "Mehrfamilienhäuser" },
  { id: "wohnung", label: "Wohnungen" },
  { id: "haus", label: "Häuser" },
  { id: "gewerbe", label: "Gewerbe" },
  { id: "grundstueck", label: "Grundstücke" },
  { id: "stellplatz", label: "Garagen & Stellplätze" },
  { id: "sonstige", label: "Sonstiges" }
];
const GRUPPEN_RANG: ZvgGruppe[] = ["mfh", "wohnung", "haus", "gewerbe", "grundstueck", "stellplatz", "sonstige"];

export function objektArten(objectType: string): { typen: string[]; gruppen: ZvgGruppe[]; haupt: ZvgGruppe } {
  const typen = OBJEKTARTEN.filter((o) => o.muster.test(objectType)).map((o) => o.id);
  const g = new Set<ZvgGruppe>(typen.map((t) => OBJEKTARTEN.find((o) => o.id === t)!.gruppe));
  if (g.size === 0) g.add("sonstige");
  const gruppen = GRUPPEN_RANG.filter((x) => g.has(x));
  return { typen: typen.length ? typen : ["sonstiges"], gruppen, haupt: gruppen[0] };
}

/** Rueckwaertskompatibel: die eine Hauptgruppe eines Termins. */
export function artGruppe(objectType: string): ZvgGruppe {
  return objektArten(objectType).haupt;
}

let laeuft = false;

// Stand der Abrufversuche je Land (nur im Speicher; nach einem Neustart leer bis zum naechsten Versuch).
type LandStatus = { versuchAm: Date | null; fehler: string | null; gelesen: number | null; okAm: Date | null };
const abrufe: Record<string, LandStatus> = {};
const fortschritt: { fertig: number; gesamt: number; aktuell: string | null } = { fertig: 0, gesamt: 0, aktuell: null };

export function zvgStatus(): {
  versuchAm: Date | null; fehler: string | null; laeuft: boolean;
  fortschritt: { fertig: number; gesamt: number; aktuell: string | null };
  laender: Record<string, LandStatus>;
} {
  const liste = Object.entries(abrufe);
  const fehlerhaft = liste.filter(([, s]) => s.fehler);
  const versuche = liste.map(([, s]) => s.versuchAm?.getTime() ?? 0);
  return {
    versuchAm: versuche.length ? new Date(Math.max(...versuche)) : null,
    fehler: fehlerhaft.length
      ? fehlerhaft.map(([l, s]) => `${LAENDER[l]?.kurz ?? l}: ${s.fehler}`).join(" | ")
      : null,
    laeuft,
    fortschritt: { ...fortschritt },
    laender: { ...abrufe }
  };
}

/** Abruf + Abgleich EINES Landes. Fehlende Eintraege werden nur dann als "nicht mehr im Portal" markiert,
 *  wenn der Abruf plausibel vollstaendig war. Kein eigener Sperr-Mechanismus: das macht syncAlle. */
async function syncLand(land: string): Promise<{ gelesen: number; neu: number; entfernt: number }> {
  const st: LandStatus = abrufe[land] ?? { versuchAm: null, fehler: null, gelesen: null, okAm: null };
  abrufe[land] = st;
  st.versuchAm = new Date();
  try {
    const start = new Date();
    const rows = await fetchZvgList(land);
    const bisher = await prisma.zvgListing.count({ where: { land, active: true } });
    // Kleine Laender (Bremen, Saarland) haben teils nur wenige Termine; darum relativ zum Bestand pruefen.
    if (rows.length === 0 || (bisher >= 20 && rows.length < bisher * 0.5)) {
      throw new Error(`Abruf unplausibel: ${rows.length} Einträge (bisher ${bisher}) – Bestand bleibt unverändert`);
    }
    const vorher = new Set(
      (await prisma.zvgListing.findMany({ where: { land }, select: { zvgId: true } })).map((r) => r.zvgId)
    );
    let neu = 0;
    for (const r of rows) {
      const daten = {
        land, court: repariere(r.court), caseNumber: r.caseNumber, objectType: repariere(r.objectType),
        address: repariere(r.address), plz: r.plz, city: repariere(r.city), marketValue: r.marketValue, auctionDate: r.auctionDate, sourceUpdated: r.sourceUpdated,
        detailUrl: r.detailUrl, active: true, lastSeenAt: new Date()
      };
      await prisma.zvgListing.upsert({ where: { zvgId: r.zvgId }, create: { zvgId: r.zvgId, ...daten }, update: daten });
      if (!vorher.has(r.zvgId)) neu++;
    }
    const weg = await prisma.zvgListing.updateMany({
      where: { land, active: true, lastSeenAt: { lt: start } },
      data: { active: false }
    });
    st.fehler = null;
    st.gelesen = rows.length;
    st.okAm = new Date();
    katalogVeraltet();
    return { gelesen: rows.length, neu, entfernt: weg.count };
  } catch (e) {
    st.fehler = fehlerText(e);
    throw new Error(st.fehler);
  }
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Alle Laender nacheinander abrufen, mit Pause dazwischen (Portal schonen).
 *  nurFaellige = nur Laender, deren letzter erfolgreicher Abruf aelter als 20 Stunden ist. */
export async function syncAlle(nurFaellige = false): Promise<{
  gelesen: number; neu: number; entfernt: number; laender: number; fehler: string[];
}> {
  const summe = { gelesen: 0, neu: 0, entfernt: 0, laender: 0, fehler: [] as string[] };
  if (laeuft) return summe;
  laeuft = true;
  try {
    let liste = LAND_CODES;
    if (nurFaellige) {
      const letzte = await prisma.zvgListing.groupBy({ by: ["land"], _max: { lastSeenAt: true } });
      const am = new Map(letzte.map((x) => [x.land, x._max.lastSeenAt?.getTime() ?? 0]));
      liste = LAND_CODES.filter((l) => Date.now() - (am.get(l) ?? 0) >= 20 * 3600 * 1000);
    }
    fortschritt.fertig = 0;
    fortschritt.gesamt = liste.length;
    for (const land of liste) {
      fortschritt.aktuell = land;
      try {
        const r = await syncLand(land);
        summe.gelesen += r.gelesen;
        summe.neu += r.neu;
        summe.entfernt += r.entfernt;
        summe.laender++;
        console.log(`[zvg] ${LAENDER[land].kurz}: ${r.gelesen} gelesen, ${r.neu} neu, ${r.entfernt} nicht mehr im Portal`);
      } catch (e) {
        summe.fehler.push(`${LAENDER[land].kurz}: ${fehlerText(e)}`);
        console.error(`[zvg] ${LAENDER[land].kurz} fehlgeschlagen:`, fehlerText(e));
      }
      fortschritt.fertig++;
      if (fortschritt.fertig < liste.length) await pause(8_000);
    }
    return summe;
  } finally {
    fortschritt.aktuell = null;
    laeuft = false;
  }
}

/** Abruf eines einzelnen Landes (Admin, rueckwaertskompatibel). */
export async function syncZvg(land = "nw"): Promise<{ gelesen: number; neu: number; entfernt: number }> {
  if (laeuft) return { gelesen: 0, neu: 0, entfernt: 0 };
  laeuft = true;
  try {
    return await syncLand(land);
  } finally {
    laeuft = false;
  }
}

/** Einmal am Tag je Land abrufen. Prueft alle 3 Stunden, welche Laender aelter als 20 Stunden sind
 *  (uebersteht Neustarts, ohne mehrfach am Tag abzurufen). Fehlgeschlagene Laender werden nach
 *  15 Minuten erneut versucht, hoechstens 3-mal; danach greift wieder der 3-Stunden-Takt.
 *  Abschalten: ZVG_SYNC=off */
export function startZvgScheduler(): void {
  if ((process.env.ZVG_SYNC || "").toLowerCase() === "off") return;
  let fehlversuche = 0;
  const lauf = async () => {
    try {
      const r = await syncAlle(true);
      if (r.fehler.length > 0 && fehlversuche < 3) {
        fehlversuche++;
        console.error(`[zvg] ${r.fehler.length} Land/Länder fehlgeschlagen, neuer Versuch in 15 Minuten (${fehlversuche}/3)`);
        setTimeout(lauf, 15 * 60 * 1000);
      } else if (r.fehler.length === 0) {
        fehlversuche = 0;
      }
    } catch (e) {
      console.error("[zvg] Abruf fehlgeschlagen:", fehlerText(e));
    }
  };
  setTimeout(lauf, 90_000);
  setInterval(lauf, 3 * 3600 * 1000);
}

// ============================================================
// Katalog-Suche: Filtern, Facetten, Sortieren (Marco 09.12.2026)
// ============================================================
// Alle aktiven, kuenftigen Termine liegen vorbereitet im Speicher (bundesweit ca. 10-15 Tsd.).
// Filtern/Sortieren/Zaehlen laeuft dann ohne Datenbank in wenigen Millisekunden. Nach jedem Abruf
// und spaetestens nach 10 Minuten wird neu geladen.

export type KatalogEintrag = {
  id: string; zvgId: string; land: string; court: string; caseNumber: string | null; objectType: string;
  address: string | null; plz: string | null; city: string | null; marketValue: number | null;
  auctionDate: Date | null; detailUrl: string; createdAt: Date;
  typen: string[]; gruppen: ZvgGruppe[]; haupt: ZvgGruppe; heu: string; terminMs: number;
};

let katalog: { am: number; eintraege: KatalogEintrag[] } | null = null;
let katalogLaedt: Promise<KatalogEintrag[]> | null = null;
function katalogVeraltet() {
  katalog = null;
}

function normal(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss");
}

async function holeKatalog(): Promise<KatalogEintrag[]> {
  if (katalog && Date.now() - katalog.am < 10 * 60 * 1000) return katalog.eintraege;
  if (katalogLaedt) return katalogLaedt;
  katalogLaedt = (async () => {
    // Heutige Termine bleiben bis Tagesende sichtbar.
    const heute = new Date();
    heute.setHours(0, 0, 0, 0);
    const rows = await prisma.zvgListing.findMany({
      where: { active: true, OR: [{ auctionDate: { gte: heute } }, { auctionDate: null }] },
      orderBy: { auctionDate: "asc" }
    });
    const eintraege = rows.map((r) => {
      const objectType = repariere(r.objectType);
      const address = repariere(r.address);
      const city = repariere(r.city);
      const court = repariere(r.court);
      const a = objektArten(objectType);
      const l = LAENDER[r.land];
      return {
        id: r.id, zvgId: r.zvgId, land: r.land, court, caseNumber: r.caseNumber, objectType, address,
        plz: r.plz, city, marketValue: r.marketValue, auctionDate: r.auctionDate, detailUrl: r.detailUrl,
        createdAt: r.createdAt, typen: a.typen, gruppen: a.gruppen, haupt: a.haupt,
        heu: normal(`${objectType} ${address ?? ""} ${city ?? ""} ${r.plz ?? ""} ${court} ${r.caseNumber ?? ""} ${l?.name ?? ""} ${l?.kurz ?? ""}`),
        terminMs: r.auctionDate ? r.auctionDate.getTime() : Number.POSITIVE_INFINITY
      };
    });
    katalog = { am: Date.now(), eintraege };
    return eintraege;
  })();
  try {
    return await katalogLaedt;
  } finally {
    katalogLaedt = null;
  }
}

/** Der vorbereitete Katalog (aktive, kuenftige Termine) fuer andere Module, z. B. das Deal-Radar. */
export async function katalogEintraege(): Promise<KatalogEintrag[]> {
  return holeKatalog();
}

// Regionen fuer die Schnellwahl. "rheinruhr" = Amtsgerichte in NRW (ZVG_NAH), die anderen = PLZ-Bereiche.
export const REGIONEN: { id: string; label: string; plz?: string[]; gerichteNah?: boolean }[] = [
  { id: "rheinruhr", label: "Rhein-Ruhr", gerichteNah: true },
  { id: "koeln", label: "Köln/Bonn", plz: ["50", "51", "53"] },
  { id: "rheinmain", label: "Rhein-Main", plz: ["60", "61", "63", "65"] },
  { id: "berlin", label: "Berlin", plz: ["10", "12", "13"] },
  { id: "hamburg", label: "Hamburg", plz: ["20", "21", "22"] },
  { id: "muenchen", label: "München", plz: ["80", "81", "82", "85"] },
  { id: "stuttgart", label: "Stuttgart", plz: ["70", "71"] },
  { id: "sachsen", label: "Leipzig/Dresden", plz: ["01", "04"] }
];

export type ZvgSuche = {
  q?: string;
  laender?: string[];
  region?: string;
  plz?: string[];
  gerichte?: string[];
  gruppen?: string[];
  typen?: string[];
  wertMin?: number | null;
  wertMax?: number | null;
  mitWert?: boolean;
  tage?: number | null;      // naechste X Tage
  von?: string | null;       // JJJJ-MM-TT
  bis?: string | null;
  neuTage?: number | null;   // in den letzten X Tagen neu im Katalog
  sort?: string;
  dir?: "asc" | "desc";
  offset?: number;
  limit?: number;
};

function tagBeginn(s: string): number | null {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? berlinZeit(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0).getTime() : null;
}

export async function zvgSuche(p: ZvgSuche) {
  const alle = await holeKatalog();
  const jetzt = Date.now();
  const heute0 = new Date();
  heute0.setHours(0, 0, 0, 0);

  const nah = new Set(nahGerichte());
  const region = REGIONEN.find((r) => r.id === p.region);
  const laender = new Set((p.laender ?? []).filter((l) => LAENDER[l]));
  const plz = [...(p.plz ?? []).map((x) => x.replace(/\D/g, "")).filter(Boolean), ...(region?.plz ?? [])];
  const gerichte = new Set(p.gerichte ?? []);
  const gruppen = new Set(p.gruppen ?? []);
  const typen = new Set(p.typen ?? []);
  const woerter = normal(p.q ?? "").split(/\s+/).filter(Boolean).slice(0, 8);
  const vonMs = p.von ? tagBeginn(p.von) : null;
  const bisMs = p.bis ? tagBeginn(p.bis) : null;
  const tageMs = p.tage ? heute0.getTime() + (p.tage + 1) * 86_400_000 : null;
  const neuMs = p.neuTage ? jetzt - p.neuTage * 86_400_000 : null;

  // Jede Bedingung einzeln, damit die Facetten "alle anderen Filter, nur diesen nicht" zaehlen koennen.
  type Dim = "land" | "region" | "gericht" | "art" | "rest";
  const pruefe = (e: KatalogEintrag, ohne?: Dim): boolean => {
    if (ohne !== "land" && laender.size && !laender.has(e.land)) return false;
    if (ohne !== "region") {
      if (region?.gerichteNah && !(e.land === "nw" && nah.has(e.court))) return false;
      if (plz.length && !(e.plz && plz.some((x) => e.plz!.startsWith(x)))) return false;
    }
    if (ohne !== "gericht" && gerichte.size && !gerichte.has(`${e.land}:${e.court}`)) return false;
    if (ohne !== "art") {
      if (gruppen.size && !e.gruppen.some((g) => gruppen.has(g))) return false;
      if (typen.size && !e.typen.some((t) => typen.has(t))) return false;
    }
    if (ohne !== "rest") {
      if (woerter.length && !woerter.every((w) => e.heu.includes(w))) return false;
      if (p.mitWert && !e.marketValue) return false;
      if (p.wertMin != null && !(e.marketValue != null && e.marketValue >= p.wertMin)) return false;
      if (p.wertMax != null && !(e.marketValue != null && e.marketValue <= p.wertMax)) return false;
      if (vonMs != null && !(e.terminMs >= vonMs)) return false;
      if (bisMs != null && !(e.terminMs < bisMs + 86_400_000)) return false;
      if (tageMs != null && !(e.terminMs < tageMs)) return false;
      if (neuMs != null && !(e.createdAt.getTime() >= neuMs)) return false;
    }
    return true;
  };

  const treffer: KatalogEintrag[] = [];
  const fLand: Record<string, number> = {};
  const fGericht: Record<string, number> = {};
  const fGruppe: Record<string, number> = {};
  const fTyp: Record<string, number> = {};
  const fRegion: Record<string, number> = {};
  let summeWert = 0;
  for (const e of alle) {
    const ok = pruefe(e);
    if (ok) {
      treffer.push(e);
      summeWert += e.marketValue ?? 0;
    }
    if (ok || pruefe(e, "land")) fLand[e.land] = (fLand[e.land] ?? 0) + 1;
    if (ok || pruefe(e, "gericht")) fGericht[`${e.land}:${e.court}`] = (fGericht[`${e.land}:${e.court}`] ?? 0) + 1;
    if (ok || pruefe(e, "art")) {
      for (const g of e.gruppen) fGruppe[g] = (fGruppe[g] ?? 0) + 1;
      for (const t of e.typen) fTyp[t] = (fTyp[t] ?? 0) + 1;
    }
    if (pruefe(e, "region")) {
      for (const r of REGIONEN) {
        const passt = r.gerichteNah ? e.land === "nw" && nah.has(e.court) : !!(e.plz && r.plz!.some((x) => e.plz!.startsWith(x)));
        if (passt) fRegion[r.id] = (fRegion[r.id] ?? 0) + 1;
      }
    }
  }

  // Sortieren. Eintraege ohne Wert/Ort/Termin stehen immer hinten, egal in welche Richtung.
  const dir = p.dir === "desc" ? -1 : 1;
  const nachTermin = (a: KatalogEintrag, b: KatalogEintrag) => a.terminMs - b.terminMs;
  const mitLeer = <T>(f: (e: KatalogEintrag) => T | null, cmp: (x: T, y: T) => number) =>
    (a: KatalogEintrag, b: KatalogEintrag) => {
      const x = f(a), y = f(b);
      if (x == null && y == null) return nachTermin(a, b);
      if (x == null) return 1;
      if (y == null) return -1;
      return dir * cmp(x, y) || nachTermin(a, b);
    };
  const txt = (x: string, y: string) => x.localeCompare(y, "de");
  const num = (x: number, y: number) => x - y;
  const sortierer: Record<string, (a: KatalogEintrag, b: KatalogEintrag) => number> = {
    termin: mitLeer((e) => (Number.isFinite(e.terminMs) ? e.terminMs : null), num),
    wert: mitLeer((e) => e.marketValue, num),
    ort: mitLeer((e) => e.city, txt),
    plz: mitLeer((e) => e.plz, txt),
    gericht: mitLeer((e) => e.court, txt),
    land: mitLeer((e) => LAENDER[e.land]?.name ?? e.land, txt),
    art: mitLeer((e) => GRUPPEN_RANG.indexOf(e.haupt), num),
    neu: mitLeer((e) => e.createdAt.getTime(), num)
  };
  treffer.sort(sortierer[p.sort ?? "termin"] ?? sortierer.termin);

  const offset = Math.max(0, p.offset ?? 0);
  const limit = Math.min(600, Math.max(1, p.limit ?? 30));
  const seite = treffer.slice(offset, offset + limit).map((e) => ({
    id: e.id, zvgId: e.zvgId, land: e.land, court: e.court, caseNumber: e.caseNumber, objectType: e.objectType,
    gruppe: e.haupt, typen: e.typen, address: e.address, plz: e.plz, city: e.city, marketValue: e.marketValue,
    // Wertgrenzen im ersten Termin (§ 85a, § 74a ZVG) – reine Rechnung aus dem Verkehrswert
    halb: e.marketValue ? Math.round(e.marketValue * 0.5) : null,
    sieben: e.marketValue ? Math.round(e.marketValue * 0.7) : null,
    auctionDate: e.auctionDate ? e.auctionDate.toISOString() : null,
    neu: jetzt - e.createdAt.getTime() < 3 * 86_400_000,
    detailUrl: e.detailUrl
  }));

  const gerichtListe = Object.entries(fGericht)
    .map(([k, n]) => {
      const i = k.indexOf(":");
      return { id: k, land: k.slice(0, i), name: k.slice(i + 1), anzahl: n };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  return {
    gesamt: treffer.length,
    summeWert,
    katalogGesamt: alle.length,
    items: seite,
    facetten: {
      laender: LAND_CODES.map((l) => ({ id: l, name: LAENDER[l].name, kurz: LAENDER[l].kurz, anzahl: fLand[l] ?? 0 })),
      regionen: REGIONEN.map((r) => ({ id: r.id, label: r.label, anzahl: fRegion[r.id] ?? 0 })),
      gerichte: gerichtListe,
      gruppen: GRUPPEN.map((g) => ({ ...g, anzahl: fGruppe[g.id] ?? 0 })),
      typen: OBJEKTARTEN.map((o) => ({ id: o.id, label: o.label, gruppe: o.gruppe, anzahl: fTyp[o.id] ?? 0 }))
    }
  };
}

// ============================================================
// Bekanntmachung (Detailseite) und Anhaenge (Gutachten, Fotos, Expose)
// ============================================================
// Marco 07.12.2026: Der Link "Bekanntmachung" zeigte nur "error". Grund (am Portal geprueft):
// Detailseite und Anhaenge liefert das Portal nur aus, wenn der Aufruf als Referer eine Seite des
// Portals selbst traegt. Ein Link aus Oikos kann das nie erfuellen. Darum holt unser Server die
// Seite (mit Portal-Referer) und Oikos zeigt sie selbst an; PDFs reichen wir durch.

export type ZvgAnhang = { fileId: string; art: string; name: string; groesse: string | null };
export type ZvgDetail = {
  zvgId: string;
  land: string;
  aktenzeichen: string | null;
  aktualisiert: string | null;
  art: string | null;            // "Zwangsversteigerung zum Zwecke der Aufhebung der Gemeinschaft" o. ae.
  teilungsversteigerung: boolean;
  grundbuch: string | null;
  objekt: string | null;
  lage: string | null;
  beschreibung: string | null;   // Klartext mit Zeilenumbruechen
  verkehrswert: number | null;
  verkehrswertText: string | null;
  termin: string | null;         // ISO
  terminText: string | null;
  ort: string | null;
  gerichtUrl: string | null;
  wohnflaeche: number | null;    // aus der Beschreibung gelesen, falls genannt
  grundstueck: number | null;
  baujahr: number | null;
  anhaenge: ZvgAnhang[];
  quelle: string;
};

function portalGet(pfad: string, family: 0 | 4): Promise<{ buf: Buffer; typ: string }> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: "www.zvg-portal.de",
        path: pfad,
        method: "GET",
        family,
        timeout: 45_000,
        headers: {
          "User-Agent": "InfinityOikos/1.0 (Anzeige der Bekanntmachung; https://infinityoikos.com)",
          Referer: `${BASE}/index.php?button=Suchen&all=1`,
          Accept: "text/html,application/pdf,*/*"
        }
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`ZVG-Portal antwortet mit HTTP ${res.statusCode}`));
          return;
        }
        const teile: Buffer[] = [];
        res.on("data", (c: Buffer) => teile.push(c));
        res.on("end", () => resolve({ buf: Buffer.concat(teile), typ: String(res.headers["content-type"] || "") }));
        res.on("error", reject);
      }
    );
    req.on("timeout", () => req.destroy(Object.assign(new Error("keine Antwort vom ZVG-Portal"), { code: "ZEITLIMIT" })));
    req.on("error", reject);
    req.end();
  });
}

async function portalHole(pfad: string): Promise<{ buf: Buffer; typ: string }> {
  try {
    return await portalGet(pfad, 4);
  } catch (erster) {
    try {
      return await portalGet(pfad, 0);
    } catch (zweiter) {
      throw new Error(`Portal nicht erreichbar – IPv4: ${fehlerText(erster)} | Standard: ${fehlerText(zweiter)}`);
    }
  }
}

function qm(s: string, wort: RegExp): number | null {
  const m = s.match(new RegExp(wort.source + "[^0-9]{0,40}?(\\d{1,3}(?:\\.\\d{3})*(?:,\\d+)?)\\s*(?:qm|m²|m2|Quadratmeter)", "i"));
  if (!m) return null;
  const n = Number((m[1] ?? "").replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

export function parseZvgDetail(html: string, zvgId: string, land: string): ZvgDetail {
  const quelle = `${BASE}/index.php?button=showZvg&zvg_id=${zvgId}&land_abk=${land}`;
  const d: ZvgDetail = {
    zvgId, land, aktenzeichen: null, aktualisiert: null, art: null, teilungsversteigerung: false,
    grundbuch: null, objekt: null, lage: null, beschreibung: null, verkehrswert: null, verkehrswertText: null,
    termin: null, terminText: null, ort: null, gerichtUrl: null, wohnflaeche: null, grundstueck: null,
    baujahr: null, anhaenge: [], quelle
  };
  const tabelle = html.match(/<table[^>]*id=["']?anzeige[\s\S]*?<\/table>/i)?.[0] ?? html;
  const zeilen = tabelle.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
  let erste = true;
  for (const tr of zeilen) {
    const zellen = tr.match(/<td[^>]*>[\s\S]*?<\/td>/gi) ?? [];
    if (zellen.length < 2) continue;
    const z0 = zellen[0] ?? "";
    const z1 = zellen[1] ?? "";
    const roh = z1.replace(/^<td[^>]*>/i, "").replace(/<\/td>$/i, "");
    if (erste) {
      erste = false;
      d.aktenzeichen = text(z0) || null;
      d.aktualisiert = text(z1).replace(/^\(letzte Aktualisierung:?\s*/i, "").replace(/\)$/, "") || null;
      continue;
    }
    const kopf = text(z0).replace(/:$/, "").replace(/\s+in\s+€$/, "").trim();
    const wert = text(z1);
    if (/^Art der Versteigerung/i.test(kopf)) d.art = wert || null;
    else if (/^Grundbuch/i.test(kopf)) d.grundbuch = wert || null;
    else if (/^Objekt\/Lage/i.test(kopf)) {
      const i = wert.indexOf(": ");
      d.objekt = (i > 0 ? wert.slice(0, i) : wert).trim() || null;
      d.lage = i > 0 ? wert.slice(i + 2).trim() || null : null;
    } else if (/^Beschreibung/i.test(kopf)) {
      d.beschreibung = entities(roh.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " "))
        .split("\n").map((z) => z.replace(/\s+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim() || null;
    } else if (/^Verkehrswert/i.test(kopf)) {
      d.verkehrswertText = wert || null;
      d.verkehrswert = parseWert(wert);
    } else if (/^Termin/i.test(kopf)) {
      d.terminText = wert || null;
      const t = parseTermin(wert);
      d.termin = t ? t.toISOString() : null;
    } else if (/^Ort der Versteigerung/i.test(kopf)) d.ort = wert || null;
    else if (/^Gericht$/i.test(kopf)) d.gerichtUrl = z1.match(/href=['"]([^'"]+)['"]/i)?.[1] ?? null;
    const anh = z1.match(/button=showAnhang[^"'>\s]*?file_id=(\d+)/i);
    if (anh) {
      const name = text(z1.replace(/<span[\s\S]*?<\/span>/gi, "")) || "Anhang.pdf";
      const groesse = z1.match(/<span[^>]*>([\s\S]*?)<\/span>/i);
      d.anhaenge.push({ fileId: anh[1] ?? "", art: kopf || "Anhang", name, groesse: groesse ? text(groesse[1]) : null });
    }
  }
  d.teilungsversteigerung = /Aufhebung der Gemeinschaft/i.test(d.art ?? "");
  const b = d.beschreibung ?? "";
  d.wohnflaeche = qm(b, /Wohnfl(?:ä|ae)che/);
  d.grundstueck = qm(b, /Grundst(?:ü|ue)cks(?:fl(?:ä|ae)che|gr(?:ö|oe)(?:ß|ss)e)/);
  const bj = b.match(/Baujahr[^0-9]{0,30}(1[89]\d{2}|20\d{2})/i);
  d.baujahr = bj?.[1] ? Number(bj[1]) : null;
  return d;
}

// Kleiner Zwischenspeicher: die Seite aendert sich selten, das Portal soll geschont werden.
const detailCache = new Map<string, { am: number; d: ZvgDetail }>();

export async function fetchZvgDetail(zvgId: string, land = "nw"): Promise<ZvgDetail> {
  if (!/^\d{1,10}$/.test(zvgId) || !/^[a-z]{2}$/.test(land)) throw new Error("Ungültige Termin-Nummer");
  const schluessel = `${land}:${zvgId}`;
  const c = detailCache.get(schluessel);
  if (c && Date.now() - c.am < 6 * 3600 * 1000) return c.d;
  const { buf } = await portalHole(`/index.php?button=showZvg&zvg_id=${zvgId}&land_abk=${land}`);
  const html = dekodiere(buf);
  if (html.replace(/<[^>]+>/g, "").trim() === "error") {
    throw Object.assign(new Error("Das Portal hat diese Bekanntmachung nicht ausgeliefert (evtl. aufgehoben)."), { code: "NICHT_DA" });
  }
  const d = parseZvgDetail(html, zvgId, land);
  if (detailCache.size > 500) detailCache.clear();
  detailCache.set(schluessel, { am: Date.now(), d });
  return d;
}

export async function fetchZvgAnhang(zvgId: string, fileId: string, land = "nw"): Promise<{ buf: Buffer; typ: string }> {
  if (!/^\d{1,10}$/.test(zvgId) || !/^\d{1,12}$/.test(fileId) || !/^[a-z]{2}$/.test(land)) throw new Error("Ungültiger Anhang");
  const r = await portalHole(`/index.php?button=showAnhang&land_abk=${land}&file_id=${fileId}&zvg_id=${zvgId}`);
  if (!/pdf|image|octet/i.test(r.typ)) throw new Error("Das Portal hat den Anhang nicht ausgeliefert.");
  return r;
}

/** zvg_id + land aus einer gespeicherten Portal-URL lesen. */
export function zvgAusUrl(url: string | null | undefined): { zvgId: string; land: string } | null {
  if (!url) return null;
  const id = url.match(/zvg_id=(\d+)/);
  if (!id) return null;
  return { zvgId: id[1], land: url.match(/land_abk=([a-z]{2})/)?.[1] ?? "nw" };
}
