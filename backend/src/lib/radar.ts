// Deal-Radar (Marco 09.12.2026): die KI sucht nach den Vorlieben des Nutzers die besten Kandidaten
// aus dem bundesweiten Versteigerungskatalog und – fuer das Konto mit gespeicherten Suchen – aus Kleinanzeigen
// (privat) und ImmoScout24 (lib/markt.ts). Jede Quelle wird gleich bewertet, aber mit ihrer eigenen Kaufart
// gerechnet: Versteigerung = Gebot auf den Verkehrswert, freier Kauf = verhandelter Angebotspreis.
//
// Ablauf (der Nutzer sieht davon nur das Ergebnis):
//   1. Vorlieben = Investor-Profil; was fehlt, wird aus den bisher uebernommenen Versteigerungen vorgeschlagen.
//   2. Harte Filter auf den Katalog (Umkreis/Region, Preisspanne, Objektart, Termin in >= 2 Tagen).
//   3. Vorab-Punktwertung (Entfernung, Preis, Art, Zeit bis Termin) -> die besten 18.
//   4. Fuer diese die Bekanntmachung lesen (Wohnflaeche, Baujahr, Teilungsversteigerung, Beschreibung).
//   5. EIN KI-Aufruf schaetzt Miete, Verkaufspreis saniert, Sanierung je m², Risiken, Eignung.
//   6. Mit den Schaetzungen werden Fix & Flip und Buy & Hold gerechnet (lib/szenario.ts) -> Gesamtwertung.
// Faellt die KI aus, gibt es die Vorauswahl ohne Schaetzungen (ehrlich gekennzeichnet).

import { prisma } from "./prisma.js";
import { fetchZvgDetail, katalogEintraege, LAENDER, type KatalogEintrag, type ZvgDetail, fehlerText } from "./zvg.js";
import { entfernungKm, plzBekannt, plzPunkt } from "./geo.js";
import { radarKiBewertung, type RadarKiKandidat } from "./claude.js";
import { flip, hold, standardEingaben, type SteuerModus } from "./szenario.js";
import { marktErlaubt, marktGruppen, QUELLE_NAME } from "./markt.js";

export type Strategie = "FLIP" | "HOLD" | "BEIDES";
export type Gebiet = "UMKREIS" | "LAENDER" | "BUNDESWEIT";
export type Vorlieben = {
  gebiet: Gebiet;              // Umkreis um homePlz, bestimmte Bundeslaender oder ganz Deutschland
  laender: string[];           // Portal-Kuerzel (nw, by, ...) bei gebiet LAENDER
  homePlz: string | null;
  radiusKm: number | null;
  regionen: string[];
  minPreis: number | null;     // erwarteter Zuschlag (ca. 70 % Verkehrswert)
  maxPreis: number | null;
  arten: string[];             // Katalog-Gruppen: mfh, wohnung, haus, gewerbe, grundstueck
  strategie: Strategie;
  sanierungsbudget: number | null;
  eigenkapital: number | null;
  steuerModus: SteuerModus;
  ohneTeilung: boolean;
  filter: Suchfilter[];        // Suchfilter, je Portal an- und abschaltbar (mind. einer; ohne gespeicherte = "Meine Suche" aus dem Profil)
};

// Suchfilter (Marco 10.12.2026): benannte Suchen (wo, was, bis welchem Preis), die der Nutzer je Portal an- und
// abschaltet. Ein Objekt ist Kandidat, wenn es EINEN im Portal aktiven Filter besteht. Leeres Feld = keine Grenze.
export type RegelSatz = {
  minWohnflaeche?: number | null;
  maxWohnflaeche?: number | null;
  maxEinsatz?: number | null;        // Kauf + Nebenkosten + Sanierung
  minGewinn?: number | null;         // Fix & Flip, vor Steuern
  maxEinsatzAnteil?: number | null;  // Einsatz in % des Verkaufspreises (z. B. 75)
  minVerkaufQm?: number | null;      // Verkaufspreis saniert je m²
  maxSanierungQm?: number | null;    // Sanierung je m²
};
export type Suchfilter = RegelSatz & {
  id: string;
  name: string;
  portale: ("ZVG" | "KLEINANZEIGEN" | "IMMOSCOUT24")[]; // wo der Filter eingeschaltet ist
  gebiet: Gebiet;
  laender: string[];
  homePlz: string | null;
  radiusKm: number | null;
  regionen: string[];
  arten: string[];
  minPreis: number | null;           // Kaufpreis (Gebot bzw. verhandelter Preis)
  maxPreis: number | null;
};
const REGEL_ZAHLEN = ["minWohnflaeche", "maxWohnflaeche", "maxEinsatz", "minGewinn", "maxEinsatzAnteil", "minVerkaufQm", "maxSanierungQm"] as const;
const FILTER_ARTEN = ["mfh", "wohnung", "haus", "gewerbe", "grundstueck"];
const PORTALE = ["ZVG", "KLEINANZEIGEN", "IMMOSCOUT24"] as const;

