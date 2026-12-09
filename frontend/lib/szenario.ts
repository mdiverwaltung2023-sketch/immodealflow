// Szenario-Rechnung Fix & Flip / Buy & Hold fuer Zwangsversteigerungen (Deal-Radar, Marco 09.12.2026).
//
// ACHTUNG: Diese Datei existiert ZWEIMAL, identisch:
//   backend/src/lib/szenario.ts   (Kennzahlen auf den Kandidaten-Karten)
//   frontend/lib/szenario.ts      (Szenario-Studio mit Reglern)
// Aenderungen immer in beiden vornehmen. Keine Imports, reine Rechnung.
//
// Vereinfachungen (in der Oberflaeche benannt):
//  - Kaufnebenkosten Versteigerung: Grunderwerbsteuer des Landes + ca. 1 % Zuschlagsgebuehr/Grundbuch, keine Makler/Notar.
//  - Freier Kauf (Kleinanzeigen, ImmoScout24): Grunderwerbsteuer + ca. 2 % Notar/Grundbuch + ggf. Maklerprovision,
//    keine 4 %-Zinsen; "verkehrswert" ist dort der Angebotspreis, "gebotProzent" der verhandelte Kaufpreis in %.
//  - Das Bargebot ist ab Zuschlag mit 4 % p. a. zu verzinsen (§ 49 Abs. 2 ZVG), hier 8 Wochen bis zum Verteilungstermin.
//  - Sanierung wird als Herstellungs-/anschaffungsnaher Aufwand behandelt (Buy & Hold: in die AfA-Basis).
//  - Steuer privat: Grenzsteuersatz auf den Gewinn (Verkauf innerhalb von 10 Jahren, § 23 EStG);
//    GmbH: ca. 30 % auf Flip-Gewinne (gewerblich), ca. 15,8 % auf Vermietung (erweiterte Kuerzung).

export const GREST_SATZ: Record<string, number> = {
  bw: 0.05, by: 0.035, be: 0.06, br: 0.065, hb: 0.055, hh: 0.055, he: 0.06, mv: 0.06,
  ni: 0.05, nw: 0.065, rp: 0.05, sl: 0.065, sn: 0.055, st: 0.05, sh: 0.065, th: 0.05
};

export type SteuerModus = "PRIVAT" | "GMBH";

export type Kaufart = "ZVG" | "FREI";

export type Eingaben = {
  kaufart: Kaufart;            // Zwangsversteigerung oder freier Kauf
  makler: number;              // Kaeuferprovision als Anteil (freier Kauf), sonst 0
  verkehrswert: number;
  gebotProzent: number;        // Gebot in % vom Verkehrswert
  wohnflaeche: number;         // m²
  grest: number;               // Anteil, z. B. 0.065
  gerichtGrundbuch: number;    // Anteil, z. B. 0.01
  sanierungQm: number;         // €/m²
  sanierungPuffer: number;     // Anteil Reserve auf die Sanierung, z. B. 0.15
  ekQuote: number;             // Eigenkapital-Anteil an den Gesamtkosten
  zins: number;                // Bankzins p. a.
  tilgung: number;             // anfaengliche Tilgung p. a. (Buy & Hold)
  steuerModus: SteuerModus;
  grenzsteuersatz: number;     // privat, inkl. Soli, z. B. 0.443
  // Fix & Flip
  verkaufQm: number;           // Verkaufspreis saniert €/m²
  dauerMonate: number;         // Zuschlag bis Verkauf
  haltekostenQmMonat: number;  // Hausgeld/Grundsteuer/Versicherung/Leerstand je m² und Monat
  verkaufskosten: number;      // Anteil vom Verkaufspreis (Makler, Vermarktung)
  // Buy & Hold
  mieteQm: number;             // Kaltmiete €/m² nach Sanierung
  mietsteigerung: number;      // p. a.
  wertsteigerung: number;      // p. a.
  bewirtschaftung: number;     // nicht umlagefaehig + Mietausfall, Anteil der Jahreskaltmiete
  afaSatz: number;             // p. a.
  gebaeudeanteil: number;      // Anteil der Anschaffungskosten
  horizontJahre: number;
};

