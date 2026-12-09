// Deal-Radar (Marco 09.12.2026): die KI sucht nach den Vorlieben des Nutzers die besten Kandidaten
// aus dem bundesweiten Versteigerungskatalog.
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
};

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
    ohneTeilung: p.excludePartition ?? false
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
    ohneTeilung: gespeichert.ohneTeilung ?? false
  };
  const vollstaendig = wirksam.gebiet === "BUNDESWEIT"
    || (wirksam.gebiet === "LAENDER" ? wirksam.laender.length > 0 || wirksam.regionen.length > 0 : !!(wirksam.homePlz || wirksam.regionen.length));
  return { gespeichert, vorschlag, grundlage, wirksam, vollstaendig };
}

// ── Suchlauf ─────────────────────────────────────────────────────────────────

type Treffer = { e: KatalogEintrag; km: number | null; vorab: number; zuschlag: number };

function regionPasst(e: KatalogEintrag, regionen: string[]): boolean {
  if (!regionen.length) return false;
  const text = `${e.city ?? ""} ${e.address ?? ""} ${e.court} ${LAENDER[e.land]?.name ?? ""} ${LAENDER[e.land]?.kurz ?? ""}`.toLowerCase();
  return regionen.some((r) => {
    const t = r.trim().toLowerCase();
    if (!t) return false;
    if (/^\d{1,5}$/.test(t)) return !!e.plz && e.plz.startsWith(t);
    if (t === "nrw") return e.land === "nw";
    return text.includes(t);
  });
}

export function vorauswahl(alle: KatalogEintrag[], v: Vorlieben): { treffer: Treffer[]; nachFilter: number } {
  const jetzt = Date.now();
  const heim = plzPunkt(v.homePlz);
  const radius = v.radiusKm ?? 50;
  const treffer: Treffer[] = [];
  for (const e of alle) {
    if (!e.marketValue || !Number.isFinite(e.terminMs) || e.terminMs < jetzt + 2 * 86_400_000) continue;
    // Objektart: ohne Angabe nur Objekte mit Wohn-/Nutzflaeche
    const gruppen = e.gruppen as string[];
    if (v.arten.length ? !gruppen.some((g) => v.arten.includes(g)) : !gruppen.some((g) => ["mfh", "wohnung", "haus", "gewerbe"].includes(g))) continue;
    // Ort: je nach Gebiet Umkreis, Bundeslaender oder ganz Deutschland; zusaetzliche Regionen gelten immer mit
    let km: number | null = null;
    const p = plzPunkt(e.plz);
    if (heim && p) km = entfernungKm(heim, p);
    const ortOk = v.gebiet === "BUNDESWEIT"
      ? true
      : v.gebiet === "LAENDER"
        ? v.laender.includes(e.land)
        : km != null && km <= radius;
    if (!ortOk && !regionPasst(e, v.regionen)) continue;
    // Preis: erwarteter Zuschlag mit etwas Toleranz
    const zuschlag = e.marketValue * ZUSCHLAG_ANTEIL;
    if (v.minPreis != null && zuschlag < v.minPreis * 0.8) continue;
    if (v.maxPreis != null && zuschlag > v.maxPreis * 1.15) continue;

    // Vorab-Punkte 0..1
    // Naehe zaehlt auch ausserhalb des Umkreis-Modus, wenn ein Standort bekannt ist (Massstab dann 500 km)
    const massstab = v.gebiet === "UMKREIS" ? Math.max(radius, 1) : 500;
    const sEntf = km != null ? Math.max(0, 1 - km / massstab) : 0.5;
    let sPreis = 0.6;
    if (v.minPreis != null || v.maxPreis != null) {
      const lo = v.minPreis ?? 0, hi = v.maxPreis ?? lo * 3 + 100_000;
      const mitte = (lo + hi) / 2, halb = Math.max(1, (hi - lo) / 2);
      sPreis = Math.max(0, 1 - Math.abs(zuschlag - mitte) / (halb * 1.3));
    }
    const sArt = v.arten.length ? 1 : gruppen.includes("mfh") ? 0.8 : 0.6;
    const tage = (e.terminMs - jetzt) / 86_400_000;
    const sZeit = tage < 5 ? 0.3 : tage <= 60 ? 1 : 0.7;
    const sNeu = jetzt - e.createdAt.getTime() < 7 * 86_400_000 ? 1 : 0;
    let vorab = 0.32 * sEntf + 0.28 * sPreis + 0.2 * sArt + 0.15 * sZeit + 0.05 * sNeu;
    if (v.eigenkapital != null && v.eigenkapital < zuschlag * 0.3) vorab -= 0.1;
    treffer.push({ e, km, vorab: Math.max(0, Math.min(1, vorab)), zuschlag });
  }
  treffer.sort((a, b) => b.vorab - a.vorab || a.e.terminMs - b.e.terminMs);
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
  if (v.gebiet === "BUNDESWEIT") z.push(`Gebiet: ganz Deutschland${v.homePlz ? ` (Wohnort PLZ ${v.homePlz}, Naehe ist ein Plus)` : ""}`);
  else if (v.gebiet === "LAENDER") z.push(`Gebiet: ${v.laender.map((l) => LAENDER[l]?.name ?? l).join(", ")}${v.homePlz ? ` (Wohnort PLZ ${v.homePlz}, Naehe ist ein Plus)` : ""}`);
  else if (v.homePlz) z.push(`Standort: PLZ ${v.homePlz}, Umkreis ${v.radiusKm ?? 50} km`);
  if (v.regionen.length) z.push(`Regionen: ${v.regionen.join(", ")}`);
  if (v.minPreis != null || v.maxPreis != null) z.push(`Kaufpreis (erwarteter Zuschlag): ${v.minPreis ?? 0} bis ${v.maxPreis ?? "offen"} EUR`);
  z.push(`Objektarten: ${v.arten.length ? v.arten.join(", ") : "offen"}`);
  z.push(`Strategie: ${v.strategie === "FLIP" ? "Fix & Flip" : v.strategie === "HOLD" ? "Buy & Hold (vermieten)" : "Fix & Flip oder Buy & Hold"}`);
  if (v.sanierungsbudget != null) z.push(`Sanierungsbudget je Objekt: bis ${v.sanierungsbudget} EUR`);
  if (v.eigenkapital != null) z.push(`Eigenkapital: ${v.eigenkapital} EUR`);
  z.push(`Steuer: ${v.steuerModus === "GMBH" ? "ueber eine GmbH" : "privat"}`);
  return z.join("\n");
}

