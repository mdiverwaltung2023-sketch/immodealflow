"use client";

// Zwangsversteigerungen aus dem taeglichen Abruf des ZVG-Portals (Backend: lib/zvg.ts), bundesweit.
// Marco 09.12.2026: ganz Deutschland (Bundesland/Region waehlbar) und starke Suche/Filter/Sortierung
// wie in Nous: Suchfeld, Filter-Knopf mit Trefferzahl, aktive Filter als entfernbare Chips,
// einklappbare Filtergruppen, Schnellansichten + eigene gespeicherte Ansichten, Karten- oder Tabellenansicht.
// Gefiltert, gezaehlt und sortiert wird auf dem Server ueber den ganzen Katalog.

import { HausFoto } from "@/components/HausFoto";
import { Adresse } from "@/components/KartenLink";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApiFetch } from "@/lib/client-fetch";
import { ZvgBekanntmachungDialog } from "@/components/ZvgBekanntmachung";

// ── Typen ────────────────────────────────────────────────────────────────────

type Item = {
  id: string;
  zvgId: string;
  land: string;
  court: string;
  caseNumber: string | null;
  objectType: string;
  gruppe: string;
  typen: string[];
  address: string | null;
  plz: string | null;
  city: string | null;
  marketValue: number | null;
  halb: number | null;
  sieben: number | null;
  auctionDate: string | null;
  neu: boolean;
  detailUrl: string;
};
type Facetten = {
  laender: { id: string; name: string; kurz: string; anzahl: number }[];
  regionen: { id: string; label: string; anzahl: number }[];
  gerichte: { id: string; land: string; name: string; anzahl: number }[];
  gruppen: { id: string; label: string; anzahl: number }[];
  typen: { id: string; label: string; gruppe: string; anzahl: number }[];
};
type AdminLand = { id: string; kurz: string; name: string; aktiv: number; letzterAbruf: string | null; fehler: string | null };
type Antwort = {
  stand: string | null;
  gesamt: number;
  summeWert: number;
  katalogGesamt: number;
  items: Item[];
  beobachtet?: Record<string, string>; // Termin-ID -> Deal-ID
  facetten: Facetten;
  abrufGestoert?: boolean;
  istAdmin?: boolean;
  abrufLaeuft?: boolean;
  abrufFortschritt?: { fertig: number; gesamt: number; aktuell: string | null } | null;
  abrufFehler?: string | null;
  abrufVersuchAm?: string | null;
  adminLaender?: AdminLand[] | null;
};

type Sort = "termin" | "wert" | "ort" | "plz" | "gericht" | "land" | "art" | "neu";
type Filter = {
  q: string;
  laender: string[];
  region: string;
  plz: string;
  gerichte: string[];
  gruppen: string[];
  typen: string[];
  wertMin: string;
  wertMax: string;
  mitWert: boolean;
  tage: number | null;
  von: string;
  bis: string;
  neuTage: number | null;
  sort: Sort;
  dir: "asc" | "desc";
};
type Ansicht = "karten" | "tabelle";
type GespeicherteAnsicht = { id: string; name: string; filter: Filter };

// ── Konstanten ───────────────────────────────────────────────────────────────

// Voreinstellung wie bisher: Mehrfamilienhaeuser im Rhein-Ruhr-Gebiet, naechster Termin zuerst.
const STANDARD: Filter = {
  q: "", laender: [], region: "rheinruhr", plz: "", gerichte: [], gruppen: ["mfh"], typen: [],
  wertMin: "", wertMax: "", mitWert: false, tage: null, von: "", bis: "", neuTage: null, sort: "termin", dir: "asc"
};
const OHNE_FILTER: Omit<Filter, "sort" | "dir"> = {
  q: "", laender: [], region: "", plz: "", gerichte: [], gruppen: [], typen: [],
  wertMin: "", wertMax: "", mitWert: false, tage: null, von: "", bis: "", neuTage: null
};

const SORTIERUNGEN: { id: Sort; label: string; dir: "asc" | "desc" }[] = [
  { id: "termin", label: "Termin", dir: "asc" },
  { id: "wert", label: "Verkehrswert", dir: "asc" },
  { id: "ort", label: "Ort", dir: "asc" },
  { id: "plz", label: "PLZ", dir: "asc" },
  { id: "gericht", label: "Amtsgericht", dir: "asc" },
  { id: "land", label: "Bundesland", dir: "asc" },
  { id: "art", label: "Objektart", dir: "asc" },
  { id: "neu", label: "Neu im Katalog", dir: "desc" }
];

const SCHNELL: { id: string; label: string; hinweis: string; filter: Partial<Filter> }[] = [
  { id: "std", label: "MFH Rhein-Ruhr", hinweis: "Voreinstellung", filter: { region: "rheinruhr", gruppen: ["mfh"] } },
  { id: "mfhde", label: "MFH bundesweit bis 500 T€", hinweis: "Mehrfamilien- und Wohn-/Geschäftshäuser in ganz Deutschland bis 500.000 € Verkehrswert", filter: { gruppen: ["mfh"], wertMax: "500000" } },
  { id: "etwnrw", label: "Wohnungen NRW bis 100 T€", hinweis: "Eigentumswohnungen in NRW bis 100.000 € Verkehrswert", filter: { laender: ["nw"], gruppen: ["wohnung"], wertMax: "100000" } },
  { id: "bald", label: "Nächste 14 Tage NRW", hinweis: "Alle Termine in NRW in den nächsten 14 Tagen", filter: { laender: ["nw"], tage: 14 } },
  { id: "neu", label: "Neu diese Woche", hinweis: "In den letzten 7 Tagen neu im Katalog, bundesweit", filter: { neuTage: 7 } }
];

const WERT_STUFEN: { label: string; min: string; max: string }[] = [
  { label: "bis 100 T€", min: "", max: "100000" },
  { label: "100–250 T€", min: "100000", max: "250000" },
  { label: "250–500 T€", min: "250000", max: "500000" },
  { label: "500 T€–1 Mio", min: "500000", max: "1000000" },
  { label: "über 1 Mio", min: "1000000", max: "" }
];

const GRUPPEN_LABEL: Record<string, string> = {
  mfh: "Mehrfamilienhäuser", wohnung: "Wohnungen", haus: "Häuser", gewerbe: "Gewerbe",
  grundstueck: "Grundstücke", stellplatz: "Garagen & Stellplätze", sonstige: "Sonstiges"
};
const LAND_KURZ: Record<string, string> = {
  bw: "BW", by: "BY", be: "BE", br: "BB", hb: "HB", hh: "HH", he: "HE", mv: "MV",
  ni: "NI", nw: "NW", rp: "RP", sl: "SL", sn: "SN", st: "ST", sh: "SH", th: "TH"
};
const LAND_NAME: Record<string, string> = {
  bw: "Baden-Württemberg", by: "Bayern", be: "Berlin", br: "Brandenburg", hb: "Bremen", hh: "Hamburg",
  he: "Hessen", mv: "Mecklenburg-Vorpommern", ni: "Niedersachsen", nw: "Nordrhein-Westfalen",
  rp: "Rheinland-Pfalz", sl: "Saarland", sn: "Sachsen", st: "Sachsen-Anhalt", sh: "Schleswig-Holstein", th: "Thüringen"
};
const SEKTIONEN = ["region", "art", "wert", "termin", "neu"];