export const ZINS_49_ZVG = 0.04;
export const WOCHEN_BIS_VERTEILUNG = 8;

export function standardEingaben(p: {
  verkehrswert: number; land: string; wohnflaeche: number; baujahr?: number | null;
  verkaufQm?: number | null; mieteQm?: number | null; sanierungQm?: number | null;
  steuerModus?: SteuerModus | null; gebotProzent?: number | null; kaufart?: Kaufart; makler?: number;
}): Eingaben {
  const frei = p.kaufart === "FREI";
  const bj = p.baujahr ?? null;
  const afa = bj != null && bj >= 2023 ? 0.03 : bj != null && bj < 1925 ? 0.025 : 0.02;
  return {
    kaufart: frei ? "FREI" : "ZVG",
    makler: frei ? p.makler ?? 0 : 0,
    verkehrswert: p.verkehrswert,
    gebotProzent: p.gebotProzent ?? (frei ? 93 : 70),
    wohnflaeche: Math.max(10, Math.round(p.wohnflaeche || 0)),
    grest: GREST_SATZ[p.land] ?? 0.065,
    gerichtGrundbuch: frei ? 0.02 : 0.01,
    sanierungQm: Math.max(0, Math.round(p.sanierungQm ?? 400)),
    sanierungPuffer: 0.15,
    ekQuote: 0.3,
    zins: 0.04,
    tilgung: 0.02,
    steuerModus: p.steuerModus ?? "PRIVAT",
    grenzsteuersatz: 0.443,
    verkaufQm: Math.max(0, Math.round(p.verkaufQm ?? 0)),
    dauerMonate: 9,
    haltekostenQmMonat: 2.5,
    verkaufskosten: 0.03,
    mieteQm: Math.max(0, Math.round((p.mieteQm ?? 0) * 100) / 100),
    mietsteigerung: 0.02,
    wertsteigerung: 0.015,
    bewirtschaftung: 0.2,
    afaSatz: afa,
    gebaeudeanteil: 0.75,
    horizontJahre: 15
  };
}

// ── Gemeinsamer Ankauf ───────────────────────────────────────────────────────

export type Ankauf = {
  gebot: number;
  grest: number;
  gericht: number;           // ZVG: Zuschlag/Grundbuch, frei: Notar/Grundbuch
  makler: number;
  zinsen49: number;
  sanierung: number;
  gesamt: number;           // alles bis zum fertig sanierten Objekt
  sicherheitsleistung: number;
  ek: number;
  darlehen: number;
};

export function ankauf(e: Eingaben): Ankauf {
  const gebot = Math.round(e.verkehrswert * e.gebotProzent / 100);
  const grest = Math.round(gebot * e.grest);
  const gericht = Math.round(gebot * e.gerichtGrundbuch);
  const zvg = e.kaufart !== "FREI";
  const zinsen49 = zvg ? Math.round(gebot * ZINS_49_ZVG * (WOCHEN_BIS_VERTEILUNG / 52)) : 0;
  const makler = zvg ? 0 : Math.round(gebot * (e.makler || 0));
  const sanierung = Math.round(e.sanierungQm * e.wohnflaeche * (1 + e.sanierungPuffer));
  const gesamt = gebot + grest + gericht + makler + zinsen49 + sanierung;
  const ek = Math.round(gesamt * e.ekQuote);
  return {
    gebot, grest, gericht, makler, zinsen49, sanierung, gesamt,
    sicherheitsleistung: zvg ? Math.round(e.verkehrswert * 0.1) : 0, ek, darlehen: gesamt - ek
  };
}

// ── Fix & Flip ───────────────────────────────────────────────────────────────

export type Flip = {
  a: Ankauf;
  erloes: number;
  haltekosten: number;
  finanzierung: number;
  verkaufskosten: number;
  gewinnVorSteuer: number;
  steuer: number;
  gewinnNachSteuer: number;
  ekRendite: number;        // Gewinn nach Steuer / EK
  ekRenditeJahr: number;    // annualisiert
  marge: number;            // Gewinn vor Steuer / Erloes
  breakEvenQm: number;      // Verkaufspreis/m² fuer Gewinn 0
  maxGebotFuerMarge: number; // Gebot in € fuer 15 % Marge vor Steuer
};