/** Beliebige Eingabe (Datenbank, Anfrage) in saubere Suchfilter wandeln. */
export function filterLesen(x: unknown): Suchfilter[] {
  const liste = (x && typeof x === "object" ? (x as { filter?: unknown }).filter : null);
  if (!Array.isArray(liste)) return [];
  const zahl = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null);
  const texte = (a: unknown, max: number) => (Array.isArray(a) ? a.filter((t): t is string => typeof t === "string" && !!t.trim()).map((t) => t.trim().slice(0, 80)).slice(0, max) : []);
  const aus: Suchfilter[] = [];
  for (const roh of liste.slice(0, 12)) {
    if (!roh || typeof roh !== "object") continue;
    const o = roh as Record<string, unknown>;
    const f: Suchfilter = {
      id: typeof o.id === "string" && o.id ? o.id.slice(0, 40) : `f${aus.length + 1}`,
      name: (typeof o.name === "string" && o.name.trim() ? o.name.trim() : `Suchfilter ${aus.length + 1}`).slice(0, 60),
      portale: PORTALE.filter((q) => Array.isArray(o.portale) && o.portale.includes(q)),
      gebiet: o.gebiet === "LAENDER" || o.gebiet === "BUNDESWEIT" ? o.gebiet : "UMKREIS",
      laender: texte(o.laender, 16).filter((l) => LAENDER[l]),
      homePlz: typeof o.homePlz === "string" && /^\d{5}$/.test(o.homePlz) && plzBekannt(o.homePlz) ? o.homePlz : null,
      radiusKm: zahl(o.radiusKm),
      regionen: texte(o.regionen, 40),
      arten: [...new Set(texte(o.arten, 5).filter((g) => FILTER_ARTEN.includes(g)))],
      minPreis: zahl(o.minPreis),
      maxPreis: zahl(o.maxPreis)
    };
    for (const k of REGEL_ZAHLEN) { const n = zahl(o[k]); if (n != null) f[k] = n; }
    if (aus.some((a) => a.id === f.id)) f.id = `${f.id}-${aus.length + 1}`;
    aus.push(f);
  }
  return aus;
}
const hatRechenRegel = (r: RegelSatz) => r.maxEinsatz != null || r.minGewinn != null || r.maxEinsatzAnteil != null || r.minVerkaufQm != null || r.maxSanierungQm != null;

const ASSET_ZU_GRUPPE: Record<string, string> = {
  MFH: "mfh", MIXED_USE: "mfh", APARTMENT: "wohnung", SINGLE_FAMILY: "haus", COMMERCIAL: "gewerbe", LAND: "grundstueck"
};
export const GRUPPE_ZU_ASSET: Record<string, string> = {
  mfh: "MFH", wohnung: "APARTMENT", haus: "SINGLE_FAMILY", gewerbe: "COMMERCIAL", grundstueck: "LAND"
};
const ZUSCHLAG_ANTEIL = 0.7;

// ── Vorlieben ────────────────────────────────────────────────────────────────

type Profil = Awaited<ReturnType<typeof prisma.investorProfile.findUnique>>;

function ausProfil(p: Profil): Partial<Vorlieben> {
  if (!p) return {};
  const arten = [...new Set((p.preferredAssetTypes ?? []).map((a) => ASSET_ZU_GRUPPE[a]).filter(Boolean))];
  return {
    gebiet: p.searchScope === "LAENDER" || p.searchScope === "BUNDESWEIT" || p.searchScope === "UMKREIS" ? p.searchScope : undefined,
    laender: (p.searchStates ?? []).filter((l) => LAENDER[l]),
    homePlz: p.homePlz ?? null,
    radiusKm: p.radiusKm ?? null,
    regionen: p.preferredRegions ?? [],
    minPreis: p.minTicketSize ?? null,
    maxPreis: p.maxTicketSize ?? null,
    arten,
    strategie: p.strategy === "FLIP" || p.strategy === "HOLD" || p.strategy === "BEIDES" ? p.strategy : undefined,
    sanierungsbudget: p.renovationBudget ?? null,
    eigenkapital: p.equity ?? null,
    steuerModus: p.taxMode === "GMBH" ? "GMBH" : p.taxMode === "PRIVAT" ? "PRIVAT" : undefined,
    ohneTeilung: p.excludePartition ?? false,
    filter: filterLesen((p as unknown as { radarRules?: unknown }).radarRules)
  };
}

/** Was Oikos aus dem Verhalten kennt: bisher uebernommene Versteigerungen (Orte, Preise, Arten). */
async function gelernt(userId: string): Promise<{ vorschlag: Partial<Vorlieben>; grundlage: number }> {
  const props = await prisma.property.findMany({
    where: { ownerId: userId, dealType: "AUCTION" },
    select: { title: true, location: true, price: true, auction: { select: { marketValue: true } } },
    orderBy: { createdAt: "desc" },
    take: 40
  });
  if (props.length === 0) return { vorschlag: {}, grundlage: 0 };
  const plzs = props.map((p) => p.location.match(/\b(\d{5})\b/)?.[1]).filter((x): x is string => !!x && plzBekannt(x));
  let homePlz: string | null = null;
  let radiusKm: number | null = null;
  if (plzs.length) {
    // Mittelpunkt = die PLZ mit der kleinsten Summe der Entfernungen zu allen anderen
    let best = Infinity;
    for (const a of plzs) {
      const pa = plzPunkt(a)!;
      const summe = plzs.reduce((s, b) => s + entfernungKm(pa, plzPunkt(b)!), 0);
      if (summe < best) { best = summe; homePlz = a; }
    }
    const pm = plzPunkt(homePlz)!;
    const weitest = Math.max(...plzs.map((b) => entfernungKm(pm, plzPunkt(b)!)));
    radiusKm = Math.min(150, Math.max(30, Math.ceil((weitest + 15) / 10) * 10));
  }
  const preise = props.map((p) => (p.auction?.marketValue ? p.auction.marketValue * ZUSCHLAG_ANTEIL : p.price)).filter((x) => x > 0);
  const arten = new Set<string>();
  for (const p of props) {
    if (/Mehrfamilien|Geschäftshaus/i.test(p.title)) arten.add("mfh");
    else if (/wohnung/i.test(p.title)) arten.add("wohnung");
    else if (/familienhaus|haushälfte|Reihenhaus/i.test(p.title)) arten.add("haus");
  }
  return {
    vorschlag: {
      homePlz, radiusKm,
      minPreis: preise.length ? Math.round((Math.min(...preise) * 0.6) / 10000) * 10000 : null,
      maxPreis: preise.length ? Math.round((Math.max(...preise) * 1.3) / 10000) * 10000 : null,
      arten: [...arten]
    },
    grundlage: props.length
  };
}