// ── Hilfen ───────────────────────────────────────────────────────────────────

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
function eurKurz(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("de-DE", { maximumFractionDigits: 1 })} Mio €`;
  if (n >= 1_000) return `${Math.round(n / 1_000).toLocaleString("de-DE")} T€`;
  return eur(n);
}
function termin(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}
function terminKurz(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit"
  });
}
function tageBisText(iso: string) {
  const d = Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
  return d === 0 ? "heute" : d === 1 ? "morgen" : `in ${d} Tagen`;
}
function datumText(s: string) {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : s;
}
function zahlAus(s: string): number | null {
  const n = Number(s.replace(/\./g, "").replace(/\s|€/g, "").replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) ? n : null;
}
function umschalten(liste: string[], v: string): string[] {
  return liste.includes(v) ? liste.filter((x) => x !== v) : [...liste, v];
}
function normalisieren(roh: unknown): Filter {
  const f = { ...STANDARD, ...(roh && typeof roh === "object" ? (roh as Partial<Filter>) : {}) };
  const arr = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === "string") : []);
  return {
    ...f,
    laender: arr(f.laender), gerichte: arr(f.gerichte), gruppen: arr(f.gruppen), typen: arr(f.typen),
    sort: SORTIERUNGEN.some((s) => s.id === f.sort) ? f.sort : "termin",
    dir: f.dir === "desc" ? "desc" : "asc"
  };
}
function filterOhneSort(f: Filter) {
  return JSON.stringify({ ...f, sort: "", dir: "" });
}

/** Zustand im Browser merken (Filter, Ansicht, gespeicherte Ansichten). */
function useGemerkt<T>(schluessel: string, start: T, pruefen?: (roh: unknown) => T): [T, (v: T) => void, boolean] {
  const [wert, setWert] = useState<T>(start);
  const [bereit, setBereit] = useState(false);
  useEffect(() => {
    try {
      const roh = window.localStorage.getItem(schluessel);
      if (roh != null) setWert(pruefen ? pruefen(JSON.parse(roh)) : (JSON.parse(roh) as T));
    } catch {
      /* egal: dann eben Voreinstellung */
    }
    setBereit(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schluessel]);
  const setzen = useCallback(
    (v: T) => {
      setWert(v);
      try {
        window.localStorage.setItem(schluessel, JSON.stringify(v));
      } catch {
        /* Speicher voll/gesperrt: nicht schlimm */
      }
    },
    [schluessel]
  );
  return [wert, setzen, bereit];
}

// ── Kleine Icons (ohne Zusatzpaket) ──────────────────────────────────────────

const PFADE: Record<string, string> = {
  suche: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm10 17-4.35-4.35",
  regler: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
  pfeil: "m6 9 6 6 6-6",
  x: "M18 6 6 18M6 6l12 12",
  merken: "M6 3h12v18l-6-4-6 4V3z",
  karten: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  tabelle: "M3 5h18M3 12h18M3 19h18",
  hoch: "M12 19V5m-6 6 6-6 6 6",
  runter: "M12 5v14m6-6-6 6-6-6",
  zurueck: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5",
  ort: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  haus: "M3 11 12 4l9 7M5 10v10h14V10",
  euro: "M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9",
  kalender: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  stern: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  blitz: "M13 2 4 14h7l-1 8 9-12h-7z"
};
function Icon({ name, size = 14, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PFADE[name] ?? ""} />
    </svg>
  );
}

// ── Bausteine ────────────────────────────────────────────────────────────────

type Ton = "indigo" | "emerald" | "amber" | "sky" | "violet" | "rose";
const TON: Record<Ton, { an: string; icon: string; ring: string; badge: string }> = {
  indigo: { an: "border-indigo-300 bg-indigo-50 text-indigo-800", icon: "bg-indigo-100 text-indigo-600", ring: "border-indigo-300", badge: "bg-indigo-600" },
  emerald: { an: "border-emerald-300 bg-emerald-50 text-emerald-800", icon: "bg-emerald-100 text-emerald-600", ring: "border-emerald-300", badge: "bg-emerald-600" },
  amber: { an: "border-amber-300 bg-amber-50 text-amber-800", icon: "bg-amber-100 text-amber-600", ring: "border-amber-300", badge: "bg-amber-500" },
  sky: { an: "border-sky-300 bg-sky-50 text-sky-800", icon: "bg-sky-100 text-sky-600", ring: "border-sky-300", badge: "bg-sky-600" },
  violet: { an: "border-violet-300 bg-violet-50 text-violet-800", icon: "bg-violet-100 text-violet-600", ring: "border-violet-300", badge: "bg-violet-600" },
  rose: { an: "border-rose-300 bg-rose-50 text-rose-800", icon: "bg-rose-100 text-rose-600", ring: "border-rose-300", badge: "bg-rose-600" }
};

function Chip({ aktiv, onClick, children, title }: { aktiv: boolean; onClick: () => void; children: ReactNode; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
        aktiv ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

function Pill({ aktiv, onClick, children, anzahl, ton = "indigo", title }: {
  aktiv: boolean; onClick: () => void; children: ReactNode; anzahl?: number; ton?: Ton; title?: string;
}) {
  const leer = anzahl === 0 && !aktiv;
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-5 transition ${
        aktiv ? `${TON[ton].an} shadow-sm` : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
      } ${leer ? "opacity-40" : ""}`}
    >
      {children}
      {anzahl != null ? <span className="tabular-nums text-[10px] opacity-60">{anzahl.toLocaleString("de-DE")}</span> : null}
    </button>
  );
}

