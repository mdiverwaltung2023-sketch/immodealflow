// Marktangebote fuer das Deal-Radar: Kleinanzeigen, ImmoScout24, Immowelt – ueber immoMetrica.
//
// Marco 09.12.2026: Daten ueber eine Plattform dazwischen statt ueber Eidos-Suchauftragsmails.
// immoMetrica buendelt 40+ Portale (IS24, ebayKA, immowelt, ...) und bietet eine REST-API (Tarif Investor Pro):
//   GET /searchapi/v1/searches/                     gespeicherte Suchen (kostet nichts)
//   GET /searchapi/v1/searches/{id}/results/        Angebote, 50 je Seite – jedes ausgelieferte Objekt zaehlt
//                                                   einmal je Monat gegen das Kontingent (600 inklusive).
// Darum: gelesen werden NUR Suchen, deren Name mit "Oikos" beginnt; nach dem ersten Lauf nur NEUE Angebote
// (offer_id_gt). Der erste Lauf je Suche holt nur die neuesten max. 50 (page=last).
//
// Mehrere Kunden (Marco 09.12.2026): Jeder Nutzer hinterlegt SEINEN eigenen immoMetrica-API-Token
// (verschluesselt in ImmoMetricaZugang). Lizenz, Kontingent und Kosten liegen damit beim Kunden; Angebote,
// Suchen und Kontingent sind je Nutzer getrennt. IMMOMETRICA_API_TOKEN in Railway gilt nur als Rueckfall fuer
// Marcos Konto (EIDOS_OWNER_ID bzw. Admins), solange er keinen eigenen Token hinterlegt hat.
// Die Portale selbst werden NICHT ausgelesen.

import { prisma } from "./prisma.js";
import { fehlerText } from "./zvg.js";
import { entschluesseln, verschluesseln } from "./kalender.js";

export const MARKT_QUELLEN = ["KLEINANZEIGEN", "IMMOSCOUT24"] as const;
export type MarktQuelle = (typeof MARKT_QUELLEN)[number];
export const QUELLE_NAME: Record<string, string> = {
  ZVG: "Zwangsversteigerungen",
  KLEINANZEIGEN: "Kleinanzeigen privat",
  IMMOSCOUT24: "ImmoScout24 · Immowelt"
};

const API = "https://www.immometrica.com/searchapi/v1";
const MAX_SEITEN_JE_LAUF = 6; // Schutz: hoechstens 300 Objekte je Suche und Lauf

function praefix() { return (process.env.IMMOMETRICA_SUCHPRAEFIX || "Oikos").trim(); }
function envToken() { return (process.env.IMMOMETRICA_API_TOKEN || "").trim(); }

type Plattform = { platform: string; url: string | null; active: boolean };
type Angebot = {
  id: number; online_since: string; offline_since: string | null; reactivated_at: string | null;
  platforms: Plattform[]; title: string | null; real_estate_type: string; address_raw: string; address_zipcode: string;
  buying_price: number | null; buying_price_per_sqm: number | null; living_space: number | null; rooms: number | null;
  construction_year: number | null; number_of_apartments: number | null; house_type: string | null;
  is_private: boolean | null; foreclosure: boolean | null; auction: boolean | null; fake: boolean | null;
  rented_out: boolean | null; condition: string | null; energy_efficiency_class: string | null;
  market_buying_price_per_sqm: number | null; market_rent_per_sqm: number | null; buy_rent_cold: number | null;
};
type Seite<T> = { count?: number; next: string | null; results: T[] };
type Kontingent = { limit: number | null; used: number | null; hidden: number };
type Stand = { am: Date | null; fehler: string | null; laeuft: boolean; limit: Kontingent };

const staende = new Map<string, Stand>();
function stand(userId: string): Stand {
  let s = staende.get(userId);
  if (!s) { s = { am: null, fehler: null, laeuft: false, limit: { limit: null, used: null, hidden: 0 } }; staende.set(userId, s); }
  return s;
}

// ── Zugang ──────────────────────────────────────────────────────────────────

async function istMarco(userId: string): Promise<boolean> {
  const owner = (process.env.EIDOS_OWNER_ID || "").trim();
  if (owner) return owner === userId;
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } });
  return !!u?.isAdmin;
}