export async function radarVorlieben(userId: string) {
  const profil = await prisma.investorProfile.findUnique({ where: { userId } });
  const gespeichert = ausProfil(profil);
  const { vorschlag, grundlage } = await gelernt(userId);
  const nimm = <K extends keyof Vorlieben>(k: K, standard: Vorlieben[K]): Vorlieben[K] => {
    const g = gespeichert[k];
    const leer = g == null || (Array.isArray(g) && g.length === 0);
    if (!leer) return g as Vorlieben[K];
    const v = vorschlag[k];
    const vLeer = v == null || (Array.isArray(v) && v.length === 0);
    return vLeer ? standard : (v as Vorlieben[K]);
  };
  const wirksam: Vorlieben = {
    gebiet: nimm("gebiet", "UMKREIS"),
    laender: nimm("laender", []),
    homePlz: nimm("homePlz", null),
    radiusKm: nimm("radiusKm", 50),
    regionen: nimm("regionen", []),
    minPreis: nimm("minPreis", null),
    maxPreis: nimm("maxPreis", null),
    arten: nimm("arten", []),
    strategie: nimm("strategie", "BEIDES"),
    sanierungsbudget: nimm("sanierungsbudget", null),
    eigenkapital: nimm("eigenkapital", null),
    steuerModus: nimm("steuerModus", "PRIVAT"),
    ohneTeilung: gespeichert.ohneTeilung ?? false,
    filter: []
  };
  const sucheDa = wirksam.gebiet === "BUNDESWEIT"
    || (wirksam.gebiet === "LAENDER" ? wirksam.laender.length > 0 || wirksam.regionen.length > 0 : !!(wirksam.homePlz || wirksam.regionen.length));
  // Noch keine Suchfilter gespeichert: die bisherige Suche aus dem Profil ist der erste Filter, in allen Portalen an
  const eigene = gespeichert.filter ?? [];
  wirksam.filter = eigene.length ? eigene : [{
    id: "standard", name: "Meine Suche", portale: [...PORTALE], gebiet: wirksam.gebiet, laender: wirksam.laender, homePlz: wirksam.homePlz,
    radiusKm: wirksam.radiusKm, regionen: wirksam.regionen, arten: wirksam.arten, minPreis: wirksam.minPreis, maxPreis: wirksam.maxPreis
  }];
  const vollstaendig = eigene.length > 0 || sucheDa;
  return { gespeichert, vorschlag, grundlage, wirksam, vollstaendig, filterGespeichert: eigene.length > 0 };
}

// ── Suchlauf ─────────────────────────────────────────────────────────────────

export type Quelle = "ZVG" | "KLEINANZEIGEN" | "IMMOSCOUT24";

/** Ein Objekt aus irgendeiner Quelle, einheitlich beschrieben. */
export type RadarObjekt = {
  id: string;
  quelle: Quelle;
  titel: string;
  gruppen: string[];
  haupt: string;
  address: string | null;
  plz: string | null;
  city: string | null;
  land: string | null;         // Portal-Kuerzel (nur Versteigerung sicher bekannt)
  preisBasis: number;          // Verkehrswert bzw. Angebotspreis
  terminMs: number | null;     // nur Versteigerung
  eingangMs: number;           // wann neu im Katalog bzw. im Postfach
  // Versteigerung
  zvgId?: string; court?: string; caseNumber?: string | null; auctionDate?: Date | null;
  // Markt
  url?: string; wohnflaeche?: number | null; kontakt?: string | null;
};

const KAUF_ANTEIL: Record<Quelle, number> = { ZVG: ZUSCHLAG_ANTEIL, KLEINANZEIGEN: 0.93, IMMOSCOUT24: 0.95 };
// ImmoScout24 inseriert ueberwiegend ueber Makler; Kleinanzeigen-Suche ist auf "privat" gestellt
const MAKLER: Record<Quelle, number> = { ZVG: 0, KLEINANZEIGEN: 0, IMMOSCOUT24: 0.0357 };

function ausZvg(e: KatalogEintrag): RadarObjekt {
  return {
    id: e.id, quelle: "ZVG", titel: e.objectType, gruppen: e.gruppen, haupt: e.haupt, address: e.address, plz: e.plz,
    city: e.city, land: e.land, preisBasis: e.marketValue ?? 0, terminMs: Number.isFinite(e.terminMs) ? e.terminMs : null,
    eingangMs: e.createdAt.getTime(), zvgId: e.zvgId, court: e.court, caseNumber: e.caseNumber, auctionDate: e.auctionDate
  };
}

type MarktZeile = Awaited<ReturnType<typeof prisma.marktAngebot.findMany>>[number];
function ausMarkt(m: MarktZeile): RadarObjekt {
  const strukturiert = (m.daten as { gruppen?: string[] } | null)?.gruppen;
  const gruppen = strukturiert?.length ? strukturiert : marktGruppen(m.titel);
  return {
    id: m.id, quelle: m.quelle as Quelle, titel: m.titel, gruppen, haupt: gruppen[0] ?? "haus",
    address: m.ort, plz: m.plz, city: m.stadt, land: null, preisBasis: m.preis ?? 0, terminMs: null,
    eingangMs: m.eingang.getTime(), url: m.url, wohnflaeche: m.wohnflaeche, kontakt: m.kontakt
  };
}

type Treffer = { o: RadarObjekt; km: number | null; vorab: number; kaufpreis: number; filter: Suchfilter };

function regionPasst(o: RadarObjekt, regionen: string[]): boolean {
  if (!regionen.length) return false;
  const l = o.land ? LAENDER[o.land] : null;
  const text = `${o.city ?? ""} ${o.address ?? ""} ${o.court ?? ""} ${l?.name ?? ""} ${l?.kurz ?? ""}`.toLowerCase();
  return regionen.some((r) => {
    const t = r.trim().toLowerCase();
    if (!t) return false;
    if (/^\d{1,5}$/.test(t)) return !!o.plz && o.plz.startsWith(t);
    if (t === "nrw") return o.land === "nw" || (!o.land && !!o.plz && /^(32|33|4[0-8]|5[0-3]|57|59)/.test(o.plz));
    return text.includes(t);
  });
}