function Gruppe({ id, icon, titel, ton, aktiv, onLeeren, zu, onUmschalten, children }: {
  id: string; icon: string; titel: string; ton: Ton; aktiv: number; onLeeren: () => void;
  zu: boolean; onUmschalten: (id: string) => void; children: ReactNode;
}) {
  const t = TON[ton];
  return (
    <div className={`mb-2 break-inside-avoid rounded-lg border bg-white ${aktiv ? `${t.ring} shadow-sm` : "border-zinc-200"}`}>
      <div className="flex items-center gap-1.5 px-2 py-1.5">
        <button type="button" onClick={() => onUmschalten(id)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          <span className={`grid h-5 w-5 shrink-0 place-items-center rounded ${t.icon}`}><Icon name={icon} size={12} /></span>
          <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-zinc-700">{titel}</span>
          {aktiv > 0 ? (
            <span className={`rounded-full px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums ${t.badge}`}>{aktiv}</span>
          ) : null}
          <Icon name="pfeil" size={13} className={`ml-auto shrink-0 text-zinc-400 transition-transform ${zu ? "-rotate-90" : ""}`} />
        </button>
        {aktiv > 0 ? (
          <button type="button" onClick={onLeeren} title="Gruppe zurücksetzen" className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900">
            <Icon name="x" size={12} />
          </button>
        ) : null}
      </div>
      {!zu ? <div className="px-2 pb-2">{children}</div> : null}
    </div>
  );
}

function Zeile({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="mt-1.5 first:mt-0">
      {label ? <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">{label}</div> : null}
      <div className="flex flex-wrap gap-1">{children}</div>
    </div>
  );
}

const eingabe = "w-full rounded-md border border-zinc-200 px-2 py-1 text-[11px] focus:border-indigo-400 focus:outline-none";

// ── Hauptkomponente ──────────────────────────────────────────────────────────

export default function ZvgFeed() {
  const apiFetch = useApiFetch();
  const router = useRouter();

  const [f, setFRoh, filterBereit] = useGemerkt<Filter>("oikos.zvg.filter.v1", STANDARD, normalisieren);
  const [ansicht, setAnsicht] = useGemerkt<Ansicht>("oikos.zvg.ansicht.v1", "karten");
  const [panelAuf, setPanelAuf] = useGemerkt<boolean>("oikos.zvg.panel.v1", false);
  const [zu, setZu] = useGemerkt<string[]>("oikos.zvg.zu.v1", []);
  const [gespeichert, setGespeichert] = useGemerkt<GespeicherteAnsicht[]>("oikos.zvg.ansichten.v1", []);

  const [anzahl, setAnzahl] = useState(30);
  const setF = useCallback((neu: Filter) => { setFRoh(neu); setAnzahl(30); }, [setFRoh]);
  const setze = (patch: Partial<Filter>) => setF({ ...f, ...patch });

  const [daten, setDaten] = useState<Antwort | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(true);
  const [holt, setHolt] = useState<string | null>(null);
  const [merkt, setMerkt] = useState<string | null>(null);
  const [beobachtetLokal, setBeobachtetLokal] = useState<Record<string, string>>({});
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [offen, setOffen] = useState<Item | null>(null);
  const [abrufInfo, setAbrufInfo] = useState<string | null>(null);

  // Entwuerfe fuer Eingabefelder (die Liste laedt nicht bei jedem Tastendruck)
  const [qEntwurf, setQEntwurf] = useState(f.q);
  const [plzEntwurf, setPlzEntwurf] = useState(f.plz);
  const [minEntwurf, setMinEntwurf] = useState(f.wertMin);
  const [maxEntwurf, setMaxEntwurf] = useState(f.wertMax);
  const [gerichtSuche, setGerichtSuche] = useState("");
  const [benennen, setBenennen] = useState(false);
  const [name, setName] = useState("");
  useEffect(() => setQEntwurf(f.q), [f.q]);
  useEffect(() => setPlzEntwurf(f.plz), [f.plz]);
  useEffect(() => { setMinEntwurf(f.wertMin); setMaxEntwurf(f.wertMax); }, [f.wertMin, f.wertMax]);

  const qTimer = useRef<number | undefined>(undefined);
  function suchen(v: string) {
    setQEntwurf(v);
    window.clearTimeout(qTimer.current);
    qTimer.current = window.setTimeout(() => setF({ ...f, q: v }), 350);
  }

  // ── Laden ──
  const anfrage = useMemo(() => {
    const p = new URLSearchParams();
    if (f.q.trim()) p.set("q", f.q.trim());
    if (f.laender.length) p.set("laender", f.laender.join(","));
    if (f.region) p.set("region", f.region);
    if (f.plz.trim()) p.set("plz", f.plz.split(/[\s,;]+/).filter(Boolean).join(","));
    if (f.gerichte.length) p.set("gerichte", f.gerichte.join(","));
    if (f.gruppen.length) p.set("gruppen", f.gruppen.join(","));
    if (f.typen.length) p.set("typen", f.typen.join(","));
    const min = zahlAus(f.wertMin), max = zahlAus(f.wertMax);
    if (min != null) p.set("wertMin", String(min));
    if (max != null) p.set("wertMax", String(max));
    if (f.mitWert) p.set("mitWert", "1");
    if (f.tage) p.set("tage", String(f.tage));
    if (f.von) p.set("von", f.von);
    if (f.bis) p.set("bis", f.bis);
    if (f.neuTage) p.set("neuTage", String(f.neuTage));
    p.set("sort", f.sort);
    p.set("dir", f.dir);
    p.set("limit", String(anzahl));
    return p.toString();
  }, [f, anzahl]);

  const lauf = useRef(0);
  const laden = useCallback(async () => {
    const nr = ++lauf.current;
    setLaedt(true);
    setFehler(null);
    try {
      const res = await apiFetch(`/zvg?${anfrage}`);
      if (!res.ok) throw new Error(`Liste konnte nicht geladen werden (${res.status})`);
      const j = (await res.json()) as Antwort;
      if (nr === lauf.current) setDaten(j);
    } catch (e) {
      if (nr === lauf.current) setFehler(e instanceof Error ? e.message : "Liste konnte nicht geladen werden");
    } finally {
      if (nr === lauf.current) setLaedt(false);
    }
  }, [apiFetch, anfrage]);

  useEffect(() => {
    if (!filterBereit) return;
    const t = window.setTimeout(() => void laden(), 120);
    return () => window.clearTimeout(t);
  }, [laden, filterBereit]);

  // Admin: waehrend der Abruf laeuft, alle 8 Sekunden den Fortschritt holen.
  useEffect(() => {
    if (!daten?.abrufLaeuft) return;
    const t = window.setTimeout(() => void laden(), 8000);
    return () => window.clearTimeout(t);
  }, [daten, laden]);

  async function uebernehmen(id: string) {
    setHolt(id);
    try {
      const res = await apiFetch(`/zvg/${id}/uebernehmen`, { method: "POST" });
      if (!res.ok) throw new Error(`Übernehmen fehlgeschlagen (${res.status})`);
      const j = (await res.json()) as { propertyId: string };
      router.push(`/property/${j.propertyId}`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Übernehmen fehlgeschlagen");
      setHolt(null);
    }
  }

  // Beobachten: wie "In meine Deals", aber man bleibt im Katalog; der Termin steht danach im Kalender
  async function beobachten(z: Item) {
    setMerkt(z.id);
    try {
      const res = await apiFetch(`/zvg/${z.id}/uebernehmen`, { method: "POST" });
      const j = (await res.json().catch(() => ({}))) as { propertyId?: string; error?: string };
      if (!res.ok || !j.propertyId) throw new Error(j.error || `Beobachten fehlgeschlagen (${res.status})`);
      setBeobachtetLokal((m) => ({ ...m, [z.id]: j.propertyId! }));
      setHinweis(z.auctionDate ? "Beobachtet – der Versteigerungstermin steht jetzt im Kalender, das Objekt unter „Objekt beobachten“." : "Beobachtet – das Objekt steht unter „Objekt beobachten“.");
      window.setTimeout(() => setHinweis(null), 5000);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Beobachten fehlgeschlagen");
    } finally {
      setMerkt(null);
    }
  }
  const dealVon = (id: string) => beobachtetLokal[id] ?? daten?.beobachtet?.[id] ?? null;

  async function jetztAbrufen() {
    setAbrufInfo(null);
    setFehler(null);
    try {
      const res = await apiFetch("/admin/zvg/sync", { method: "POST" });
      const j = (await res.json().catch(() => ({}))) as { error?: string; laender?: number };
      if (!res.ok) throw new Error(j.error || `Abruf fehlgeschlagen (${res.status})`);
      setAbrufInfo(`Abruf aller ${j.laender ?? 16} Länder gestartet. Dauert einige Minuten, der Fortschritt aktualisiert sich hier.`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Abruf fehlgeschlagen");
    } finally {
      void laden();
    }
  }

  // ── Abgeleitetes ──
  const fa = daten?.facetten;
  const anzahlLand = (id: string) => fa?.laender.find((l) => l.id === id)?.anzahl;
  const anzahlGruppe = (id: string) => fa?.gruppen.find((g) => g.id === id)?.anzahl;

  const istRheinRuhr = f.region === "rheinruhr";
  const istNrw = !f.region && f.laender.length === 1 && f.laender[0] === "nw" && !f.plz && !f.gerichte.length;
  const istDe = !f.region && f.laender.length === 0 && !f.plz && !f.gerichte.length;

  const gebietText = (() => {
    const reg = fa?.regionen.find((r) => r.id === f.region)?.label ?? (f.region === "rheinruhr" ? "Rhein-Ruhr" : "");
    if (f.gerichte.length) return f.gerichte.length === 1 ? `Amtsgericht ${f.gerichte[0].split(":")[1]}` : `${f.gerichte.length} Amtsgerichten`;
    if (reg) return reg === "Rhein-Ruhr" ? "im Rhein-Ruhr-Gebiet" : `im Großraum ${reg}`;
    if (f.plz) return `im PLZ-Bereich ${f.plz}`;
    if (f.laender.length === 1) return `in ${LAND_NAME[f.laender[0]] ?? f.laender[0]}`;
    if (f.laender.length > 1) return `in ${f.laender.length} Bundesländern`;
    return "in Deutschland";
  })();

  // Aktive Filter als Chips (die Objektart-Gruppen stehen schon in der Chip-Zeile darueber)
  type Aktiv = { key: string; label: string; weg: (x: Filter) => Filter };
  const aktive: Aktiv[] = [];
  if (f.q) aktive.push({ key: "q", label: `„${f.q}"`, weg: (x) => ({ ...x, q: "" }) });
  if (f.region && f.region !== "rheinruhr") {
    const r = fa?.regionen.find((x) => x.id === f.region);
    aktive.push({ key: "region", label: `Großraum ${r?.label ?? f.region}`, weg: (x) => ({ ...x, region: "" }) });
  }
  if (!istNrw) for (const l of f.laender) aktive.push({ key: `l${l}`, label: LAND_NAME[l] ?? l, weg: (x) => ({ ...x, laender: x.laender.filter((y) => y !== l) }) });
  if (f.plz) aktive.push({ key: "plz", label: `PLZ ${f.plz}`, weg: (x) => ({ ...x, plz: "" }) });
  for (const g of f.gerichte) aktive.push({ key: `g${g}`, label: `AG ${g.split(":")[1]}`, weg: (x) => ({ ...x, gerichte: x.gerichte.filter((y) => y !== g) }) });
  for (const t of f.typen) {
    const lab = fa?.typen.find((x) => x.id === t)?.label ?? t;
    aktive.push({ key: `t${t}`, label: lab, weg: (x) => ({ ...x, typen: x.typen.filter((y) => y !== t) }) });
  }
  if (f.wertMin || f.wertMax) {
    const min = zahlAus(f.wertMin), max = zahlAus(f.wertMax);
    const lab = min != null && max != null ? `${eurKurz(min)} – ${eurKurz(max)}` : min != null ? `ab ${eurKurz(min)}` : `bis ${eurKurz(max ?? 0)}`;
    aktive.push({ key: "wert", label: `Verkehrswert ${lab}`, weg: (x) => ({ ...x, wertMin: "", wertMax: "" }) });
  }
  if (f.mitWert) aktive.push({ key: "mitWert", label: "nur mit Verkehrswert", weg: (x) => ({ ...x, mitWert: false }) });
  if (f.tage) aktive.push({ key: "tage", label: `Termin in ${f.tage} Tagen`, weg: (x) => ({ ...x, tage: null }) });
  if (f.von || f.bis) {
    aktive.push({
      key: "datum",
      label: f.von && f.bis ? `${datumText(f.von)} – ${datumText(f.bis)}` : f.von ? `ab ${datumText(f.von)}` : `bis ${datumText(f.bis)}`,
      weg: (x) => ({ ...x, von: "", bis: "" })
    });
  }
  if (f.neuTage) aktive.push({ key: "neu", label: `neu (${f.neuTage} Tage)`, weg: (x) => ({ ...x, neuTage: null }) });

  const gerichte = useMemo(() => {
    const s = gerichtSuche.trim().toLowerCase();
    return (fa?.gerichte ?? []).filter((g) => (!s || g.name.toLowerCase().includes(s)) && (g.anzahl > 0 || f.gerichte.includes(g.id)));
  }, [fa, gerichtSuche, f.gerichte]);

  const aktiveSchnell = SCHNELL.find((s) => filterOhneSort({ ...f, ...OHNE_FILTER, ...s.filter }) === filterOhneSort(f));

  function speichern() {
    const n = name.trim();
    if (!n) return;
    setGespeichert([...gespeichert.filter((v) => v.name !== n), { id: String(Date.now()), name: n, filter: f }]);
    setName("");
    setBenennen(false);
  }
  function sortiereNach(s: Sort) {
    if (f.sort === s) setze({ dir: f.dir === "asc" ? "desc" : "asc" });
    else setze({ sort: s, dir: SORTIERUNGEN.find((x) => x.id === s)?.dir ?? "asc" });
  }
  const umschaltenGruppe = (id: string) => setZu(zu.includes(id) ? zu.filter((x) => x !== id) : [...zu, id]);
  function wertUebernehmen() {
    if (minEntwurf !== f.wertMin || maxEntwurf !== f.wertMax) setze({ wertMin: minEntwurf, wertMax: maxEntwurf });
  }

  const items = daten?.items ?? [];
  const gesamt = daten?.gesamt ?? 0;

  // ── Darstellung ──
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      {/* Kopf */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Zwangsversteigerungen {gebietText}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Amtliche Termine aller Amtsgerichte, täglich abgerufen.
            {daten?.stand ? ` Stand ${new Date(daten.stand).toLocaleDateString("de-DE")}.` : ""} Mit einem Klick in Ihre Deals
            übernehmen und dort durchrechnen.
          </p>
        </div>
        {daten ? (
          <div className="text-right">
            <div className="text-2xl font-bold tabular-nums text-zinc-900">{gesamt.toLocaleString("de-DE")}</div>
            <div className="text-xs text-zinc-500">
              Termine in dieser Auswahl
              {daten.summeWert > 0 ? <><br />Σ Verkehrswert {eurKurz(daten.summeWert)}</> : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Schnellwahl Gebiet + Objektart */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Chip aktiv={istRheinRuhr} onClick={() => setze({ region: "rheinruhr", laender: [], plz: "", gerichte: [] })}>Rhein-Ruhr</Chip>
        <Chip aktiv={istNrw} onClick={() => setze({ region: "", laender: ["nw"], plz: "", gerichte: [] })}>Ganz NRW</Chip>
        <Chip aktiv={istDe} onClick={() => setze({ region: "", laender: [], plz: "", gerichte: [] })}>Ganz Deutschland</Chip>
        <Chip
          aktiv={!istRheinRuhr && !istNrw && !istDe}
          onClick={() => { setPanelAuf(true); if (zu.includes("region")) umschaltenGruppe("region"); }}
          title="Bundesland, Großraum, PLZ oder Amtsgericht wählen"
        >
          {!istRheinRuhr && !istNrw && !istDe ? gebietText.replace(/^(in|im) /, "") : "Bundesland / Region …"}
        </Chip>
        <span className="mx-1 h-4 w-px bg-zinc-200" />
        {(fa?.gruppen ?? []).filter((g) => ["mfh", "wohnung", "haus", "gewerbe", "grundstueck"].includes(g.id)).map((g) => (
          <Chip key={g.id} aktiv={f.gruppen.includes(g.id)} onClick={() => setze({ gruppen: umschalten(f.gruppen, g.id) })}>
            {g.label} ({g.anzahl.toLocaleString("de-DE")})
          </Chip>
        ))}
        {!fa ? ["mfh", "wohnung", "haus"].map((g) => (
          <Chip key={g} aktiv={f.gruppen.includes(g)} onClick={() => setze({ gruppen: umschalten(f.gruppen, g) })}>{GRUPPEN_LABEL[g]}</Chip>
        )) : null}
        <Chip aktiv={f.gruppen.length === 0 && f.typen.length === 0} onClick={() => setze({ gruppen: [], typen: [] })}>Alle</Chip>
      </div>

      {/* Werkzeugleiste: Suche · Filter · Sortierung · Ansicht */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Icon name="suche" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            value={qEntwurf}
            onChange={(e) => suchen(e.target.value)}
            placeholder="Suchen: Straße, Ort, PLZ, Gericht, Aktenzeichen …"
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-200"
          />
          {qEntwurf ? (
            <button type="button" onClick={() => { setQEntwurf(""); setze({ q: "" }); }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-900" title="Suche leeren">
              <Icon name="x" size={13} />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setPanelAuf(!panelAuf)}
          aria-expanded={panelAuf}
          className={`flex items-center gap-2 rounded-lg border-2 px-2.5 py-1 text-left shadow-sm transition hover:shadow-md ${
            aktive.length ? "border-indigo-300 bg-indigo-50/60" : "border-zinc-200 bg-white"
          }`}
        >
          <span className={`grid h-7 w-7 place-items-center rounded-md ${aktive.length ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-500"}`}>
            <Icon name="regler" size={14} />
          </span>
          <span className="leading-tight">
            <span className="block text-xs font-semibold text-zinc-900">Filter{aktive.length ? ` · ${aktive.length} aktiv` : ""}</span>
            <span className="block text-[10px] tabular-nums text-zinc-500">{laedt ? "lädt …" : `${gesamt.toLocaleString("de-DE")} Treffer`}</span>
          </span>
          <Icon name="pfeil" size={14} className={`text-zinc-400 transition-transform ${panelAuf ? "rotate-180" : ""}`} />
        </button>

        <div className="flex items-center overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <select
            value={f.sort}
            onChange={(e) => { const s = e.target.value as Sort; setze({ sort: s, dir: SORTIERUNGEN.find((x) => x.id === s)?.dir ?? "asc" }); }}
            className="border-0 bg-transparent py-1.5 pl-2 pr-1 text-xs text-zinc-800 focus:outline-none"
            title="Sortieren nach"
          >
            {SORTIERUNGEN.map((s) => <option key={s.id} value={s.id}>Sortieren: {s.label}</option>)}
          </select>
          <button
            type="button"
            onClick={() => setze({ dir: f.dir === "asc" ? "desc" : "asc" })}
            className="border-l border-zinc-200 px-2 py-1.5 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
            title={f.dir === "asc" ? "Aufsteigend – umkehren" : "Absteigend – umkehren"}
          >
            <Icon name={f.dir === "asc" ? "hoch" : "runter"} size={14} />
          </button>
        </div>

        <div className="ml-auto flex overflow-hidden rounded-lg border border-zinc-200">
          {(["karten", "tabelle"] as Ansicht[]).map((a) => (
            <button key={a} type="button" onClick={() => setAnsicht(a)} title={a === "karten" ? "Kartenansicht" : "Tabellenansicht"}
              className={`px-2 py-1.5 ${ansicht === a ? "bg-indigo-600 text-white" : "bg-white text-zinc-500 hover:text-zinc-900"}`}>
              <Icon name={a} size={14} />
            </button>
          ))}
        </div>
      </div>

      {aktive.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {aktive.map((c) => (
            <span key={c.key} className="inline-flex items-center gap-0.5 rounded-full border border-indigo-200 bg-indigo-50 py-px pl-2 pr-0.5 text-[11px] font-medium text-indigo-900">
              {c.label}
              <button type="button" onClick={() => setF(c.weg(f))} title="Filter entfernen" className="rounded-full p-0.5 text-indigo-400 hover:bg-indigo-100 hover:text-indigo-900">
                <Icon name="x" size={10} />
              </button>
            </span>
          ))}
          <button type="button" onClick={() => setF({ ...STANDARD, sort: f.sort, dir: f.dir })}
            className="inline-flex items-center gap-1 rounded-full px-1.5 text-[11px] text-zinc-500 hover:text-rose-600">
            <Icon name="zurueck" size={11} /> zurücksetzen
          </button>
        </div>
      ) : null}

      {/* Aufklappbares Filterpanel */}
      {panelAuf ? (
        <div className="mt-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-2">
          <div className="mb-2 flex flex-wrap items-center gap-1">
            <span className="mr-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              <Icon name="blitz" size={11} className="text-indigo-500" /> Schnell
            </span>
            {SCHNELL.map((s) => (
              <Pill key={s.id} ton="indigo" title={s.hinweis} aktiv={aktiveSchnell?.id === s.id}
                onClick={() => setF({ ...f, ...OHNE_FILTER, ...s.filter })}>{s.label}</Pill>
            ))}
            {gespeichert.map((v) => (
              <span key={v.id} className="inline-flex items-center rounded-md border border-violet-200 bg-violet-50">
                <button type="button" onClick={() => setF(normalisieren(v.filter))} title="Gespeicherte Ansicht laden"
                  className="inline-flex items-center gap-1 py-0.5 pl-1.5 pr-0.5 text-[11px] font-medium leading-5 text-violet-700">
                  <Icon name="merken" size={11} /> {v.name}
                </button>
                <button type="button" onClick={() => setGespeichert(gespeichert.filter((x) => x.id !== v.id))}
                  className="px-1 text-violet-300 hover:text-violet-700" title="Ansicht entfernen"><Icon name="x" size={10} /></button>
              </span>
            ))}
            <div className="ml-auto flex items-center gap-1">
              {benennen ? (
                <span className="inline-flex items-center gap-1">
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") speichern(); if (e.key === "Escape") setBenennen(false); }}
                    placeholder="Name der Ansicht" className="w-36 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] focus:border-indigo-400 focus:outline-none" />
                  <button type="button" onClick={speichern} className="rounded-md bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold leading-5 text-white">OK</button>
                </span>
              ) : (
                <button type="button" onClick={() => setBenennen(true)} title="Aktuelle Auswahl als eigene Ansicht speichern"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-1.5 py-0.5 text-[11px] text-violet-700 hover:bg-violet-50">
                  <Icon name="merken" size={11} /> Ansicht speichern
                </button>
              )}
              <button type="button" title={zu.length ? "Alle Gruppen aufklappen" : "Alle Gruppen einklappen"}
                onClick={() => setZu(zu.length ? [] : SEKTIONEN)}
                className="grid h-6 w-6 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-400 hover:text-zinc-900">
                <Icon name="tabelle" size={12} />
              </button>
              <button type="button" onClick={() => setPanelAuf(false)} title="Filter einklappen"
                className="grid h-6 w-6 place-items-center rounded-md border border-zinc-200 bg-white text-zinc-400 hover:text-zinc-900">
                <Icon name="pfeil" size={13} className="rotate-180" />
              </button>
            </div>
          </div>

          <div className="columns-1 gap-2 md:columns-2 xl:columns-3">
            {/* Region */}
            <Gruppe id="region" icon="ort" ton="indigo" titel="Bundesland & Region"
              aktiv={(f.region ? 1 : 0) + f.laender.length + (f.plz ? 1 : 0) + f.gerichte.length}
              onLeeren={() => setze({ region: "", laender: [], plz: "", gerichte: [] })}
              zu={zu.includes("region")} onUmschalten={umschaltenGruppe}>
              <Zeile label="Großraum">
                {(fa?.regionen ?? []).map((r) => (
                  <Pill key={r.id} ton="indigo" aktiv={f.region === r.id} anzahl={r.anzahl}
                    onClick={() => setze({ region: f.region === r.id ? "" : r.id, ...(r.id === "rheinruhr" ? { laender: [] } : {}) })}>
                    {r.label}
                  </Pill>
                ))}
              </Zeile>
              <Zeile label="Bundesländer">
                {(fa?.laender ?? []).map((l) => (
                  <Pill key={l.id} ton="indigo" aktiv={f.laender.includes(l.id)} anzahl={l.anzahl} title={l.name}
                    onClick={() => setze({ laender: umschalten(f.laender, l.id), ...(istRheinRuhr ? { region: "" } : {}) })}>
                    {l.name}
                  </Pill>
                ))}
              </Zeile>
              <div className="mt-2">
                <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">PLZ beginnt mit</div>
                <input value={plzEntwurf} onChange={(e) => setPlzEntwurf(e.target.value)}
                  onBlur={() => plzEntwurf !== f.plz && setze({ plz: plzEntwurf.trim() })}
                  onKeyDown={(e) => { if (e.key === "Enter") setze({ plz: plzEntwurf.trim() }); }}
                  placeholder="z. B. 40, 41, 47 oder 45127" className={eingabe} inputMode="numeric" />
              </div>
              <div className="mt-2">
                <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-400">Amtsgerichte</div>
                <div className="relative">
                  <Icon name="suche" size={11} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input value={gerichtSuche} onChange={(e) => setGerichtSuche(e.target.value)} placeholder="Gericht suchen" className={`${eingabe} pl-6`} />
                </div>
                <div className="mt-1 max-h-40 overflow-y-auto pr-0.5">
                  {gerichte.slice(0, 300).map((g) => {
                    const an = f.gerichte.includes(g.id);
                    return (
                      <button key={g.id} type="button" onClick={() => setze({ gerichte: umschalten(f.gerichte, g.id) })}
                        className={`flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left text-[11px] ${an ? "bg-indigo-50 text-indigo-800" : "hover:bg-zinc-100"}`}>
                        <span className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-sm border text-[9px] ${an ? "border-indigo-500 bg-indigo-500 text-white" : "border-zinc-300"}`}>{an ? "✓" : ""}</span>
                        <span className="min-w-0 flex-1 truncate">{g.name}</span>
                        <span className="text-[10px] text-zinc-400">{LAND_KURZ[g.land] ?? g.land}</span>
                        <span className="w-8 text-right tabular-nums text-[10px] text-zinc-400">{g.anzahl}</span>
                      </button>
                    );
                  })}
                  {gerichte.length === 0 ? <div className="px-1 py-1 text-[11px] text-zinc-400">Kein Gericht in dieser Auswahl.</div> : null}
                </div>
              </div>
            </Gruppe>

            {/* Objektart */}
            <Gruppe id="art" icon="haus" ton="emerald" titel="Objektart"
              aktiv={f.gruppen.length + f.typen.length}
              onLeeren={() => setze({ gruppen: [], typen: [] })}
              zu={zu.includes("art")} onUmschalten={umschaltenGruppe}>
              <Zeile label="Gruppen">
                {(fa?.gruppen ?? []).map((g) => (
                  <Pill key={g.id} ton="emerald" aktiv={f.gruppen.includes(g.id)} anzahl={g.anzahl}
                    onClick={() => setze({ gruppen: umschalten(f.gruppen, g.id) })}>{g.label}</Pill>
                ))}
              </Zeile>
              {["mfh", "wohnung", "haus", "gewerbe", "grundstueck", "stellplatz", "sonstige"].map((gr) => {
                const t = (fa?.typen ?? []).filter((x) => x.gruppe === gr);
                if (t.length < 2 && gr !== "sonstige") return null;
                return (
                  <Zeile key={gr} label={GRUPPEN_LABEL[gr]}>
                    {t.map((x) => (
                      <Pill key={x.id} ton="emerald" aktiv={f.typen.includes(x.id)} anzahl={x.anzahl}
                        onClick={() => setze({ typen: umschalten(f.typen, x.id) })}>{x.label}</Pill>
                    ))}
                  </Zeile>
                );
              })}
            </Gruppe>

            {/* Verkehrswert */}
            <Gruppe id="wert" icon="euro" ton="amber" titel="Verkehrswert"
              aktiv={(f.wertMin || f.wertMax ? 1 : 0) + (f.mitWert ? 1 : 0)}
              onLeeren={() => setze({ wertMin: "", wertMax: "", mitWert: false })}
              zu={zu.includes("wert")} onUmschalten={umschaltenGruppe}>
              <Zeile>
                {WERT_STUFEN.map((w) => (
                  <Pill key={w.label} ton="amber" aktiv={f.wertMin === w.min && f.wertMax === w.max}
                    onClick={() => (f.wertMin === w.min && f.wertMax === w.max ? setze({ wertMin: "", wertMax: "" }) : setze({ wertMin: w.min, wertMax: w.max }))}>
                    {w.label}
                  </Pill>
                ))}
              </Zeile>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <input value={minEntwurf} onChange={(e) => setMinEntwurf(e.target.value)} onBlur={wertUebernehmen}
                  onKeyDown={(e) => e.key === "Enter" && wertUebernehmen()} placeholder="von €" inputMode="numeric" className={eingabe} />
                <input value={maxEntwurf} onChange={(e) => setMaxEntwurf(e.target.value)} onBlur={wertUebernehmen}
                  onKeyDown={(e) => e.key === "Enter" && wertUebernehmen()} placeholder="bis €" inputMode="numeric" className={eingabe} />
              </div>
              <Zeile>
                <Pill ton="amber" aktiv={f.mitWert} onClick={() => setze({ mitWert: !f.mitWert })}
                  title="Termine ohne Verkehrswert in der Bekanntmachung ausblenden">nur mit Verkehrswert</Pill>
              </Zeile>
            </Gruppe>

            {/* Termin */}
            <Gruppe id="termin" icon="kalender" ton="sky" titel="Termin"
              aktiv={(f.tage ? 1 : 0) + (f.von || f.bis ? 1 : 0)}
              onLeeren={() => setze({ tage: null, von: "", bis: "" })}
              zu={zu.includes("termin")} onUmschalten={umschaltenGruppe}>
              <Zeile label="In den nächsten">
                {[7, 14, 30, 60, 90].map((t) => (
                  <Pill key={t} ton="sky" aktiv={f.tage === t} onClick={() => setze({ tage: f.tage === t ? null : t })}>{t} Tagen</Pill>
                ))}
              </Zeile>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <label className="text-[10px] text-zinc-500">von
                  <input type="date" value={f.von} onChange={(e) => setze({ von: e.target.value })} className={eingabe} />
                </label>
                <label className="text-[10px] text-zinc-500">bis
                  <input type="date" value={f.bis} onChange={(e) => setze({ bis: e.target.value })} className={eingabe} />
                </label>
              </div>
            </Gruppe>

            {/* Neu */}
            <Gruppe id="neu" icon="stern" ton="violet" titel="Neu im Katalog"
              aktiv={f.neuTage ? 1 : 0} onLeeren={() => setze({ neuTage: null })}
              zu={zu.includes("neu")} onUmschalten={umschaltenGruppe}>
              <Zeile label="Erstmals veröffentlicht in den letzten">
                {[1, 3, 7, 14, 30].map((t) => (
                  <Pill key={t} ton="violet" aktiv={f.neuTage === t} onClick={() => setze({ neuTage: f.neuTage === t ? null : t })}>
                    {t === 1 ? "24 Stunden" : `${t} Tagen`}
                  </Pill>
                ))}
              </Zeile>
            </Gruppe>
          </div>
        </div>
      ) : null}

      {fehler ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{fehler}</div> : null}
      {hinweis ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{hinweis}</div> : null}

      {/* Admin: Abruf */}
      {daten?.istAdmin ? (
        <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 text-xs text-zinc-600">
              <div className="font-medium text-zinc-800">Abruf vom Portal (nur für Admins sichtbar)</div>
              {daten.abrufLaeuft && daten.abrufFortschritt ? (
                <div className="mt-0.5 text-indigo-700">
                  Abruf läuft: {daten.abrufFortschritt.fertig} von {daten.abrufFortschritt.gesamt} Ländern
                  {daten.abrufFortschritt.aktuell ? ` · gerade ${LAND_NAME[daten.abrufFortschritt.aktuell] ?? daten.abrufFortschritt.aktuell}` : ""} …
                </div>
              ) : abrufInfo ? (
                <div className="mt-0.5 text-emerald-700">{abrufInfo}</div>
              ) : null}
              {daten.abrufFehler ? (
                <div className="mt-0.5 break-words text-red-700">
                  Fehler beim letzten Versuch{daten.abrufVersuchAm ? ` (${termin(daten.abrufVersuchAm)})` : ""}: {daten.abrufFehler}
                </div>
              ) : !daten.abrufLaeuft ? (
                <div className="mt-0.5">
                  {daten.stand ? `Letzter erfolgreicher Abruf: ${termin(daten.stand)}.` : "Noch kein erfolgreicher Abruf."}
                  {` Katalog: ${daten.katalogGesamt.toLocaleString("de-DE")} kommende Termine bundesweit.`}
                </div>
              ) : null}
            </div>
            <button type="button" onClick={jetztAbrufen} disabled={!!daten.abrufLaeuft}
              className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
              {daten.abrufLaeuft ? "Abruf läuft …" : "Alle Länder jetzt abrufen"}
            </button>
          </div>
          {daten.adminLaender ? (
            <details className="mt-2">
              <summary className="cursor-pointer text-[11px] text-zinc-500 hover:text-zinc-800">Stand je Bundesland</summary>
              <div className="mt-1 grid gap-x-4 gap-y-0.5 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
                {daten.adminLaender.map((l) => (
                  <div key={l.id} className={`flex justify-between gap-2 ${l.fehler ? "text-red-700" : "text-zinc-600"}`} title={l.fehler ?? l.name}>
                    <span>{l.name}</span>
                    <span className="tabular-nums">
                      {l.aktiv.toLocaleString("de-DE")}
                      {l.letzterAbruf ? ` · ${new Date(l.letzterAbruf).toLocaleDateString("de-DE")}` : " · nie"}
                      {l.fehler ? " · Fehler" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </details>
          ) : null}
        </div>
      ) : null}

      {/* Ergebnisse */}
      {laedt && !daten ? (
        <div className="mt-6 text-sm text-zinc-500">Lade Termine …</div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-xl bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500">
          {daten?.stand
            ? aktive.length || f.gruppen.length
              ? <>Für diese Auswahl gibt es gerade keinen Termin. <button type="button" className="text-indigo-600 underline" onClick={() => setF({ ...STANDARD, ...OHNE_FILTER, sort: f.sort, dir: f.dir })}>Alle Filter aufheben</button></>
              : "Gerade steht kein Termin an."
            : daten?.abrufGestoert
              ? "Die Terminliste konnte noch nicht vom Portal der Gerichte abgerufen werden. Der Abruf wird automatisch wiederholt."
              : "Die Terminliste wird gerade zum ersten Mal abgerufen. Bitte in ein paar Minuten noch einmal nachsehen."}
        </div>
      ) : ansicht === "tabelle" ? (
        <div className={`mt-4 overflow-x-auto rounded-xl border border-zinc-200 ${laedt ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                {([
                  ["Termin", "termin"], ["Objekt", "art"], ["Ort", "ort"], ["Land", "land"], ["Gericht · Az.", "gericht"],
                  ["Verkehrswert", "wert"], ["5/10", null], ["7/10", null], ["", null]
                ] as [string, Sort | null][]).map(([label, s], i) => (
                  <th key={i} className={`px-3 py-2 font-medium ${i >= 5 && i <= 7 ? "text-right" : ""}`}>
                    {s ? (
                      <button type="button" onClick={() => sortiereNach(s)}
                        className={`inline-flex items-center gap-1 ${f.sort === s ? "text-indigo-700" : "hover:text-zinc-900"}`} title={`Nach ${label} sortieren`}>
                        {label}
                        {f.sort === s ? <Icon name={f.dir === "asc" ? "hoch" : "runter"} size={11} /> : null}
                      </button>
                    ) : label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-zinc-700">
              {items.map((z) => (
                <tr key={z.id} className="hover:bg-zinc-50">
                  <td className="whitespace-nowrap px-3 py-2">
                    {z.auctionDate ? <><div>{terminKurz(z.auctionDate)}</div><div className="text-[10px] text-indigo-600">{tageBisText(z.auctionDate)}</div></> : "offen"}
                  </td>
                  <td className="max-w-[240px] px-3 py-2">
                    <div className="truncate font-medium text-zinc-900" title={z.objectType}>
                      {z.objectType}
                      {z.neu ? <span className="ml-1 rounded bg-violet-100 px-1 text-[9px] font-semibold text-violet-700">NEU</span> : null}
                    </div>
                  </td>
                  <td className="max-w-[240px] px-3 py-2">
                    <Adresse adresse={z.address} ersatz={z.city ?? "—"} className="text-[11px]" />
                  </td>
                  <td className="px-3 py-2" title={LAND_NAME[z.land]}>{LAND_KURZ[z.land] ?? z.land}</td>
                  <td className="whitespace-nowrap px-3 py-2">{z.court}{z.caseNumber ? <div className="text-[10px] text-zinc-400">{z.caseNumber}</div> : null}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-zinc-900">{z.marketValue ? eur(z.marketValue) : "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{z.halb ? eur(z.halb) : "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{z.sieben ? eur(z.sieben) : "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button type="button" onClick={() => setOffen(z)} className="mr-2 text-indigo-600 hover:underline">Bekanntmachung</button>
                    <Link href={`/deal-radar/${z.id}`} className="mr-2 text-amber-700 hover:underline">Szenarien</Link>
                    {dealVon(z.id) ? (
                      <Link href={`/property/${dealVon(z.id)}`} className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                        title="Beobachtet – der Termin steht im Kalender">★ Beobachtet</Link>
                    ) : (
                      <>
                        <button type="button" disabled={merkt !== null} onClick={() => beobachten(z)}
                          className="mr-2 rounded-md px-2 py-1 text-[11px] font-semibold text-zinc-700 ring-1 ring-zinc-200 hover:bg-amber-50 hover:text-amber-800 disabled:opacity-50"
                          title="Beobachten – der Versteigerungstermin erscheint im Kalender">
                          {merkt === z.id ? "…" : "☆ Beobachten"}
                        </button>
                        <button type="button" disabled={holt !== null} onClick={() => uebernehmen(z.id)}
                          className="rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                          {holt === z.id ? "…" : "In Deals"}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3 ${laedt ? "opacity-60" : ""}`}>
          {items.map((z) => (
            <article key={z.id} className="flex flex-col rounded-xl border border-zinc-200 p-4">
              <HausFoto listingId={z.id} adresse={z.address} hoehe="h-32" className="-mx-1 -mt-1 mb-3" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-zinc-900" title={z.objectType}>{z.objectType}</div>
                  <Adresse adresse={z.address} ersatz={`Amtsgericht ${z.court}`} />
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {z.auctionDate ? (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">{tageBisText(z.auctionDate)}</span>
                  ) : null}
                  <span className="flex gap-1">
                    {z.neu ? <span className="rounded bg-violet-100 px-1 text-[10px] font-semibold text-violet-700">NEU</span> : null}
                    <span className="rounded bg-zinc-100 px-1 text-[10px] font-medium text-zinc-600" title={LAND_NAME[z.land]}>{LAND_KURZ[z.land] ?? z.land}</span>
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <div className="text-[11px] uppercase tracking-wide text-zinc-400">Verkehrswert</div>
                <div className="text-xl font-bold tabular-nums text-zinc-900">{z.marketValue ? eur(z.marketValue) : "nicht angegeben"}</div>
              </div>
              {z.marketValue && z.halb && z.sieben ? (
                <div className="mt-2">
                  <div className="relative h-2 rounded-full bg-zinc-100">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-200" style={{ width: "70%" }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: "50%" }} />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
                    <span>5/10: <b className="text-zinc-700">{eur(z.halb)}</b></span>
                    <span>7/10: <b className="text-zinc-700">{eur(z.sieben)}</b></span>
                  </div>
                </div>
              ) : null}

              <div className="mt-3 space-y-0.5 text-xs text-zinc-600">
                <div>{z.auctionDate ? termin(z.auctionDate) : "Termin offen"}</div>
                <div>Amtsgericht {z.court}{z.caseNumber ? ` · ${z.caseNumber}` : ""}</div>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                {dealVon(z.id) ? (
                  <Link href={`/property/${dealVon(z.id)}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                    title="Beobachtet – der Versteigerungstermin steht im Kalender. Klick öffnet den Deal.">
                    ★ Beobachtet{z.auctionDate ? " · im Kalender" : ""}
                  </Link>
                ) : (
                  <>
                    <button type="button" disabled={holt !== null} onClick={() => uebernehmen(z.id)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                      {holt === z.id ? "Wird übernommen …" : "In meine Deals"}
                    </button>
                    <button type="button" disabled={merkt !== null} onClick={() => beobachten(z)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-200 hover:bg-amber-50 hover:text-amber-800 hover:ring-amber-200 disabled:opacity-50"
                      title="Beobachten – Sie bleiben im Katalog, der Versteigerungstermin erscheint im Kalender">
                      {merkt === z.id ? "…" : "☆ Beobachten"}
                    </button>
                  </>
                )}
                <button type="button" onClick={() => setOffen(z)} className="text-xs text-indigo-600 hover:underline">
                  Bekanntmachung
                </button>
                <Link href={`/deal-radar/${z.id}`} className="ml-auto text-xs font-medium text-amber-700 hover:underline" title="Fix & Flip und Buy & Hold durchrechnen">
                  Szenarien
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {items.length > 0 && items.length < gesamt ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setAnzahl(Math.min(600, anzahl + 30))} disabled={laedt || anzahl >= 600}
            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50">
            {laedt ? "Lädt …" : "Weitere 30 anzeigen"}
          </button>
          <span className="text-xs text-zinc-500">
            {items.length.toLocaleString("de-DE")} von {gesamt.toLocaleString("de-DE")} angezeigt
            {anzahl >= 600 ? " · für mehr bitte die Auswahl eingrenzen" : ""}
          </span>
        </div>
      ) : null}

      {offen ? (
        <ZvgBekanntmachungDialog
          pfad={`/zvg/bekanntmachung/${offen.zvgId}?land=${offen.land}`}
          titel={`${offen.objectType.split(",")[0]}${offen.city ? ` in ${offen.city}` : ""}`}
          onClose={() => setOffen(null)}
        />
      ) : null}

      <p className="mt-4 text-[11px] leading-relaxed text-zinc-400">
        Quelle: zvg-portal.de, die amtliche Veröffentlichung der Gerichte aller Bundesländer. Maßgeblich ist allein die
        Bekanntmachung des Gerichts. 5/10 und 7/10 sind die Wertgrenzen des ersten Termins, gerechnet aus dem Verkehrswert;
        ob ein Termin der erste ist, steht in der Bekanntmachung. Keine Rechts- oder Anlageberatung.
      </p>
    </section>
  );
}
