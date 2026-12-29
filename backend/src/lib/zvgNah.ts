// Kommende Zwangsversteigerungen (Wohnimmobilien NRW, Termin in 14 bis 150 Tagen) nahe einer PLZ.
// Nur oeffentliche Angaben der Terminliste, bewusst ohne Strasse. Fuer Brief und Brief-Seite.
import { entfernungKm, plzPunkt } from "./geo.js";
import { prisma } from "./prisma.js";
import { objektArten } from "./zvg.js";

/** So viele Termine sind ohne Anmeldung zu sehen (Marco 29.12.2026: nur Koeder, den ganzen Katalog gibt es nach der Registrierung). */
export const VORSCHAU = 5;
const UMKREIS_KM = 60;
const ERSATZ_PLZ = "45127"; // Essen: Empfaenger ausserhalb von NRW sehen Termine aus der Mitte des Landes

async function laden() {
  const jetzt = Date.now();
  return prisma.zvgListing.findMany({
    where: {
      active: true, land: "nw",
      auctionDate: { gte: new Date(jetzt + 14 * 86_400_000), lte: new Date(jetzt + 150 * 86_400_000) }
    },
    select: { id: true, zvgId: true, court: true, objectType: true, plz: true, city: true, marketValue: true, auctionDate: true },
    take: 5000
  });
}

type Zeilen = Awaited<ReturnType<typeof laden>>;
let zwischenspeicher: { bis: number; rows: Zeilen } | null = null;

/** ersatz: liegt nichts im Umkreis, Termine rund um Essen liefern (nah = false). */
export async function zvgNah(plz: string, n: number, ersatz = false) {
  if (!zwischenspeicher || zwischenspeicher.bis < Date.now()) {
    zwischenspeicher = { bis: Date.now() + 10 * 60_000, rows: await laden() };
  }
  const rows = zwischenspeicher.rows;
  let erg = auswahl(rows, plz, n);
  const nah = erg.termine.length > 0 && !!plzPunkt(plz);
  if (!nah && ersatz) erg = auswahl(rows, ERSATZ_PLZ, n);
  return { ...erg, nah, katalogNrw: rows.length };
}

/**
 * Die Termine zu einem Brief: beim Versand (merken) festgehalten, danach immer dieselben. Nur vergangene oder
 * aufgehobene Termine werden durch die naechsten passenden ersetzt.
 */
export async function zvgZumBrief(token: string | null, plz: string, merken = false) {
  const aktuell = await zvgNah(plz, VORSCHAU, true);
  if (token && merken) {
    const listingIds = aktuell.termine.map((t) => t.id);
    await prisma.briefTermine.upsert({ where: { token }, create: { token, listingIds }, update: { listingIds } });
    return aktuell;
  }
  const fest = token ? await prisma.briefTermine.findUnique({ where: { token } }) : null;
  if (!fest) return aktuell;
  const rows = await prisma.zvgListing.findMany({
    where: { id: { in: fest.listingIds }, active: true, auctionDate: { gte: new Date() } },
    select: { id: true, zvgId: true, court: true, objectType: true, plz: true, city: true, marketValue: true, auctionDate: true }
  });
  const heim = plzPunkt(plz);
  const alt = fest.listingIds.flatMap((id) => rows.filter((r) => r.id === id)).map((r) => {
    const p = plzPunkt(r.plz);
    return zeile(r, heim && p ? entfernungKm(heim, p) : null);
  });
  const rest = alt.length < VORSCHAU
    ? (await zvgNah(plz, 2 * VORSCHAU, true)).termine.filter((t) => !fest.listingIds.includes(t.id)) : [];
  return { ...aktuell, termine: [...alt, ...rest].slice(0, VORSCHAU) };
}

function auswahl(rows: Zeilen, plz: string, n: number) {
  const heim = plzPunkt(plz);
  const kandidaten = rows
    .filter((r) => r.marketValue && r.marketValue >= 30_000 && r.plz && r.city)
    .map((r) => ({ r, art: objektArten(r.objectType) }))
    .filter((x) => x.art.gruppen.some((g) => g === "wohnung" || g === "mfh" || g === "haus"))
    .map((x) => {
      const p = plzPunkt(x.r.plz);
      return { ...x, km: heim && p ? entfernungKm(heim, p) : null };
    })
    .sort((a, b) => (a.km ?? 9999) - (b.km ?? 9999) || (a.r.auctionDate!.getTime() - b.r.auctionDate!.getTime()))
    .filter((k) => k.km == null || k.km <= UMKREIS_KM);
  // Moeglichst verschiedene Objektarten zeigen (nicht dreimal dieselbe Gruppe), naechste zuerst
  const gewaehlt: typeof kandidaten = [];
  const gruppen = new Set<string>();
  for (const k of kandidaten) {
    if (gewaehlt.length >= n) break;
    if (gruppen.has(k.art.haupt) && kandidaten.length > n * 3 && gewaehlt.length < n - 1) continue;
    gewaehlt.push(k);
    gruppen.add(k.art.haupt);
  }
  for (const k of kandidaten) { // auffuellen, falls die Vielfalt-Regel zu wenig gelassen hat
    if (gewaehlt.length >= n) break;
    if (!gewaehlt.includes(k)) gewaehlt.push(k);
  }
  return {
    gesamtImUmkreis: kandidaten.length,
    termine: gewaehlt.map((k) => zeile(k.r, k.km))
  };
}

function zeile(r: Zeilen[number], km: number | null) {
  return {
    id: r.id,
    zvgId: r.zvgId,
    objektart: r.objectType,
    plz: r.plz,
    ort: r.city,
    amtsgericht: r.court,
    verkehrswert: r.marketValue,
    termin: r.auctionDate,
    km: km != null ? Math.round(km) : null
  };
}