// PLZ-Bereiche je Land fuer Angebote ohne Landangabe (grob, Leitregionen der Post)
const PLZ_LAND: [RegExp, string][] = [
  [/^(0[1-4]|0[89])/, "sn"], [/^(06|39)/, "st"], [/^(07|98|99|36)/, "th"], [/^(1[0-4])/, "be"], [/^(1[5-6]|03)/, "br"],
  [/^(1[7-9]|23[0-9])/, "mv"], [/^(2[0-2])/, "hh"], [/^(2[4-5])/, "sh"], [/^28/, "hb"], [/^(19|2[6-9]|3[0-1]|3[7-8]|49)/, "ni"],
  [/^(32|33|4[0-8]|5[0-3]|57|59)/, "nw"], [/^(3[4-5]|6[0-5])/, "he"], [/^(5[4-6]|6[7-7])/, "rp"], [/^66/, "sl"],
  [/^(6[8-9]|7[0-9]|88|89)/, "bw"], [/^(8[0-7]|9[0-7])/, "by"]
];
function landAusPlz(plz: string | null): string | null {
  if (!plz) return null;
  return PLZ_LAND.find(([r]) => r.test(plz))?.[1] ?? null;
}

/** Besteht das Objekt diesen Suchfilter? Liefert die Vorab-Wertung oder null. */
function pruefe(o: RadarObjekt, v: Vorlieben, f: Suchfilter, jetzt: number): Treffer | null {
  const gruppen = o.gruppen;
  if (f.arten.length ? !gruppen.some((g) => f.arten.includes(g)) : !gruppen.some((g) => ["mfh", "wohnung", "haus", "gewerbe"].includes(g))) return null;
  const heim = plzPunkt(f.homePlz ?? v.homePlz);
  const radius = f.radiusKm ?? 50;
  let km: number | null = null;
  const p = plzPunkt(o.plz);
  if (heim && p) km = entfernungKm(heim, p);
  const land = o.land ?? landAusPlz(o.plz);
  const ortOk = f.gebiet === "BUNDESWEIT" ? true : f.gebiet === "LAENDER" ? !!land && f.laender.includes(land) : km != null && km <= radius;
  if (!ortOk && !regionPasst(o, f.regionen)) return null;
  const kaufpreis = o.preisBasis * KAUF_ANTEIL[o.quelle];
  if (f.minPreis != null && kaufpreis < f.minPreis) return null;
  if (f.maxPreis != null && kaufpreis > f.maxPreis) return null;
  if (o.wohnflaeche) {
    if (f.minWohnflaeche != null && o.wohnflaeche < f.minWohnflaeche) return null;
    if (f.maxWohnflaeche != null && o.wohnflaeche > f.maxWohnflaeche) return null;
  }

  const massstab = f.gebiet === "UMKREIS" ? Math.max(radius, 1) : 500;
  const sEntf = km != null ? Math.max(0, 1 - km / massstab) : 0.5;
  let sPreis = 0.6;
  if (f.minPreis != null || f.maxPreis != null) {
    const lo = f.minPreis ?? 0, hi = f.maxPreis ?? lo * 3 + 100_000;
    const mitte = (lo + hi) / 2, halb = Math.max(1, (hi - lo) / 2);
    sPreis = Math.max(0, 1 - Math.abs(kaufpreis - mitte) / (halb * 1.3));
  }
  const sArt = f.arten.length ? 1 : gruppen.includes("mfh") ? 0.8 : 0.6;
  let sZeit: number;
  if (o.quelle === "ZVG") {
    const tage = ((o.terminMs ?? 0) - jetzt) / 86_400_000;
    sZeit = tage < 5 ? 0.3 : tage <= 60 ? 1 : 0.7;
  } else {
    // Anzeigen: je frischer, desto besser (wer zuerst schreibt, kommt zuerst dran)
    const alt = (jetzt - o.eingangMs) / 86_400_000;
    sZeit = alt <= 3 ? 1 : alt <= 14 ? 0.8 : 0.5;
    if (o.kontakt === "gesendet") sZeit *= 0.8;
  }
  const sNeu = jetzt - o.eingangMs < 7 * 86_400_000 ? 1 : 0;
  let vorab = 0.32 * sEntf + 0.28 * sPreis + 0.2 * sArt + 0.15 * sZeit + 0.05 * sNeu;
  if (v.eigenkapital != null && v.eigenkapital < kaufpreis * 0.3) vorab -= 0.1;
  return { o: { ...o, land }, km, vorab: Math.max(0, Math.min(1, vorab)), kaufpreis, filter: f };
}

export function vorauswahl(alle: RadarObjekt[], v: Vorlieben): { treffer: Treffer[]; nachFilter: number } {
  const jetzt = Date.now();
  const treffer: Treffer[] = [];
  for (const o of alle) {
    if (o.quelle === "ZVG") {
      // Verkehrswerte unter 5.000 € sind Kleinstflaechen oder symbolische Werte (1,00 €) – keine Kandidaten
      if (o.preisBasis < 5000 || o.terminMs == null || o.terminMs < jetzt + 2 * 86_400_000) continue;
    } else if (o.preisBasis < 20_000) continue;
    // Nur die im Portal eingeschalteten Suchfilter zaehlen; es reicht, EINEN zu bestehen (der beste gewinnt)
    let best: Treffer | null = null;
    for (const f of v.filter) {
      if (!f.portale.includes(o.quelle)) continue;
      const t = pruefe(o, v, f, jetzt);
      if (t && (!best || t.vorab > best.vorab)) best = t;
    }
    if (best) treffer.push(best);
  }
  treffer.sort((a, b) => b.vorab - a.vorab || (a.o.terminMs ?? a.o.eingangMs) - (b.o.terminMs ?? b.o.eingangMs));
  return { treffer, nachFilter: treffer.length };
}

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

export function detailAuszug(d: ZvgDetail): DetailAuszug {
  return {
    wohnflaeche: d.wohnflaeche, grundstueck: d.grundstueck, baujahr: d.baujahr,
    teilungsversteigerung: d.teilungsversteigerung, art: d.art,
    gutachten: d.anhaenge.some((a) => /gutachten/i.test(`${a.art} ${a.name}`)),
    anhaenge: d.anhaenge.length,
    beschreibung: d.beschreibung ? d.beschreibung.slice(0, 1500) : null
  };
}

async function mitZeitlimit<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