export function flip(e: Eingaben): Flip {
  const a = ankauf(e);
  const erloes = Math.round(e.verkaufQm * e.wohnflaeche);
  const haltekosten = Math.round(e.haltekostenQmMonat * e.wohnflaeche * e.dauerMonate);
  // Darlehen laeuft im Schnitt ueber die Dauer; Sanierungsanteil wird nach und nach abgerufen (halber Zins darauf).
  const finanzierung = Math.round(Math.max(0, a.darlehen - a.sanierung * 0.5) * e.zins * (e.dauerMonate / 12));
  const verkaufskosten = Math.round(erloes * e.verkaufskosten);
  const gewinnVorSteuer = erloes - a.gesamt - haltekosten - finanzierung - verkaufskosten;
  const satz = e.steuerModus === "GMBH" ? 0.3 : e.grenzsteuersatz;
  const steuer = Math.max(0, Math.round(gewinnVorSteuer * satz));
  const gewinnNachSteuer = gewinnVorSteuer - steuer;
  const ekBasis = a.ek + haltekosten + finanzierung; // laufende Kosten traegt der Investor
  const ekRendite = ekBasis > 0 ? gewinnNachSteuer / ekBasis : 0;
  const jahre = Math.max(1, e.dauerMonate) / 12;
  const ekRenditeJahr = ekRendite > -1 ? Math.pow(1 + ekRendite, 1 / jahre) - 1 : -1;
  const fix = a.gesamt + haltekosten + finanzierung;
  const breakEvenQm = e.wohnflaeche > 0 ? Math.round(fix / (1 - e.verkaufskosten) / e.wohnflaeche) : 0;
  // Gebot fuer 15 % Marge: Kosten haengen linear vom Gebot ab -> direkt aufloesen
  const nk = e.grest + e.gerichtGrundbuch + (e.kaufart !== "FREI" ? ZINS_49_ZVG * (WOCHEN_BIS_VERTEILUNG / 52) : e.makler || 0);
  const proGebot = (1 + nk) * (1 + (1 - e.ekQuote) * e.zins * (e.dauerMonate / 12));
  const festOhneGebot = a.sanierung + haltekosten + Math.max(0, (1 - e.ekQuote) * a.sanierung - a.sanierung * 0.5) * e.zins * (e.dauerMonate / 12);
  const maxGebotFuerMarge = Math.max(0, Math.round((erloes * (1 - e.verkaufskosten - 0.15) - festOhneGebot) / proGebot));
  return {
    a, erloes, haltekosten, finanzierung, verkaufskosten, gewinnVorSteuer, steuer, gewinnNachSteuer,
    ekRendite, ekRenditeJahr, marge: erloes > 0 ? gewinnVorSteuer / erloes : 0, breakEvenQm, maxGebotFuerMarge
  };
}

/** Gewinn nach Steuer fuer Gebot % x Verkaufspreis-Abweichung. */
export function flipSensitivitaet(e: Eingaben, gebote: number[], abweichungen: number[]): number[][] {
  return gebote.map((g) => abweichungen.map((d) => flip({ ...e, gebotProzent: g, verkaufQm: e.verkaufQm * (1 + d) }).gewinnNachSteuer));
}

// ── Buy & Hold ───────────────────────────────────────────────────────────────

export type HoldJahr = {
  jahr: number;
  miete: number;
  bewirtschaftung: number;
  zins: number;
  tilgung: number;
  afa: number;
  cashflowVorSteuer: number;
  steuer: number;
  cashflowNachSteuer: number;
  restschuld: number;
  objektwert: number;
  ekImObjekt: number;
};

