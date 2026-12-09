// Entfernungen zwischen Postleitzahlen (Luftlinie) fuer das Deal-Radar.
import { PLZ_GEO } from "./plzGeoDaten.js";

type Punkt = { lat: number; lng: number };

let tabelle: Map<string, Punkt> | null = null;
let praefix: Map<string, Punkt> | null = null;

function laden() {
  if (tabelle) return;
  tabelle = new Map();
  const summen = new Map<string, { lat: number; lng: number; n: number }>();
  for (const teil of PLZ_GEO.split(";")) {
    const plz = teil.slice(0, 5);
    const [lat, lng] = teil.slice(5).split(",").map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    tabelle.set(plz, { lat, lng });
    for (const n of [3, 2]) {
      const k = plz.slice(0, n);
      const s = summen.get(k) ?? { lat: 0, lng: 0, n: 0 };
      s.lat += lat;
      s.lng += lng;
      s.n++;
      summen.set(k, s);
    }
  }
  praefix = new Map([...summen].map(([k, s]) => [k, { lat: s.lat / s.n, lng: s.lng / s.n }]));
}

/** Mittelpunkt einer PLZ. Unbekannte PLZ (neu vergeben, Postfach) faellt auf den Bereich der ersten 3 bzw. 2 Ziffern zurueck. */
export function plzPunkt(plz: string | null | undefined): Punkt | null {
  if (!plz) return null;
  const p = plz.replace(/\D/g, "");
  if (p.length < 2) return null;
  laden();
  return tabelle!.get(p.padStart(5, "0").slice(0, 5)) ?? praefix!.get(p.slice(0, 3)) ?? praefix!.get(p.slice(0, 2)) ?? null;
}

export function plzBekannt(plz: string | null | undefined): boolean {
  if (!plz) return false;
  laden();
  return tabelle!.has(plz.replace(/\D/g, "").slice(0, 5));
}

/** Luftlinie in km (Haversine). */
export function entfernungKm(a: Punkt, b: Punkt): number {
  const r = 6371;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}