export function vorliebenText(v: Vorlieben): string {
  const z: string[] = [];
  for (const f of v.filter.filter((x) => x.portale.length)) {
    const wo = f.gebiet === "BUNDESWEIT" ? "ganz Deutschland"
      : f.gebiet === "LAENDER" ? f.laender.map((l) => LAENDER[l]?.name ?? l).join(", ")
        : `Umkreis ${f.radiusKm ?? 50} km um PLZ ${f.homePlz ?? v.homePlz ?? "?"}`;
    z.push(`Suchfilter "${f.name}": ${wo}${f.regionen.length ? ` + ${f.regionen.join(", ")}` : ""}; Objektarten ${f.arten.length ? f.arten.join(", ") : "offen"}; Kaufpreis ${f.minPreis ?? 0} bis ${f.maxPreis ?? "offen"} EUR`);
  }
  if (v.homePlz) z.push(`Wohnort: PLZ ${v.homePlz} (Naehe ist ein Plus)`);
  z.push(`Strategie: ${v.strategie === "FLIP" ? "Fix & Flip" : v.strategie === "HOLD" ? "Buy & Hold (vermieten)" : "Fix & Flip oder Buy & Hold"}`);
  if (v.sanierungsbudget != null) z.push(`Sanierungsbudget je Objekt: bis ${v.sanierungsbudget} EUR`);
  if (v.eigenkapital != null) z.push(`Eigenkapital: ${v.eigenkapital} EUR`);
  z.push(`Steuer: ${v.steuerModus === "GMBH" ? "ueber eine GmbH" : "privat"}`);
  return z.join("\n");
}

export function kandidatText(id: string, o: RadarObjekt, km: number | null, d: DetailAuszug | null): string {
  const lage = `${o.address ?? o.city ?? "?"}${o.land ? ` (${LAENDER[o.land]?.name ?? o.land})` : ""}${km != null ? `, ${Math.round(km)} km vom Standort` : ""}`;
  if (o.quelle !== "ZVG") {
    const tage = Math.round((Date.now() - o.eingangMs) / 86_400_000);
    return [
      `[${id}] QUELLE ${QUELLE_NAME[o.quelle]} – Anzeigentitel: ${o.titel}`,
      `Lage: ${lage}`,
      `Angebotspreis: ${o.preisBasis} EUR (${o.quelle === "KLEINANZEIGEN" ? "Privatverkauf, ohne Makler, Preis verhandelbar" : "oft ueber Makler"}); seit ${tage} Tagen bekannt`,
      o.wohnflaeche ? `Wohnflaeche laut Titel: ${o.wohnflaeche} m²` : "Wohnflaeche nicht bekannt (nur Titel, Preis und Ort liegen vor)"
    ].join("\n");
  }
  const termin = o.auctionDate ? o.auctionDate.toISOString().slice(0, 10) : "offen";
  return [
    `[${id}] QUELLE Zwangsversteigerung – ${o.titel}`,
    `Lage: ${lage}`,
    `Verkehrswert: ${o.preisBasis} EUR; Termin ${termin}; Amtsgericht ${o.court ?? "?"}`,
    d ? `Wohnflaeche: ${d.wohnflaeche ?? "nicht angegeben"} m²; Grundstueck: ${d.grundstueck ?? "?"} m²; Baujahr: ${d.baujahr ?? "?"}; ${d.teilungsversteigerung ? "TEILUNGSVERSTEIGERUNG" : d.art ?? ""}` : "Bekanntmachung nicht gelesen",
    d?.beschreibung ? `Beschreibung: ${d.beschreibung.replace(/\s+/g, " ").slice(0, 500)}` : ""
  ].filter(Boolean).join("\n");
}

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
  einsatz?: number;             // Kauf + Nebenkosten + Sanierung (seit 10.12.2026)
  erloes?: number;              // Verkaufserloes Fix & Flip
  flipGewinnVorSteuer?: number;
};

/** Verstoesst ein bewerteter Kandidat gegen eine feste Regel? Text = Grund, null = besteht. */
export function regelVerstoss(r: RegelSatz, wf: number | null, ki: RadarKiKandidat | null, kz: Kennzahlen | null): string | null {
  if (wf != null && wf > 0) {
    if (r.minWohnflaeche != null && wf < r.minWohnflaeche) return "Wohnfläche zu klein";
    if (r.maxWohnflaeche != null && wf > r.maxWohnflaeche) return "Wohnfläche zu groß";
  }
  if (!ki) return null; // ohne KI-Schaetzung nicht pruefbar – Liste ist dann ohnehin als ungeprueft gekennzeichnet
  if (r.minVerkaufQm != null && ki.verkaufspreis_qm_saniert < r.minVerkaufQm) return "Verkaufspreis je m² zu niedrig";
  if (r.maxSanierungQm != null && ki.sanierung_qm > r.maxSanierungQm) return "Sanierung je m² zu hoch";
  if (!kz) return hatRechenRegel(r) ? "nicht rechenbar" : null;
  if (r.maxEinsatz != null && kz.einsatz != null && kz.einsatz > r.maxEinsatz) return "Einsatz zu hoch";
  if (r.minGewinn != null && kz.flipGewinnVorSteuer != null && kz.flipGewinnVorSteuer < r.minGewinn) return "Gewinn zu klein";
  if (r.maxEinsatzAnteil != null && kz.einsatz != null && kz.erloes && kz.einsatz / kz.erloes > r.maxEinsatzAnteil / 100) return "Einsatz zu hoch im Verhältnis zum Verkaufspreis";
  return null;
}

export function eingabenFuer(o: RadarObjekt, ki: RadarKiKandidat | null, d: DetailAuszug | null, steuer: SteuerModus) {
  const land = o.land ?? landAusPlz(o.plz) ?? "nw";
  const wf = d?.wohnflaeche ?? o.wohnflaeche ?? ki?.wohnflaeche_qm ?? 80;
  return standardEingaben({
    verkehrswert: o.preisBasis, land, wohnflaeche: wf, baujahr: d?.baujahr,
    verkaufQm: ki?.verkaufspreis_qm_saniert ?? (wf > 0 ? (o.preisBasis / wf) * 1.2 : 0),
    mieteQm: ki?.miete_qm ?? 8, sanierungQm: ki?.sanierung_qm ?? 400, steuerModus: steuer,
    kaufart: o.quelle === "ZVG" ? "ZVG" : "FREI", makler: MAKLER[o.quelle],
    gebotProzent: Math.round(KAUF_ANTEIL[o.quelle] * 100)
  });
}

