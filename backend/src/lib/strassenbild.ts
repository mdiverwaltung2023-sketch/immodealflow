// Strassenansicht eines Versteigerungsobjekts (Google Street View Static API), Marco 09.12.2026.
//
// - Nur mit Railway-Variable GOOGLE_MAPS_API_KEY (Street View Static API freigeschaltet). Ohne Schluessel: kein Bild.
// - Zuerst die kostenlose Metadaten-Abfrage: gibt es ueberhaupt ein Bild an der Adresse? Nur dann wird das
//   (kostenpflichtige) Bild geholt. Der Schluessel bleibt auf dem Server; die App bekommt nur das JPEG.
// - Ergebnis (auch "kein Bild") wird 7 Tage im Speicher gehalten, damit jede Adresse nur einmal abgerechnet wird.
// - Kostenbremse: hoechstens GOOGLE_STREETVIEW_TAGESLIMIT (Standard 300) neue Bilder pro Tag; danach kein Foto bis morgen.
//   (Google laesst fuer die Street View Static API kein eigenes Tageslimit zu.)

type Eintrag = { am: number; buf: Buffer | null };
const cache = new Map<string, Eintrag>();
const laeuft = new Map<string, Promise<Buffer | null>>();
const TAGE7 = 7 * 86_400_000;

export function strassenbildAktiv(): boolean {
  return !!process.env.GOOGLE_MAPS_API_KEY;
}

const zaehler = { tag: "", bilder: 0 };
function limitErreicht(): boolean {
  const heute = new Date().toISOString().slice(0, 10);
  if (zaehler.tag !== heute) { zaehler.tag = heute; zaehler.bilder = 0; }
  const max = Number(process.env.GOOGLE_STREETVIEW_TAGESLIMIT || 300);
  return zaehler.bilder >= (Number.isFinite(max) ? max : 300);
}

async function holen(adresse: string): Promise<Buffer | null | "limit"> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return null;
  if (limitErreicht()) return "limit";
  const ort = encodeURIComponent(`${adresse}, Deutschland`);
  const meta = await fetch(
    `https://maps.googleapis.com/maps/api/streetview/metadata?location=${ort}&radius=60&source=outdoor&key=${key}`,
    { signal: AbortSignal.timeout(10_000) }
  );
  if (!meta.ok) throw new Error(`Street View Metadaten HTTP ${meta.status}`);
  const m = (await meta.json()) as { status?: string };
  if (m.status === "ZERO_RESULTS" || m.status === "NOT_FOUND") return null;
  if (m.status !== "OK") throw new Error(`Street View: ${m.status}`);
  zaehler.bilder++;
  const bild = await fetch(
    `https://maps.googleapis.com/maps/api/streetview?size=640x360&location=${ort}&radius=60&source=outdoor&fov=75&return_error_code=true&key=${key}`,
    { signal: AbortSignal.timeout(15_000) }
  );
  if (bild.status === 404) return null;
  if (!bild.ok) throw new Error(`Street View Bild HTTP ${bild.status}`);
  return Buffer.from(await bild.arrayBuffer());
}

// Nur die (kostenlose) Metadaten-Abfrage: gibt es ein Bild? 30 Tage gemerkt.
const metaCache = new Map<string, { am: number; ok: boolean }>();
export async function strassenbildVorhanden(adresse: string): Promise<boolean> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return false;
  const k = adresse.trim().toLowerCase();
  const bild = cache.get(k);
  if (bild && Date.now() - bild.am < TAGE7) return !!bild.buf;
  const c = metaCache.get(k);
  if (c && Date.now() - c.am < 30 * 86_400_000) return c.ok && !limitErreicht();
  try {
    const ort = encodeURIComponent(`${adresse}, Deutschland`);
    const r = await fetch(`https://maps.googleapis.com/maps/api/streetview/metadata?location=${ort}&radius=60&source=outdoor&key=${key}`,
      { signal: AbortSignal.timeout(8_000) });
    const m = (await r.json()) as { status?: string };
    const ok = m.status === "OK";
    if (metaCache.size > 5000) metaCache.clear();
    metaCache.set(k, { am: Date.now(), ok });
    return ok && !limitErreicht();
  } catch {
    return false;
  }
}

/** JPEG der Strassenansicht oder null (kein Bild / kein Schluessel). Fehler werden nicht gecacht. */
export async function strassenbild(adresse: string): Promise<Buffer | null> {
  const k = adresse.trim().toLowerCase();
  const c = cache.get(k);
  if (c && Date.now() - c.am < TAGE7) return c.buf;
  const offen = laeuft.get(k);
  if (offen) return offen;
  const p = holen(adresse)
    .then((r) => {
      if (r === "limit") return null; // nicht cachen: morgen wieder versuchen
      if (cache.size > 2000) cache.clear();
      cache.set(k, { am: Date.now(), buf: r });
      return r;
    })
    .finally(() => laeuft.delete(k));
  laeuft.set(k, p);
  return p;
}