/** Token des Nutzers: eigener (verschluesselt gespeichert), sonst Railway-Token nur fuer Marcos Konto. */
async function tokenFuer(userId: string): Promise<{ token: string; herkunft: "eigen" | "server" } | null> {
  const z = await prisma.immoMetricaZugang.findUnique({ where: { userId } });
  if (z) {
    try { return { token: entschluesseln(z.token), herkunft: "eigen" }; } catch { /* Schluessel gewechselt */ }
  }
  if (envToken() && (await istMarco(userId))) return { token: envToken(), herkunft: "server" };
  return null;
}

/** Darf der Nutzer Marktangebote sehen? Nur mit eigenem Zugang (bzw. Marco mit Server-Token). */
export async function marktErlaubt(userId: string): Promise<boolean> {
  return !!(await tokenFuer(userId));
}

async function holen<T>(token: string, pfad: string, st?: Stand): Promise<T> {
  const r = await fetch(pfad.startsWith("http") ? pfad : API + pfad, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    signal: AbortSignal.timeout(30_000)
  });
  if (r.status === 401 || r.status === 403) throw new Error("immoMetrica lehnt den API-Token ab (Tarif Investor Pro nötig, Token im immoMetrica-Profil prüfen)");
  if (!r.ok) throw new Error(`immoMetrica antwortet mit HTTP ${r.status}`);
  if (st) {
    const lim = r.headers.get("X-Limit"), used = r.headers.get("X-Limit-Used"), hidden = r.headers.get("X-Limit-Hidden");
    if (lim) st.limit.limit = Number(lim);
    if (used) st.limit.used = Number(used);
    if (hidden) st.limit.hidden += Number(hidden) || 0;
  }
  return (await r.json()) as T;
}

/** Token pruefen (Suchen auflisten kostet kein Kontingent) und verschluesselt speichern. */
export async function zugangSpeichern(userId: string, token: string) {
  const t = token.trim();
  if (t.length < 10) throw new Error("Das sieht nicht nach einem API-Token aus");
  const s = await holen<Seite<{ id: number; name: string }>>(t, "/searches/");
  await prisma.immoMetricaZugang.upsert({
    where: { userId },
    create: { userId, token: verschluesseln(t) },
    update: { token: verschluesseln(t) }
  });
  const oikos = s.results.filter((x) => x.name.trim().toLowerCase().startsWith(praefix().toLowerCase())).length;
  return { suchen: s.count ?? s.results.length, oikosSuchen: oikos };
}

export async function zugangLoeschen(userId: string) {
  await prisma.immoMetricaZugang.deleteMany({ where: { userId } });
  await prisma.immoMetricaSuche.deleteMany({ where: { userId } });
  await prisma.marktAngebot.deleteMany({ where: { userId } });
  staende.delete(userId);
}

// ── Aufbereitung ────────────────────────────────────────────────────────────