export function kennzahlen(o: RadarObjekt, ki: RadarKiKandidat, d: DetailAuszug | null, steuer: SteuerModus): Kennzahlen {
  const ein = eingabenFuer(o, ki, d, steuer);
  const f = flip(ein);
  const h = hold(ein);
  return {
    gebot: f.a.gebot, wohnflaeche: ein.wohnflaeche, flipGewinn: f.gewinnNachSteuer, flipRenditeJahr: f.ekRenditeJahr,
    flipMarge: f.marge, holdBrutto: h.bruttoRendite, holdCashflowMonat: h.cashflowMonat,
    holdIrr: Number.isFinite(h.irr) ? h.irr : null, sanierung: f.a.sanierung,
    einsatz: f.a.gesamt, erloes: f.erloes, flipGewinnVorSteuer: f.gewinnVorSteuer
  };
}

const laufend = new Set<string>();

/** Startet den Suchlauf im Hintergrund. Ergebnis landet in DealRadar. */
export async function radarStarten(userId: string): Promise<{ gestartet: boolean; grund?: string }> {
  if (laufend.has(userId)) return { gestartet: false, grund: "läuft bereits" };
  const vl = await radarVorlieben(userId);
  if (!vl.vollstaendig) return { gestartet: false, grund: "vorlieben" };
  laufend.add(userId);
  await prisma.dealRadar.upsert({
    where: { userId },
    create: { userId, status: "laeuft" },
    update: { status: "laeuft", fehler: null }
  });
  void radarLauf(userId, vl.wirksam)
    .catch(async (e) => {
      await prisma.dealRadar.update({ where: { userId }, data: { status: "fehler", fehler: fehlerText(e).slice(0, 500) } }).catch(() => {});
    })
    .finally(() => laufend.delete(userId));
  return { gestartet: true };
}

export function radarLaeuft(userId: string): boolean {
  return laufend.has(userId);
}

async function marktObjekte(userId: string): Promise<RadarObjekt[]> {
  if (!(await marktErlaubt(userId))) return [];
  const rows = await prisma.marktAngebot.findMany({ where: { userId, aktiv: true }, orderBy: { eingang: "desc" }, take: 2000 });
  return rows.map(ausMarkt);
}