export type Hold = {
  a: Ankauf;
  jahre: HoldJahr[];
  jahresmiete: number;
  bruttoRendite: number;     // Jahreskaltmiete / Gesamtkosten
  nettoRendite: number;      // (Miete - Bewirtschaftung) / Gesamtkosten
  cashflowMonat: number;     // Jahr 1 nach Steuer
  cashflowMonatVorSteuer: number;
  rate: number;              // Annuitaet p. a.
  wertStart: number;         // Objektwert nach Sanierung
  verkaufswertEnde: number;
  steuerVerkauf: number;
  vermoegenEnde: number;     // Wert - Restschuld - Verkaufssteuer am Ende + Summe Cashflows
  irr: number;               // Eigenkapitalrendite p. a. ueber den Horizont
  faktor: number;            // Gesamtkosten / Jahresmiete
};

export function hold(e: Eingaben): Hold {
  const a = ankauf(e);
  const jahresmiete = e.mieteQm * e.wohnflaeche * 12;
  const rate = a.darlehen * (e.zins + e.tilgung);
  const afaBasis = a.gesamt * e.gebaeudeanteil;
  const afaJahr = afaBasis * e.afaSatz;
  const satz = e.steuerModus === "GMBH" ? 0.1583 : e.grenzsteuersatz;
  const wertStart = Math.max(e.verkaufQm * e.wohnflaeche, a.gesamt * 0.9);
  const jahre: HoldJahr[] = [];
  let schuld = a.darlehen;
  const fluesse: number[] = [-a.ek];
  let summeCf = 0;
  for (let j = 1; j <= e.horizontJahre; j++) {
    const miete = jahresmiete * Math.pow(1 + e.mietsteigerung, j - 1);
    const bew = miete * e.bewirtschaftung;
    const zins = schuld * e.zins;
    const tilg = Math.min(schuld, Math.max(0, rate - zins));
    schuld -= tilg;
    const afa = j <= 50 ? afaJahr : 0;
    const cfVor = miete - bew - zins - tilg;
    const zvE = miete - bew - zins - afa; // zu versteuerndes Ergebnis (Verlust mindert andere Einkuenfte)
    const steuer = zvE * satz;
    const cfNach = cfVor - steuer;
    const wert = wertStart * Math.pow(1 + e.wertsteigerung, j);
    summeCf += cfNach;
    jahre.push({
      jahr: j, miete, bewirtschaftung: bew, zins, tilgung: tilg, afa, cashflowVorSteuer: cfVor, steuer,
      cashflowNachSteuer: cfNach, restschuld: schuld, objektwert: wert, ekImObjekt: wert - schuld
    });
    fluesse.push(cfNach);
  }
  const letzt = jahre[jahre.length - 1];
  const verkaufswertEnde = letzt ? letzt.objektwert : wertStart;
  const buchwert = a.gesamt - afaJahr * e.horizontJahre;
  const gewinnVerkauf = verkaufswertEnde - buchwert;
  const steuerVerkauf = e.steuerModus === "GMBH"
    ? Math.max(0, gewinnVerkauf * 0.3)
    : e.horizontJahre > 10 ? 0 : Math.max(0, gewinnVerkauf * e.grenzsteuersatz);
  const rueckfluss = verkaufswertEnde - (letzt ? letzt.restschuld : a.darlehen) - steuerVerkauf;
  fluesse[fluesse.length - 1] += rueckfluss;
  const j1 = jahre[0];
  return {
    a, jahre, jahresmiete,
    bruttoRendite: a.gesamt > 0 ? jahresmiete / a.gesamt : 0,
    nettoRendite: a.gesamt > 0 ? (jahresmiete * (1 - e.bewirtschaftung)) / a.gesamt : 0,
    cashflowMonat: j1 ? j1.cashflowNachSteuer / 12 : 0,
    cashflowMonatVorSteuer: j1 ? j1.cashflowVorSteuer / 12 : 0,
    rate, wertStart, verkaufswertEnde, steuerVerkauf,
    vermoegenEnde: rueckfluss + summeCf,
    irr: irr(fluesse),
    faktor: jahresmiete > 0 ? a.gesamt / jahresmiete : 0
  };
}

/** Interner Zinsfuss per Bisektion (-99 % .. +500 %). */
export function irr(fluesse: number[]): number {
  const npv = (r: number) => fluesse.reduce((s, f, t) => s + f / Math.pow(1 + r, t), 0);
  let lo = -0.99, hi = 5;
  if (npv(lo) * npv(hi) > 0) return Number.NaN;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}
