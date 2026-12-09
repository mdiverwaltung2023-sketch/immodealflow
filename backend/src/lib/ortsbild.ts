// Ortsfoto als Ersatz, wenn es keine Strassenansicht gibt (Marco 09.12.2026).
//
// Reihenfolge: Stadtteil, dann Stadt/Gemeinde. Quelle ist das Hauptfoto (Eigenschaft P18) des Wikidata-Eintrags,
// der zum deutschen Wikipedia-Artikel gehoert – das ist fuer Orte fast immer eine echte Ortsansicht
// (die "Seitenbilder" der Artikel sind dagegen meist Wappen oder Lagekarten).
// Kostenlos, ohne Schluessel. Die Lizenz (meist CC BY-SA) verlangt Urheber + Lizenz + Link: liefern wir mit.
// Ergebnis je Ort 30 Tage im Speicher.

export type Ortsbild = { url: string; titel: string; urheber: string | null; lizenz: string | null; quelle: string };

const UA = { "User-Agent": "InfinityOikos/1.0 (https://infinityoikos.com; Ortsbilder fuer Immobilien)" };
const cache = new Map<string, { am: number; bild: Ortsbild | null }>();
const TAGE30 = 30 * 86_400_000;

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8_000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url.slice(0, 60)}`);
  return (await r.json()) as T;
}

function ohneHtml(s: string | undefined): string | null {
  if (!s) return null;
  const t = s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return t ? t.slice(0, 120) : null;
}

const UNBRAUCHBAR = /wappen|coa|coat[_ ]of|karte|map|lage[_ ]|locator|flag|flagge|logo|\.svg$|\.tif/i;

type WikiSeite = { title: string; missing?: string; extract?: string; pageprops?: { wikibase_item?: string; disambiguation?: string } };

/** Kandidaten-Titel nacheinander pruefen; erster Treffer mit brauchbarem Foto gewinnt. */
async function suche(kandidaten: { titel: string; muss?: RegExp }[]): Promise<Ortsbild | null> {
  const titel = [...new Set(kandidaten.map((k) => k.titel))];
  if (!titel.length) return null;
  const q = await json<{ query?: { pages?: Record<string, WikiSeite>; redirects?: { from: string; to: string }[]; normalized?: { from: string; to: string }[] } }>(
    `https://de.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageprops|extracts&ppprop=wikibase_item|disambiguation` +
    `&exintro=1&explaintext=1&exchars=400&titles=${encodeURIComponent(titel.join("|"))}`
  );
  const seiten = Object.values(q.query?.pages ?? {});
  const umleitung = new Map<string, string>();
  for (const n of [...(q.query?.normalized ?? []), ...(q.query?.redirects ?? [])]) umleitung.set(n.from, n.to);
  const ziel = (t: string) => { let x = t; for (let i = 0; i < 3 && umleitung.has(x); i++) x = umleitung.get(x)!; return x; };

  for (const k of kandidaten) {
    const s = seiten.find((p) => p.title === ziel(k.titel));
    if (!s || s.missing !== undefined || s.pageprops?.disambiguation !== undefined || !s.pageprops?.wikibase_item) continue;
    // Gegen Verwechslungen: der Artikel muss ein Ort sein (und ggf. die Stadt nennen)
    const text = s.extract ?? "";
    if (!/Stadt|Gemeinde|Ortsteil|Stadtteil|Stadtbezirk|Ortschaft|Dorf|Bezirk|Siedlung|Viertel/i.test(text)) continue;
    if (k.muss && !k.muss.test(text)) continue;
    const c = await json<{ claims?: { P18?: { mainsnak?: { datavalue?: { value?: string } } }[] } }>(
      `https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&property=P18&entity=${s.pageprops.wikibase_item}`
    );
    const datei = (c.claims?.P18 ?? []).map((x) => x.mainsnak?.datavalue?.value).find((v): v is string => !!v && !UNBRAUCHBAR.test(v));
    if (!datei) continue;
    const i = await json<{ query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; descriptionurl?: string; extmetadata?: Record<string, { value?: string }> }[] }> } }>(
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960` +
      `&titles=${encodeURIComponent(`File:${datei}`)}`
    );
    const info = Object.values(i.query?.pages ?? {})[0]?.imageinfo?.[0];
    if (!info?.thumburl) continue;
    return {
      url: info.thumburl,
      titel: s.title.replace(/\s*\(.*\)$/, ""),
      urheber: ohneHtml(info.extmetadata?.Artist?.value),
      lizenz: ohneHtml(info.extmetadata?.LicenseShortName?.value),
      quelle: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(datei)}`
    };
  }
  return null;
}

function esc(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Ortsfoto fuer Stadt + (optional) Stadtteil. null = nichts Brauchbares gefunden. */
export async function ortsbild(stadt: string | null, stadtteil: string | null): Promise<Ortsbild | null> {
  const s = (stadt ?? "").trim();
  const t = (stadtteil ?? "").trim();
  if (!s && !t) return null;
  const k = `${s}|${t}`.toLowerCase();
  const c = cache.get(k);
  if (c && Date.now() - c.am < TAGE30) return c.bild;

  const stadtKern = s.split(/[\s-]/)[0] ?? s;
  const kandidaten: { titel: string; muss?: RegExp }[] = [];
  if (t && s && t.toLowerCase() !== s.toLowerCase()) {
    kandidaten.push({ titel: `${t} (${s})` }, { titel: `${s}-${t}` }, { titel: t, muss: new RegExp(esc(stadtKern), "i") });
  }
  if (s) kandidaten.push({ titel: s }, { titel: `${s} (Stadt)` });
  // Stadt "Essen-Kettwig": auch den Teil nach dem Bindestrich als Stadtteil versuchen
  if (s.includes("-")) {
    const [a, b] = s.split("-", 2);
    if (a && b) kandidaten.unshift({ titel: `${b} (${a})` }, { titel: b, muss: new RegExp(esc(a), "i") });
  }
  let bild: Ortsbild | null = null;
  try {
    bild = await suche(kandidaten.slice(0, 8));
  } catch (e) {
    console.error("[ortsbild]", e instanceof Error ? e.message : e);
    return null; // Fehler nicht cachen
  }
  if (cache.size > 3000) cache.clear();
  cache.set(k, { am: Date.now(), bild });
  return bild;
}

/** "Oberheidstr. 176, 45475 Mülheim an der Ruhr, Dümpten" -> Stadt + Stadtteil */
export function ortAusAdresse(address: string | null, city: string | null): { stadt: string | null; stadtteil: string | null } {
  const a = address ?? "";
  const m = a.match(/\b\d{5}\s+([^,]+)(?:,\s*([^,]+))?/);
  return { stadt: (m?.[1] ?? city ?? "").trim() || null, stadtteil: m?.[2]?.trim() || null };
}