async function radarLauf(userId: string, v: Vorlieben) {
  const zvg = (await katalogEintraege()).map(ausZvg);
  const markt = await marktObjekte(userId);
  const a = vorauswahl(zvg, v);
  const b = vorauswahl(markt, v);
  // Je Quelle ein eigenes Kontingent, damit Anzeigen nicht von Versteigerungen verdraengt werden (und umgekehrt)
  // Rechnen feste Regeln mit (Einsatz, Gewinn ...), fallen nach der Bewertung Kandidaten weg -> etwas mehr pruefen
  const mehr = v.filter.some((f) => f.portale.length && hatRechenRegel(f)) ? 6 : 0;
  const marktAuswahl = b.treffer.slice(0, 12 + mehr);
  const auswahl = [...a.treffer.slice(0, (markt.length ? 14 : 18) + mehr), ...marktAuswahl];

  // Bekanntmachungen (nur Versteigerungen) lesen: 3 gleichzeitig, je max. 15 s; vorhandene Auszuege wiederverwenden
  const vorhanden = new Map(
    (await prisma.zvgSzenario.findMany({ where: { userId, zvgListingId: { in: auswahl.map((t) => t.o.id) } } }))
      .map((s) => [s.zvgListingId, s])
  );
  const details = new Map<string, DetailAuszug | null>();
  const warteschlange = auswahl.filter((t) => t.o.quelle === "ZVG");
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let t = warteschlange.shift(); t; t = warteschlange.shift()) {
      const alt = vorhanden.get(t.o.id)?.detail as DetailAuszug | null | undefined;
      if (alt) { details.set(t.o.id, alt); continue; }
      const d = await mitZeitlimit(fetchZvgDetail(t.o.zvgId!, t.o.land ?? "nw"), 15_000);
      details.set(t.o.id, d ? detailAuszug(d) : null);
    }
  }));

  const kandidaten = auswahl.filter((t) => !(v.ohneTeilung && details.get(t.o.id)?.teilungsversteigerung));
  const ids = new Map(kandidaten.map((t, i) => [`k${i + 1}`, t]));

  let kiErgebnis: Map<string, RadarKiKandidat> = new Map();
  let hinweis = "";
  let kiFehler: string | null = null;
  if (kandidaten.length) {
    try {
      const r = await radarKiBewertung({
        vorlieben: vorliebenText(v),
        kandidaten: [...ids].map(([id, t]) => kandidatText(id, t.o, t.km, details.get(t.o.id) ?? null)).join("\n\n")
      });
      kiErgebnis = new Map(r.kandidaten.filter((k) => ids.has(k.id)).map((k) => [ids.get(k.id)!.o.id, k]));
      hinweis = r.hinweis;
    } catch (e) {
      kiFehler = fehlerText(e);
    }
  }

  const bewertetAlle = kandidaten.map((t) => {
    const o = t.o;
    const d = details.get(o.id) ?? null;
    const ki = kiErgebnis.get(o.id) ?? null;
    let kz: Kennzahlen | null = null;
    let score = Math.round(t.vorab * 100);
    if (ki && ki.strategie !== "KEINE" && ki.wohnflaeche_qm > 0) {
      kz = kennzahlen(o, ki, d, v.steuerModus);
      const flipS = Math.max(0, Math.min(1, kz.flipMarge / 0.25));
      const holdS = Math.max(0, Math.min(1, (kz.holdBrutto - 0.04) / 0.06));
      const rech = v.strategie === "FLIP" ? flipS : v.strategie === "HOLD" ? holdS : Math.max(flipS, holdS);
      let budget = 1;
      if (v.sanierungsbudget != null && kz.sanierung > v.sanierungsbudget) budget = 0.7;
      score = Math.round((0.45 * ki.eignung + 35 * rech + 20 * t.vorab) * budget);
    } else if (ki) {
      score = Math.round(ki.eignung * 0.5);
    }
    if (d?.teilungsversteigerung) score -= 5;
    return {
      id: o.id, quelle: o.quelle, zvgId: o.zvgId ?? null, land: o.land ?? "", court: o.court ?? "", caseNumber: o.caseNumber ?? null,
      objectType: o.titel, gruppe: o.haupt, address: o.address, plz: o.plz, city: o.city,
      marketValue: o.preisBasis || null, auctionDate: o.auctionDate ? o.auctionDate.toISOString() : null,
      url: o.url ?? null, eingang: new Date(o.eingangMs).toISOString(), kontakt: o.kontakt ?? null,
      entfernungKm: t.km != null ? Math.round(t.km) : null,
      vorab: Math.round(t.vorab * 100),
      score: Math.max(0, Math.min(100, score)),
      filter: t.filter.name,
      detail: d, ki, kennzahlen: kz
    };
  });
  // Rechen-Bedingungen des Suchfilters anwenden; wie viele dadurch wegfallen, sieht der Nutzer in der Uebersicht
  const aussortiert: Record<Quelle, number> = { ZVG: 0, KLEINANZEIGEN: 0, IMMOSCOUT24: 0 };
  const trefferVon = new Map(kandidaten.map((t) => [t.o.id, t]));
  const bewertet = bewertetAlle.filter((k) => {
    const t = trefferVon.get(k.id)!;
    const wf = k.detail?.wohnflaeche ?? t.o.wohnflaeche ?? k.ki?.wohnflaeche_qm ?? null;
    if (!regelVerstoss(t.filter, wf, k.ki, k.kennzahlen)) return true;
    aussortiert[k.quelle]++;
    return false;
  });
  bewertet.sort((x, y) => y.score - x.score);

  for (const k of bewertetAlle) {
    await prisma.zvgSzenario.upsert({
      where: { userId_zvgListingId: { userId, zvgListingId: k.id } },
      create: { userId, zvgListingId: k.id, ki: (k.ki ?? undefined) as object | undefined, detail: (k.detail ?? undefined) as object | undefined },
      update: { ...(k.ki ? { ki: k.ki as object } : {}), ...(k.detail ? { detail: k.detail as object } : {}) }
    });
  }

  const ergebnis = {
    stand: new Date().toISOString(),
    vorlieben: v,
    geprueft: {
      katalog: zvg.length + markt.length, nachFilter: a.nachFilter + b.nachFilter,
      gelesen: [...details.values()].filter(Boolean).length + marktAuswahl.length, bewertet: kiErgebnis.size
    },
    jeQuelle: {
      ZVG: { katalog: zvg.length, nachFilter: a.nachFilter, regeln: aussortiert.ZVG },
      KLEINANZEIGEN: { katalog: markt.filter((m) => m.quelle === "KLEINANZEIGEN").length, nachFilter: b.treffer.filter((t) => t.o.quelle === "KLEINANZEIGEN").length, regeln: aussortiert.KLEINANZEIGEN },
      IMMOSCOUT24: { katalog: markt.filter((m) => m.quelle === "IMMOSCOUT24").length, nachFilter: b.treffer.filter((t) => t.o.quelle === "IMMOSCOUT24").length, regeln: aussortiert.IMMOSCOUT24 }
    },
    hinweis,
    kiFehler,
    kandidaten: bewertet
  };
  await prisma.dealRadar.update({ where: { userId }, data: { status: "fertig", fehler: null, ergebnis: ergebnis as object } });
}

// ── Einzelnes Szenario (Studio) ──────────────────────────────────────────────

/** Liefert Auszug + KI-Schaetzung fuer einen Termin oder ein Angebot; holt fehlendes nach (ein kleiner KI-Aufruf). */
export async function szenarioDaten(userId: string, objektId: string) {
  let o: RadarObjekt | null = null;
  let aktiv = true;
  const z = await prisma.zvgListing.findUnique({ where: { id: objektId } });
  if (z) {
    const katalog = (await katalogEintraege()).find((e) => e.id === objektId);
    aktiv = z.active;
    o = katalog ? ausZvg(katalog) : {
      id: z.id, quelle: "ZVG", titel: z.objectType, gruppen: [], haupt: "haus", address: z.address, plz: z.plz, city: z.city,
      land: z.land, preisBasis: z.marketValue ?? 0, terminMs: z.auctionDate?.getTime() ?? null, eingangMs: z.createdAt.getTime(),
      zvgId: z.zvgId, court: z.court, caseNumber: z.caseNumber, auctionDate: z.auctionDate
    };
  } else {
    if (!(await marktErlaubt(userId))) return null;
    const m = await prisma.marktAngebot.findUnique({ where: { id: objektId } });
    if (!m || m.userId !== userId) return null;
    aktiv = m.aktiv;
    o = ausMarkt(m);
    o.land = landAusPlz(o.plz);
  }

  let s = await prisma.zvgSzenario.findUnique({ where: { userId_zvgListingId: { userId, zvgListingId: objektId } } });
  let detail = (s?.detail as DetailAuszug | null) ?? null;
  let ki = (s?.ki as RadarKiKandidat | null) ?? null;
  let kiFehler: string | null = null;
  const vl = await radarVorlieben(userId);
  const heim = plzPunkt(vl.wirksam.homePlz);
  const p = plzPunkt(o.plz);
  const km = heim && p ? entfernungKm(heim, p) : null;

  if (!detail && o.quelle === "ZVG" && o.zvgId) {
    const d = await mitZeitlimit(fetchZvgDetail(o.zvgId, o.land ?? "nw"), 15_000);
    detail = d ? detailAuszug(d) : null;
  }
  if (!ki) {
    try {
      const r = await radarKiBewertung({ vorlieben: vorliebenText(vl.wirksam), kandidaten: kandidatText("k1", o, km, detail) });
      ki = r.kandidaten.find((k) => k.id === "k1") ?? r.kandidaten[0] ?? null;
    } catch (e) {
      kiFehler = fehlerText(e);
    }
  }
  s = await prisma.zvgSzenario.upsert({
    where: { userId_zvgListingId: { userId, zvgListingId: objektId } },
    create: { userId, zvgListingId: objektId, ki: (ki ?? undefined) as object | undefined, detail: (detail ?? undefined) as object | undefined },
    update: { ...(ki ? { ki: ki as object } : {}), ...(detail ? { detail: detail as object } : {}) }
  });
  return {
    listing: {
      id: o.id, quelle: o.quelle, zvgId: o.zvgId ?? null, land: o.land ?? "", court: o.court ?? "", caseNumber: o.caseNumber ?? null,
      objectType: o.titel, address: o.address, plz: o.plz, city: o.city, marketValue: o.preisBasis || null,
      auctionDate: o.auctionDate ? o.auctionDate.toISOString() : null, active: aktiv,
      url: o.url ?? null, eingang: new Date(o.eingangMs).toISOString(), kontakt: o.kontakt ?? null,
      wohnflaecheTitel: o.wohnflaeche ?? null
    },
    standard: eingabenFuer(o, ki, detail, vl.wirksam.steuerModus),
    entfernungKm: km != null ? Math.round(km) : null,
    detail, ki, kiFehler,
    eingaben: s.eingaben ?? null,
    steuerModus: vl.wirksam.steuerModus,
    strategie: vl.wirksam.strategie,
    eigenkapital: vl.wirksam.eigenkapital
  };
}