export function kandidatText(id: string, e: KatalogEintrag, km: number | null, d: DetailAuszug | null): string {
  const termin = e.auctionDate ? e.auctionDate.toISOString().slice(0, 10) : "offen";
  return [
    `[${id}] ${e.objectType}`,
    `Lage: ${e.address ?? e.city ?? "?"} (${LAENDER[e.land]?.name ?? e.land})${km != null ? `, ${Math.round(km)} km vom Standort` : ""}`,
    `Verkehrswert: ${e.marketValue ?? "?"} EUR; Termin ${termin}; Amtsgericht ${e.court}`,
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
};

export function kennzahlen(e: KatalogEintrag, ki: RadarKiKandidat, d: DetailAuszug | null, steuer: SteuerModus): Kennzahlen {
  const ein = standardEingaben({
    verkehrswert: e.marketValue ?? 0, land: e.land, wohnflaeche: d?.wohnflaeche ?? ki.wohnflaeche_qm,
    baujahr: d?.baujahr, verkaufQm: ki.verkaufspreis_qm_saniert, mieteQm: ki.miete_qm, sanierungQm: ki.sanierung_qm, steuerModus: steuer
  });
  const f = flip(ein);
  const h = hold(ein);
  return {
    gebot: f.a.gebot, wohnflaeche: ein.wohnflaeche, flipGewinn: f.gewinnNachSteuer, flipRenditeJahr: f.ekRenditeJahr,
    flipMarge: f.marge, holdBrutto: h.bruttoRendite, holdCashflowMonat: h.cashflowMonat,
    holdIrr: Number.isFinite(h.irr) ? h.irr : null, sanierung: f.a.sanierung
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

async function radarLauf(userId: string, v: Vorlieben) {
  const alle = await katalogEintraege();
  const { treffer, nachFilter } = vorauswahl(alle, v);
  const auswahl = treffer.slice(0, 18);

  // Bekanntmachungen lesen (3 gleichzeitig, je max. 15 s; vorhandene Auszuege wiederverwenden)
  const vorhanden = new Map(
    (await prisma.zvgSzenario.findMany({ where: { userId, zvgListingId: { in: auswahl.map((t) => t.e.id) } } }))
      .map((s) => [s.zvgListingId, s])
  );
  const details = new Map<string, DetailAuszug | null>();
  const warteschlange = [...auswahl];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let t = warteschlange.shift(); t; t = warteschlange.shift()) {
      const alt = vorhanden.get(t.e.id)?.detail as DetailAuszug | null | undefined;
      if (alt) { details.set(t.e.id, alt); continue; }
      const d = await mitZeitlimit(fetchZvgDetail(t.e.zvgId, t.e.land), 15_000);
      details.set(t.e.id, d ? detailAuszug(d) : null);
    }
  }));

  let kandidaten = auswahl.filter((t) => !(v.ohneTeilung && details.get(t.e.id)?.teilungsversteigerung));
  const ids = new Map(kandidaten.map((t, i) => [`k${i + 1}`, t]));

  let kiErgebnis: Map<string, RadarKiKandidat> = new Map();
  let hinweis = "";
  let kiFehler: string | null = null;
  if (kandidaten.length) {
    try {
      const r = await radarKiBewertung({
        vorlieben: vorliebenText(v),
        kandidaten: [...ids].map(([id, t]) => kandidatText(id, t.e, t.km, details.get(t.e.id) ?? null)).join("\n\n")
      });
      kiErgebnis = new Map(r.kandidaten.filter((k) => ids.has(k.id)).map((k) => [ids.get(k.id)!.e.id, k]));
      hinweis = r.hinweis;
    } catch (e) {
      kiFehler = fehlerText(e);
    }
  }

  const bewertet = kandidaten.map((t) => {
    const d = details.get(t.e.id) ?? null;
    const ki = kiErgebnis.get(t.e.id) ?? null;
    let kz: Kennzahlen | null = null;
    let score = Math.round(t.vorab * 100);
    if (ki && ki.strategie !== "KEINE" && ki.wohnflaeche_qm > 0) {
      kz = kennzahlen(t.e, ki, d, v.steuerModus);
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
      id: t.e.id, zvgId: t.e.zvgId, land: t.e.land, court: t.e.court, caseNumber: t.e.caseNumber,
      objectType: t.e.objectType, gruppe: t.e.haupt, address: t.e.address, plz: t.e.plz, city: t.e.city,
      marketValue: t.e.marketValue, auctionDate: t.e.auctionDate ? t.e.auctionDate.toISOString() : null,
      entfernungKm: t.km != null ? Math.round(t.km) : null,
      vorab: Math.round(t.vorab * 100),
      score: Math.max(0, Math.min(100, score)),
      detail: d, ki, kennzahlen: kz
    };
  });
  bewertet.sort((a, b) => b.score - a.score);

  // Schaetzungen je Termin merken, damit das Szenario-Studio sofort oeffnet
  for (const b of bewertet) {
    await prisma.zvgSzenario.upsert({
      where: { userId_zvgListingId: { userId, zvgListingId: b.id } },
      create: { userId, zvgListingId: b.id, ki: (b.ki ?? undefined) as object | undefined, detail: (b.detail ?? undefined) as object | undefined },
      update: { ...(b.ki ? { ki: b.ki as object } : {}), ...(b.detail ? { detail: b.detail as object } : {}) }
    });
  }

  const ergebnis = {
    stand: new Date().toISOString(),
    vorlieben: v,
    geprueft: { katalog: alle.length, nachFilter, gelesen: [...details.values()].filter(Boolean).length, bewertet: kiErgebnis.size },
    hinweis,
    kiFehler,
    kandidaten: bewertet
  };
  await prisma.dealRadar.update({ where: { userId }, data: { status: "fertig", fehler: null, ergebnis: ergebnis as object } });
}

