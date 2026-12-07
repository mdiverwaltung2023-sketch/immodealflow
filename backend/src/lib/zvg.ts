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
    return new TextDecoder("windows-1252").decode(buf);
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

export function artGruppe(objectType: string): "mfh" | "wohnung" | "haus" | "sonstige" {
  if (/Mehrfamilienhaus|Wohn-\s*\/\s*Geschäftshaus|Wohn- und Geschäftshaus/i.test(objectType)) return "mfh";
  if (/Eigentumswohnung/i.test(objectType)) return "wohnung";
  if (/Einfamilienhaus|Zweifamilienhaus|Doppelhaushälfte|Reihenhaus/i.test(objectType)) return "haus";
  return "sonstige";
}

let laeuft = false;

// Stand des letzten Abrufversuchs (nur im Speicher; nach einem Neustart leer bis zum naechsten Versuch).
const abruf: { versuchAm: Date | null; fehler: string | null } = { versuchAm: null, fehler: null };
export function zvgStatus(): { versuchAm: Date | null; fehler: string | null; laeuft: boolean } {
  return { ...abruf, laeuft };
}

/** Abruf + Abgleich. Fehlende Eintraege werden nur dann als "nicht mehr im Portal" markiert,
 *  wenn der Abruf plausibel vollstaendig war. */
export async function syncZvg(land = "nw"): Promise<{ gelesen: number; neu: number; entfernt: number }> {
  if (laeuft) return { gelesen: 0, neu: 0, entfernt: 0 };
  laeuft = true;
  abruf.versuchAm = new Date();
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
    abruf.fehler = null;
    return { gelesen: rows.length, neu, entfernt: weg.count };
  } catch (e) {
    abruf.fehler = fehlerText(e);
    throw new Error(abruf.fehler);
  } finally {
    laeuft = false;
  }
}

/** Einmal am Tag abrufen. Prueft alle 3 Stunden, ob der letzte Abruf aelter als 20 Stunden ist
 *  (uebersteht Neustarts, ohne mehrfach am Tag abzurufen). Schlaegt ein Abruf fehl, wird er
 *  nach 10 Minuten wiederholt, hoechstens 5-mal; danach greift wieder der 3-Stunden-Takt.
 *  Abschalten: ZVG_SYNC=off */
export function startZvgScheduler(): void {
  if ((process.env.ZVG_SYNC || "").toLowerCase() === "off") return;
  let fehlversuche = 0;
  const lauf = async () => {
    try {
      const letzter = await prisma.zvgListing.aggregate({ _max: { lastSeenAt: true } });
      const t = letzter._max.lastSeenAt?.getTime() ?? 0;
      if (Date.now() - t < 20 * 3600 * 1000) return;
      const r = await syncZvg("nw");
      fehlversuche = 0;
      console.log(`[zvg] Abruf NRW: ${r.gelesen} gelesen, ${r.neu} neu, ${r.entfernt} nicht mehr im Portal`);
    } catch (e) {
      console.error("[zvg] Abruf fehlgeschlagen:", fehlerText(e));
      if (fehlversuche < 5) {
        fehlversuche++;
        console.error(`[zvg] neuer Versuch in 10 Minuten (${fehlversuche}/5)`);
        setTimeout(lauf, 10 * 60 * 1000);
      } else {
        fehlversuche = 0;
      }
    }
  };
  setTimeout(lauf, 90_000);
  setInterval(lauf, 3 * 3600 * 1000);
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