/** Wohnflaeche, PLZ und Stadt aus Titel/Ort lesen ("MFH 6 Parteien, 320 m²", "47798 Krefeld"). */
export function marktDetails(titel: string, ort: string | null) {
  const qm = titel.match(/(\d{2,4}(?:[.,]\d+)?)\s*(?:m²|m2|qm|Quadratmeter)/i);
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

function gruppenAusAngebot(o: Angebot): string[] {
  if (o.real_estate_type === "apartmentbuy") return ["wohnung"];
  const mfh = (o.number_of_apartments ?? 0) >= 3 || /multi|mehrfamilien/i.test(o.house_type ?? "") || marktGruppen(o.title ?? "").includes("mfh");
  return [mfh ? "mfh" : "haus"];
}

function quelleUndLink(o: Angebot): { quelle: MarktQuelle; url: string } | null {
  const aktiv = o.platforms.filter((p) => p.active && p.url);
  const alle = aktiv.length ? aktiv : o.platforms.filter((p) => p.url);
  if (!alle.length) return null;
  const ka = alle.find((p) => /ebayka|kleinanzeigen/i.test(p.platform));
  if (ka && o.is_private !== false) return { quelle: "KLEINANZEIGEN", url: ka.url! };
  const is24 = alle.find((p) => /is24|immoscout/i.test(p.platform));
  return { quelle: "IMMOSCOUT24", url: (is24 ?? alle[0]!).url! };
}

async function speichern(userId: string, o: Angebot, suche: string): Promise<boolean> {
  if (o.fake || o.foreclosure || o.auction) return false; // Versteigerungen kommen aus dem ZVG-Katalog
  if (!/buy$/.test(o.real_estate_type) || !o.buying_price) return false;
  const q = quelleUndLink(o);
  if (!q) return false;
  const stadt = (o.address_raw.match(/\b\d{5}\s+([^,]+)/)?.[1] ?? "").trim() || null;
  const daten = {
    url: q.url.slice(0, 1500),
    titel: (o.title || "Angebot").slice(0, 400),
    preis: Math.round(o.buying_price),
    ort: o.address_raw.slice(0, 300) || null,
    plz: o.address_zipcode || null,
    stadt,
    wohnflaeche: o.living_space ? Math.round(o.living_space) : marktDetails(o.title ?? "", null).wohnflaeche,
    suche,
    eingang: new Date(o.reactivated_at ?? o.online_since),
    aktiv: !o.offline_since,
    daten: {
      gruppen: gruppenAusAngebot(o),
      zimmer: o.rooms, baujahr: o.construction_year, einheiten: o.number_of_apartments,
      privat: o.is_private, vermietet: o.rented_out, zustand: o.condition, energieklasse: o.energy_efficiency_class,
      preisQm: o.buying_price_per_sqm, marktpreisQm: o.market_buying_price_per_sqm,
      marktmieteQm: o.market_rent_per_sqm, ist_miete: o.buy_rent_cold,
      portale: o.platforms.filter((p) => p.active).map((p) => p.platform)
    }
  };
  const key = { userId_quelle_externeId: { userId, quelle: q.quelle, externeId: `im-${o.id}` } };
  const vorher = await prisma.marktAngebot.findUnique({ where: key, select: { id: true } });
  await prisma.marktAngebot.upsert({
    where: key,
    create: { userId, quelle: q.quelle, externeId: `im-${o.id}`, ...daten },
    update: daten
  });
  return !vorher;
}

// ── Abruf ───────────────────────────────────────────────────────────────────

export async function syncMarkt(userId: string): Promise<{ gelesen: number; neu: number; suchen: number }> {
  const st = stand(userId);
  if (st.laeuft) return { gelesen: 0, neu: 0, suchen: 0 };
  const z = await tokenFuer(userId);
  if (!z) throw new Error("Kein immoMetrica-Zugang hinterlegt");
  st.laeuft = true;
  st.am = new Date();
  st.limit.hidden = 0;
  try {
    const suchen: { id: number; name: string }[] = [];
    let url: string | null = "/searches/";
    while (url) {
      const s: Seite<{ id: number; name: string }> = await holen(z.token, url, st);
      suchen.push(...s.results);
      url = s.next;
    }
    const meine = suchen.filter((s) => s.name.trim().toLowerCase().startsWith(praefix().toLowerCase()));
    let gelesen = 0, neu = 0;
    for (const s of meine) {
      const alt = await prisma.immoMetricaSuche.findUnique({ where: { userId_searchId: { userId, searchId: s.id } } });
      let letzte = alt?.letzteOfferId ?? null;
      const erster = letzte == null;
      let seite: string | null = erster
        ? `/searches/${s.id}/results/?offer_id_gt=0&page=last`
        : `/searches/${s.id}/results/?offer_id_gt=${letzte}`;
      let n = 0;
      while (seite && n < MAX_SEITEN_JE_LAUF) {
        const r: Seite<Angebot> = await holen(z.token, seite, st);
        for (const o of r.results) {
          gelesen++;
          if (await speichern(userId, o, s.name)) neu++;
          if (letzte == null || o.id > letzte) letzte = o.id;
        }
        seite = erster ? null : r.next; // im ersten Lauf nur die neueste Seite
        n++;
      }
      await prisma.immoMetricaSuche.upsert({
        where: { userId_searchId: { userId, searchId: s.id } },
        create: { userId, searchId: s.id, name: s.name, letzteOfferId: letzte, abrufAm: new Date() },
        update: { name: s.name, letzteOfferId: letzte, abrufAm: new Date() }
      });
    }
    // Suchen, die in immoMetrica geloescht oder umbenannt wurden, nicht mehr anzeigen
    await prisma.immoMetricaSuche.deleteMany({ where: { userId, searchId: { notIn: meine.map((s) => s.id) } } });
    await prisma.marktAngebot.updateMany({
      where: { userId, aktiv: true, eingang: { lt: new Date(Date.now() - 60 * 86_400_000) } },
      data: { aktiv: false }
    });
    st.fehler = meine.length ? null : `In immoMetrica gibt es noch keine Suche, deren Name mit „${praefix()}“ beginnt.`;
    await prisma.immoMetricaZugang.updateMany({ where: { userId }, data: { letzterFehler: st.fehler, kontingent: st.limit } });
    return { gelesen, neu, suchen: meine.length };
  } catch (e) {
    st.fehler = fehlerText(e);
    await prisma.immoMetricaZugang.updateMany({ where: { userId }, data: { letzterFehler: st.fehler } }).catch(() => {});
    throw new Error(st.fehler);
  } finally {
    st.laeuft = false;
  }
}

async function alleMitZugang(): Promise<string[]> {
  const ids = new Set((await prisma.immoMetricaZugang.findMany({ select: { userId: true } })).map((z) => z.userId));
  if (envToken()) {
    const owner = (process.env.EIDOS_OWNER_ID || "").trim();
    if (owner) ids.add(owner);
    else (await prisma.user.findMany({ where: { isAdmin: true }, select: { id: true } })).forEach((u) => ids.add(u.id));
  }
  return [...ids];
}

export function startMarktScheduler(): void {
  if ((process.env.MARKT_SYNC || "").toLowerCase() === "off") return;
  const lauf = async () => {
    for (const userId of await alleMitZugang().catch(() => [] as string[])) {
      await syncMarkt(userId)
        .then((r) => { if (r.gelesen) console.log(`[markt] ${userId}: ${r.gelesen} Angebote aus ${r.suchen} Suchen, ${r.neu} neu`); })
        .catch((e) => console.error(`[markt] ${userId}: Abruf fehlgeschlagen:`, fehlerText(e)));
    }
  };
  setTimeout(() => void lauf(), 120_000);
  setInterval(() => void lauf(), 30 * 60 * 1000);
}

/** Stand je Quelle fuer die Reiter im Deal-Radar (immer geliefert; ohne Zugang mit eingerichtet=false). */
export async function marktStatus(userId: string) {
  const z = await tokenFuer(userId);
  const st = stand(userId);
  const gespeichert = await prisma.immoMetricaZugang.findUnique({ where: { userId } });
  const je = z ? await prisma.marktAngebot.groupBy({
    by: ["quelle"], where: { userId, aktiv: true }, _count: { _all: true }, _max: { eingang: true }
  }) : [];
  const m = new Map(je.map((x) => [x.quelle, x]));
  const suchen = z ? await prisma.immoMetricaSuche.findMany({ where: { userId }, orderBy: { name: "asc" } }) : [];
  return {
    eingerichtet: !!z,
    zugang: z?.herkunft ?? null,
    anbieter: "immoMetrica",
    praefix: praefix(),
    abrufAm: st.am?.toISOString() ?? null,
    abrufFehler: st.fehler ?? gespeichert?.letzterFehler ?? null,
    kontingent: st.limit.used != null ? st.limit : ((gespeichert?.kontingent as Kontingent | null) ?? null),
    suchen: suchen.map((s) => ({ name: s.name, abrufAm: s.abrufAm?.toISOString() ?? null })),
    quellen: Object.fromEntries(MARKT_QUELLEN.map((q) => [q, {
      aktiv: m.get(q)?._count._all ?? 0,
      letzterEingang: m.get(q)?._max.eingang?.toISOString() ?? null,
      letzteSuche: null,
      erkanntLetzteMail: null,
      mailsOhneTreffer: 0
    }]))
  };
}