// ── Beobachten (Marco 09.12.2026) ────────────────────────────────────────────
// Alles, was das Radar zu einem Objekt weiss, fuer die Uebernahme in die eigenen Deals.

const ZUSTAND_ZU_CONDITION = { gut: "MAINTAINED", mittel: "MAINTAINED", schlecht: "NEEDS_RENOVATION" } as const;

function eurText(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
}

export async function radarAnreicherung(userId: string, quelleId: string) {
  const r = await prisma.dealRadar.findUnique({ where: { userId } });
  const kandidaten = ((r?.ergebnis as { kandidaten?: { id: string; score?: number; ki?: RadarKiKandidat | null; kennzahlen?: Kennzahlen | null }[] } | null)?.kandidaten) ?? [];
  const k = kandidaten.find((x) => x.id === quelleId) ?? null;
  const s = await prisma.zvgSzenario.findUnique({ where: { userId_zvgListingId: { userId, zvgListingId: quelleId } } });
  const ki = (k?.ki ?? (s?.ki as RadarKiKandidat | null) ?? null) as RadarKiKandidat | null;
  const kz = (k?.kennzahlen ?? null) as Kennzahlen | null;
  const zeilen: string[] = ["Aus dem Deal-Radar beobachtet" + (k?.score != null ? ` (Passung ${k.score}/100)` : "") + "."];
  if (ki) {
    zeilen.push(`KI-Schätzung: Kaltmiete ${ki.miete_qm} €/m², Verkaufspreis saniert ${ki.verkaufspreis_qm_saniert} €/m², Sanierung ${ki.sanierung_qm} €/m², Wohnfläche ${ki.wohnflaeche_qm} m²${ki.wohnflaeche_geschaetzt ? " (geschätzt)" : ""}, Zustand ${ki.zustand}, Lage ${ki.lage}.`);
    if (ki.strategie && ki.strategie !== "KEINE") zeilen.push(`KI-Empfehlung: ${ki.strategie === "FLIP" ? "Fix & Flip" : ki.strategie === "HOLD" ? "Buy & Hold" : "Fix & Flip oder Buy & Hold"}.`);
  }
  if (kz) {
    zeilen.push(`Kennzahlen: Kaufpreis/Gebot ${eurText(kz.gebot)}, Sanierung ${eurText(kz.sanierung)}; Fix & Flip ${eurText(kz.flipGewinn)} Gewinn (${(kz.flipRenditeJahr * 100).toFixed(0)} % p. a. aufs EK); Buy & Hold ${(kz.holdBrutto * 100).toFixed(1)} % brutto, ${kz.holdCashflowMonat >= 0 ? "+" : ""}${eurText(kz.holdCashflowMonat)}/Monat nach Steuern.`);
  }
  if (ki?.risiken?.length) zeilen.push(`Risiken: ${ki.risiken.join("; ")}.`);
  if (ki?.begruendung) zeilen.push(ki.begruendung);
  return {
    ki, kz,
    notiz: zeilen.join("\n"),
    condition: ki && ki.zustand !== "unbekannt" ? ZUSTAND_ZU_CONDITION[ki.zustand] : null
  };
}

/** Welche Radar-Objekte hat der Nutzer schon beobachtet? radarQuelleId -> Property-ID (plus alte ZVG-Uebernahmen). */
export async function radarBeobachtet(userId: string, ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {};
  const props = await prisma.property.findMany({ where: { ownerId: userId, radarQuelleId: { in: ids } }, select: { id: true, radarQuelleId: true } });
  const map: Record<string, string> = Object.fromEntries(props.map((p) => [p.radarQuelleId!, p.id]));
  const offen = ids.filter((i) => !map[i]);
  if (offen.length) {
    const zvg = await prisma.zvgListing.findMany({ where: { id: { in: offen } }, select: { id: true, detailUrl: true } });
    if (zvg.length) {
      const alt = await prisma.property.findMany({
        where: { ownerId: userId, auction: { is: { sourceUrl: { in: zvg.map((z) => z.detailUrl) } } } },
        select: { id: true, auction: { select: { sourceUrl: true } } }
      });
      for (const z of zvg) {
        const p = alt.find((a) => a.auction?.sourceUrl === z.detailUrl);
        if (p) map[z.id] = p.id;
      }
    }
  }
  return map;
}