// ── Einzelnes Szenario (Studio) ──────────────────────────────────────────────

/** Liefert Auszug + KI-Schaetzung fuer einen Termin; holt fehlendes nach (ein kleiner KI-Aufruf). */
export async function szenarioDaten(userId: string, listingId: string) {
  const z = await prisma.zvgListing.findUnique({ where: { id: listingId } });
  if (!z) return null;
  let s = await prisma.zvgSzenario.findUnique({ where: { userId_zvgListingId: { userId, zvgListingId: listingId } } });
  let detail = (s?.detail as DetailAuszug | null) ?? null;
  let ki = (s?.ki as RadarKiKandidat | null) ?? null;
  let kiFehler: string | null = null;
  const vl = await radarVorlieben(userId);
  const katalog = (await katalogEintraege()).find((e) => e.id === listingId);
  const heim = plzPunkt(vl.wirksam.homePlz);
  const p = plzPunkt(z.plz);
  const km = heim && p ? entfernungKm(heim, p) : null;

  if (!detail) {
    const d = await mitZeitlimit(fetchZvgDetail(z.zvgId, z.land), 15_000);
    detail = d ? detailAuszug(d) : null;
  }
  if (!ki && katalog) {
    try {
      const r = await radarKiBewertung({ vorlieben: vorliebenText(vl.wirksam), kandidaten: kandidatText("k1", katalog, km, detail) });
      ki = r.kandidaten.find((k) => k.id === "k1") ?? r.kandidaten[0] ?? null;
    } catch (e) {
      kiFehler = fehlerText(e);
    }
  }
  s = await prisma.zvgSzenario.upsert({
    where: { userId_zvgListingId: { userId, zvgListingId: listingId } },
    create: { userId, zvgListingId: listingId, ki: (ki ?? undefined) as object | undefined, detail: (detail ?? undefined) as object | undefined },
    update: { ...(ki ? { ki: ki as object } : {}), ...(detail ? { detail: detail as object } : {}) }
  });
  return {
    listing: {
      id: z.id, zvgId: z.zvgId, land: z.land, court: z.court, caseNumber: z.caseNumber, objectType: katalog?.objectType ?? z.objectType,
      address: katalog?.address ?? z.address, plz: z.plz, city: katalog?.city ?? z.city, marketValue: z.marketValue,
      auctionDate: z.auctionDate ? z.auctionDate.toISOString() : null, active: z.active
    },
    entfernungKm: km != null ? Math.round(km) : null,
    detail, ki, kiFehler,
    eingaben: s.eingaben ?? null,
    steuerModus: vl.wirksam.steuerModus,
    strategie: vl.wirksam.strategie,
    eigenkapital: vl.wirksam.eigenkapital
  };
}
