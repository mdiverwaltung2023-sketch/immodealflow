"use client";

// Deal-Radar: oeffnet direkt mit den Top-Kandidaten. Vorlieben und neue Suche nur als Knopf.

import { HausFoto } from "@/components/HausFoto";
import { Adresse } from "@/components/KartenLink";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { ZvgBekanntmachungDialog } from "@/components/ZvgBekanntmachung";
import VorliebenDialog from "./VorliebenDialog";
import SuchfilterDialog from "./SuchfilterDialog";
import ImmoMetricaZugang from "./ImmoMetricaZugang";
import { ScoreRing, eur, eurKurz, pct, FARBE } from "./Diagramme";
import {
  ARTEN, LAND_KURZ, LAND_NAME, QUELLEN, STRATEGIE_TEXT, filterText, quelleVon, tageBis, terminText, vorTagen,
  type Kandidat, type QuelleId, type RadarAntwort, type Suchfilter
} from "./typen";


function QuelleBadge({ q }: { q: QuelleId }) {
  const m = QUELLEN.find((x) => x.id === q)!;
  return (
    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold" style={{ background: m.hell, color: m.text }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: m.farbe }} />{m.kurz}
    </span>
  );
}

const SCHRITTE = [
  "Katalog nach Ihren Vorlieben filtern",
  "Bekanntmachungen der besten Treffer lesen",
  "KI schätzt Miete, Verkaufspreis und Sanierung",
  "Fix & Flip und Buy & Hold durchrechnen"
];

function Radar() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
      <circle cx="36" cy="36" r="34" fill="#eef2ff" />
      {[12, 22, 32].map((r) => <circle key={r} cx="36" cy="36" r={r} fill="none" stroke="#c7d2fe" />)}
      <g style={{ transformOrigin: "36px 36px", animation: "spin 2.4s linear infinite" }}>
        <path d="M36 36 L36 2 A34 34 0 0 1 66 22 Z" fill="#6366f1" opacity="0.35" />
        <line x1="36" y1="36" x2="36" y2="2" stroke="#4f46e5" strokeWidth="2" />
      </g>
      <circle cx="50" cy="24" r="3" fill="#059669" />
      <circle cx="22" cy="44" r="2.5" fill="#d97706" />
    </svg>
  );
}

function Kennzahl({ titel, farbe, haupt, neben, gut }: { titel: string; farbe: string; haupt: string; neben: string; gut: boolean | null }) {
  return (
    <div className="rounded-lg border border-zinc-100 bg-zinc-50/70 p-2">
      <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide" style={{ color: farbe }}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: farbe }} />{titel}
      </div>
      <div className={`mt-0.5 text-sm font-bold tabular-nums ${gut === false ? "text-rose-700" : "text-zinc-900"}`}>{haupt}</div>
      <div className="text-[11px] tabular-nums text-zinc-500">{neben}</div>
    </div>
  );
}

function BeobachtenKnopf({ k, dealId, onBeobachten }: { k: Kandidat; dealId: string | null; onBeobachten: () => Promise<void> }) {
  const [holt, setHolt] = useState(false);
  const zvg = quelleVon(k) === "ZVG";
  if (dealId) {
    return (
      <Link href={`/property/${dealId}`} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
        title={zvg ? "Beobachtet – der Versteigerungstermin steht im Kalender" : "Beobachtet – zum Deal"}>
        ★ Beobachtet{zvg && k.auctionDate ? " · im Kalender" : ""}
      </Link>
    );
  }
  return (
    <button type="button" disabled={holt}
      onClick={async () => { setHolt(true); try { await onBeobachten(); } finally { setHolt(false); } }}
      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-zinc-700 ring-1 ring-zinc-200 hover:bg-amber-50 hover:text-amber-800 hover:ring-amber-200 disabled:opacity-60"
      title={zvg ? "Als Deal beobachten – mit allen Daten; der Versteigerungstermin erscheint im Kalender" : "Als Deal beobachten – mit allen Daten"}>
      {holt ? "…" : "☆ Beobachten"}
    </button>
  );
}

function KandidatKarte({ k, rang, onBekanntmachung, dealId, onBeobachten }: {
  k: Kandidat; rang: number; onBekanntmachung: () => void; dealId: string | null; onBeobachten: () => Promise<void>;
}) {
  const kz = k.kennzahlen;
  const ki = k.ki;
  const q = quelleVon(k);
  const zvg = q === "ZVG";
  const farbe = QUELLEN.find((x) => x.id === q)!.farbe;
  return (
    <article className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:shadow-md" style={{ borderTop: `3px solid ${farbe}` }}>
      <HausFoto listingId={k.id} adresse={k.address} className="-mx-1 -mt-1 mb-3" />
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <ScoreRing wert={k.score} />
          <span className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-zinc-900 text-[10px] font-bold text-white">{rang}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-zinc-900" title={k.objectType}>{k.objectType}</div>
          <Adresse adresse={k.address ?? (k.plz && k.city ? `${k.plz} ${k.city}` : null)} ersatz={zvg ? `Amtsgericht ${k.court}` : null} />
          <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
            <QuelleBadge q={q} />
            {k.filter ? <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-medium text-white" title="Gefunden über diesen Suchfilter">{k.filter}</span> : null}
            {k.entfernungKm != null ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">{k.entfernungKm} km</span> : null}
            {k.land ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600" title={LAND_NAME[k.land]}>{LAND_KURZ[k.land] ?? k.land}</span> : null}
            {zvg && k.auctionDate ? <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">Termin {tageBis(k.auctionDate)}</span> : null}
            {!zvg && k.eingang ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">gefunden {vorTagen(k.eingang)}</span> : null}
            {k.kontakt === "gesendet" ? <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">angeschrieben</span> : null}
            {ki && ki.strategie !== "KEINE" ? (
              <span className="rounded px-1.5 py-0.5 font-medium" style={{ background: ki.strategie === "HOLD" ? "#eef2ff" : "#fffbeb", color: ki.strategie === "HOLD" ? FARBE.hold : "#b45309" }}>
                KI: {STRATEGIE_TEXT[ki.strategie]}
              </span>
            ) : null}
            {k.detail?.teilungsversteigerung ? <span className="rounded bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700">Teilungsversteigerung</span> : null}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-x-3 text-xs">
        <div><span className="text-zinc-400">{zvg ? "Verkehrswert" : "Angebotspreis"}</span><div className="font-semibold tabular-nums text-zinc-900">{k.marketValue ? eur(k.marketValue) : "–"}</div></div>
        <div>
          <span className="text-zinc-400">{zvg ? "Gebot (70 %)" : `Kaufpreis (${q === "IMMOSCOUT24" ? "95" : "93"} %)`}</span>
          <div className="font-semibold tabular-nums text-zinc-900">{kz ? eur(kz.gebot) : k.marketValue ? eur(k.marketValue * (zvg ? 0.7 : q === "IMMOSCOUT24" ? 0.95 : 0.93)) : "–"}</div>
        </div>
      </div>

      {kz ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Kennzahl titel="Fix & Flip" farbe={FARBE.flip} haupt={`${eurKurz(kz.flipGewinn)} Gewinn`} neben={`${pct(kz.flipRenditeJahr, 0)} p. a. aufs EK`} gut={kz.flipGewinn > 0} />
          <Kennzahl titel="Buy & Hold" farbe={FARBE.hold} haupt={`${pct(kz.holdBrutto)} brutto`} neben={`${kz.holdCashflowMonat >= 0 ? "+" : ""}${eur(kz.holdCashflowMonat)}/Mon. n. St.`} gut={kz.holdBrutto >= 0.045} />
        </div>
      ) : (
        <div className="mt-3 rounded-lg bg-zinc-50 px-2 py-1.5 text-[11px] text-zinc-500">Noch keine Schätzung – im Szenario-Studio wird sie nachgeholt.</div>
      )}

      {ki?.begruendung ? <p className="mt-3 text-xs leading-relaxed text-zinc-700">{ki.begruendung}</p> : null}
      {ki?.risiken?.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {ki.risiken.slice(0, 3).map((r) => <span key={r} className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] text-amber-800">⚠ {r}</span>)}
        </div>
      ) : null}

      <div className="mt-auto flex items-center gap-2 pt-4">
        <Link href={`/deal-radar/${k.id}`} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
          Szenarien analysieren
        </Link>
        <BeobachtenKnopf k={k} dealId={dealId} onBeobachten={onBeobachten} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {zvg ? (
          <button type="button" onClick={onBekanntmachung} className="text-indigo-600 hover:underline">Bekanntmachung</button>
        ) : k.url ? (
          <a href={k.url} target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: farbe }}>Anzeige öffnen ↗</a>
        ) : null}
        {zvg && k.auctionDate ? <span className="ml-auto text-[10px] text-zinc-400">{terminText(k.auctionDate)}</span> : null}
      </div>
    </article>
  );
}

export default function RadarDashboard() {
  const apiFetch = useApiFetch();
  const [daten, setDaten] = useState<RadarAntwort | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);
  const [offen, setOffen] = useState<Kandidat | null>(null);
  const [alle, setAlle] = useState(false);
  const [schritt, setSchritt] = useState(0);
  const [reiter, setReiter] = useState<"ALLE" | QuelleId>("ALLE");
  const [holtMarkt, setHoltMarkt] = useState(false);
  const [marktInfo, setMarktInfo] = useState<string | null>(null);
  const [beobachtetLokal, setBeobachtetLokal] = useState<Record<string, string>>({});
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [filterOffen, setFilterOffen] = useState<{ f: Suchfilter; neu: boolean } | null>(null);
  const [filterSpeichert, setFilterSpeichert] = useState(false);
  const [filterGeaendert, setFilterGeaendert] = useState(false);

  async function beobachten(k: Kandidat) {
    const zvg = quelleVon(k) === "ZVG";
    const res = await apiFetch(zvg ? `/zvg/${k.id}/uebernehmen` : `/radar/markt/${k.id}/uebernehmen`, { method: "POST" });
    const j = (await res.json().catch(() => ({}))) as { propertyId?: string; error?: string };
    if (!res.ok || !j.propertyId) { setHinweis(j.error ?? "Beobachten hat nicht geklappt"); return; }
    setBeobachtetLokal((m) => ({ ...m, [k.id]: j.propertyId! }));
    setHinweis(zvg && k.auctionDate ? "Beobachtet – mit allen Daten unter „Objekt beobachten“, der Versteigerungstermin steht im Kalender." : "Beobachtet – mit allen Daten unter „Objekt beobachten“.");
    setTimeout(() => setHinweis(null), 5000);
  }

  async function marktHolen() {
    setHoltMarkt(true);
    setMarktInfo(null);
    try {
      const res = await apiFetch("/radar/markt/sync", { method: "POST" });
      const j = (await res.json().catch(() => ({}))) as { error?: string; gelesen?: number; neu?: number };
      if (!res.ok) throw new Error(j.error || `Abruf fehlgeschlagen (${res.status})`);
      setMarktInfo(`${j.gelesen ?? 0} Angebote von immoMetrica geholt, ${j.neu ?? 0} neu. Für die Bewertung „Neu suchen“.`);
      void laden();
    } catch (e) {
      setMarktInfo(e instanceof Error ? e.message : "Abruf fehlgeschlagen");
    } finally {
      setHoltMarkt(false);
    }
  }

  const laden = useCallback(async () => {
    try {
      const res = await apiFetch("/radar");
      if (!res.ok) throw new Error(`Deal-Radar konnte nicht geladen werden (${res.status})`);
      setDaten((await res.json()) as RadarAntwort);
      setFehler(null);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Deal-Radar konnte nicht geladen werden");
    }
  }, [apiFetch]);

  useEffect(() => { void laden(); }, [laden]);

  // Waehrend der Suche alle 4 s nachsehen; Schritte-Anzeige laeuft mit
  useEffect(() => {
    if (daten?.status !== "laeuft") { setSchritt(0); return; }
    const t = window.setTimeout(() => void laden(), 4000);
    const s = window.setInterval(() => setSchritt((x) => Math.min(SCHRITTE.length - 1, x + 1)), 15000);
    return () => { window.clearTimeout(t); window.clearInterval(s); };
  }, [daten, laden]);

  // Suchfilter: immer die ganze Liste speichern (PUT /radar/vorlieben { filter })
  async function filterSpeichern(liste: Suchfilter[]): Promise<boolean> {
    setFilterSpeichert(true);
    try {
      const res = await apiFetch("/radar/vorlieben", { method: "PUT", body: JSON.stringify({ filter: liste }) });
      const j = (await res.json().catch(() => ({}))) as { error?: string; vorlieben?: RadarAntwort["vorlieben"] };
      if (!res.ok || !j.vorlieben) throw new Error(j.error || `Speichern fehlgeschlagen (${res.status})`);
      setDaten((d) => (d ? { ...d, vorlieben: j.vorlieben! } : d));
      setFilterGeaendert(true);
      return true;
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Speichern fehlgeschlagen");
      return false;
    } finally {
      setFilterSpeichert(false);
    }
  }

  async function suchen() {
    setFehler(null);
    setFilterGeaendert(false);
    const res = await apiFetch("/radar/lauf", { method: "POST" });
    if (!res.ok && res.status !== 409) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setFehler(j.error || `Suche konnte nicht gestartet werden (${res.status})`);
      return;
    }
    setDaten((d) => (d ? { ...d, status: "laeuft" } : d));
    window.setTimeout(() => void laden(), 1500);
  }

  if (!daten) {
    return <div className="p-6 text-sm text-zinc-500">{fehler ?? "Lade Deal-Radar …"}</div>;
  }

  const v = daten.vorlieben.wirksam;
  const erg = daten.ergebnis;
  const alleKandidaten = (erg?.kandidaten ?? []).filter((k) => k.score > 0);
  const kandidaten = reiter === "ALLE" ? alleKandidaten : alleKandidaten.filter((k) => quelleVon(k) === reiter);
  const markt = daten.quellen?.markt ?? null;
  const sichtbareQuellen = QUELLEN.filter((q) => q.id === "ZVG" || !!markt);
  const anzahlIn = (q: QuelleId) => alleKandidaten.filter((k) => quelleVon(k) === q).length;
  const katalogIn = (q: QuelleId) => (q === "ZVG" ? daten.quellen?.ZVG.aktiv ?? 0 : markt?.quellen[q]?.aktiv ?? 0);
  const top = kandidaten.slice(0, 6);
  const rest = kandidaten.slice(6);
  const laeuft = daten.status === "laeuft";

  const vorliebenChips = [
    STRATEGIE_TEXT[v.strategie],
    v.steuerModus === "GMBH" ? "über GmbH" : "privat",
    v.eigenkapital != null ? `${eurKurz(v.eigenkapital)} Eigenkapital` : null
  ].filter(Boolean) as string[];
  const suchfilter = v.filter ?? [];
  const portalIds = sichtbareQuellen.map((q) => q.id);
  // In welchem Portal schalten die Filter-Knoepfe? Im Reiter eines Portals dort; gibt es nur eines, dann das.
  const schaltPortal: QuelleId | null = reiter !== "ALLE" ? reiter : portalIds.length === 1 ? portalIds[0] : null;
  const filterUmschalten = (f: Suchfilter, p: QuelleId) =>
    void filterSpeichern(suchfilter.map((x) => (x.id !== f.id ? x : { ...x, portale: x.portale.includes(p) ? x.portale.filter((q) => q !== p) : [...x.portale, p] })));
  const neuerFilter = (): Suchfilter => ({
    id: `f${Date.now().toString(36)}`, name: "", portale: schaltPortal ? [schaltPortal] : [...portalIds], gebiet: "UMKREIS", laender: [],
    homePlz: v.homePlz, radiusKm: 50, regionen: [], arten: [], minPreis: null, maxPreis: null
  });
  const aussortiert = Object.values(erg?.jeQuelle ?? {}).reduce((s, q) => s + (q.regeln ?? 0), 0);

  // Kein Standort/keine Region: Vorlieben direkt auf der Seite abfragen
  if (!daten.vorlieben.vollstaendig && !erg) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <div className="text-2xl font-semibold text-zinc-900">Deal-Radar</div>
          <div className="mt-1 text-sm text-zinc-500">
            Die KI sucht aus allen Zwangsversteigerungen in Deutschland die Objekte, die zu Ihnen passen, und rechnet Fix &amp; Flip und
            Buy &amp; Hold durch. Dafür braucht sie einmal Ihre Vorlieben.
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <VorliebenDialog vorlieben={daten.vorlieben} eingebettet onGespeichert={(neu) => { setDaten({ ...daten, vorlieben: neu }); void suchen(); }} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <style>{"@keyframes spin{to{transform:rotate(360deg)}}"}</style>
      {hinweis ? <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-zinc-900 px-5 py-3 text-sm text-white shadow-2xl">{hinweis}</div> : null}

      {/* Kopf */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-2xl font-semibold text-zinc-900">Deal-Radar</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {vorliebenChips.map((c) => <span key={c} className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-700">{c}</span>)}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setDialog(true)} className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50">
            Vorlieben
          </button>
          <button type="button" onClick={suchen} disabled={laeuft} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {laeuft ? "Sucht …" : erg ? "Neu suchen" : "Kandidaten suchen"}
          </button>
        </div>
      </div>

      {/* Suchfilter: Knoepfe, je Portal an- und abschaltbar */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Suchfilter</span>
          {suchfilter.map((f) => {
            const q = schaltPortal ? QUELLEN.find((x) => x.id === schaltPortal)! : null;
            const an = schaltPortal ? f.portale.includes(schaltPortal) : f.portale.some((p) => portalIds.includes(p));
            return (
              <span key={f.id} className="inline-flex overflow-hidden rounded-full border text-xs"
                style={an ? { borderColor: q?.farbe ?? "#18181b", background: q?.hell ?? "#f4f4f5" } : { borderColor: "#e4e4e7", background: "#fff" }}>
                <button type="button" disabled={filterSpeichert}
                  onClick={() => (schaltPortal ? filterUmschalten(f, schaltPortal) : setFilterOffen({ f, neu: false }))}
                  title={`${filterText(f)}${schaltPortal ? ` – klicken zum ${an ? "Abschalten" : "Einschalten"} bei ${q!.name}` : " – klicken zum Bearbeiten"}`}
                  className={`flex items-center gap-1.5 py-1.5 pl-3 pr-2 font-medium ${an ? "text-zinc-900" : "text-zinc-400"}`}>
                  {schaltPortal ? <span className="h-2 w-2 rounded-full" style={{ background: an ? q!.farbe : "#d4d4d8" }} /> : null}
                  {f.name}
                  {!schaltPortal ? (
                    <span className="flex gap-0.5">
                      {sichtbareQuellen.map((x) => <span key={x.id} title={x.name} className="h-1.5 w-1.5 rounded-full" style={{ background: f.portale.includes(x.id) ? x.farbe : "#e4e4e7" }} />)}
                    </span>
                  ) : null}
                </button>
                <button type="button" onClick={() => setFilterOffen({ f, neu: false })} title="Suchfilter bearbeiten"
                  className="border-l border-zinc-200/70 px-2 text-zinc-400 hover:text-zinc-900">✎</button>
              </span>
            );
          })}
          <button type="button" onClick={() => setFilterOffen({ f: neuerFilter(), neu: true })}
            className="rounded-full border border-dashed border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:border-zinc-400 hover:text-zinc-900">
            + Suchfilter
          </button>
        </div>
        <div className="mt-1.5 text-[11px] text-zinc-500">
          {schaltPortal
            ? `Klick schaltet einen Filter bei „${QUELLEN.find((x) => x.id === schaltPortal)!.name}“ an oder ab. Ein Objekt erscheint, wenn es einen eingeschalteten Filter besteht.`
            : "Zum An- und Abschalten den Reiter eines Portals wählen. Die Punkte zeigen, wo ein Filter eingeschaltet ist."}
        </div>
        {filterGeaendert && !laeuft ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Suchfilter geändert – die Liste unten ist noch vom letzten Suchlauf.
            <button type="button" onClick={suchen} className="rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700">Jetzt neu suchen</button>
          </div>
        ) : null}
      </div>

      {/* Quellen-Reiter: was gehoert wozu */}
      {sichtbareQuellen.length > 1 ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setReiter("ALLE")}
              className={`rounded-xl border px-3 py-2 text-left text-sm transition ${reiter === "ALLE" ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"}`}>
              <div className="font-semibold">Alle Quellen</div>
              <div className={`text-[11px] ${reiter === "ALLE" ? "text-zinc-300" : "text-zinc-500"}`}>{alleKandidaten.length} Kandidaten</div>
            </button>
            {sichtbareQuellen.map((q) => {
              const an = reiter === q.id;
              return (
                <button key={q.id} type="button" onClick={() => setReiter(q.id)}
                  className="rounded-xl border px-3 py-2 text-left text-sm transition hover:shadow-sm"
                  style={an ? { borderColor: q.farbe, background: q.hell } : { borderColor: "#e4e4e7", background: "#fff" }}>
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: an ? q.text : "#3f3f46" }}>
                    <span className="h-2 w-2 rounded-full" style={{ background: q.farbe }} />{q.name}
                  </div>
                  <div className="text-[11px] text-zinc-500">{anzahlIn(q.id)} Kandidaten · {katalogIn(q.id).toLocaleString("de-DE")} im Katalog</div>
                </button>
              );
            })}
          </div>

          {reiter !== "ALLE" ? (() => {
            const q = QUELLEN.find((x) => x.id === reiter)!;
            const st = reiter !== "ZVG" ? markt?.quellen[reiter as "KLEINANZEIGEN" | "IMMOSCOUT24"] : null;
            const leer = reiter !== "ZVG" && (st?.aktiv ?? 0) === 0;
            return (
              <div className="rounded-2xl border p-4" style={{ borderColor: q.farbe + "55", background: q.hell }}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-2xl">
                    <div className="text-sm font-semibold" style={{ color: q.text }}>{q.name}</div>
                    <p className="mt-0.5 text-xs text-zinc-700">{q.woher}</p>
                    <ul className="mt-2 grid gap-x-4 gap-y-0.5 text-[11px] text-zinc-600 sm:grid-cols-2">
                      {q.funktionen.map((f) => <li key={f}>✓ {f}</li>)}
                    </ul>
                  </div>
                  <div className="shrink-0 text-right text-xs text-zinc-600">
                    {reiter === "ZVG" ? (
                      <>
                        <div><b className="text-zinc-900">{(daten.quellen?.ZVG.aktiv ?? 0).toLocaleString("de-DE")}</b> kommende Termine</div>
                        {daten.quellen?.ZVG.stand ? <div>Abruf {new Date(daten.quellen.ZVG.stand).toLocaleDateString("de-DE")}</div> : null}
                        <Link href="/auctions" className="mt-1 inline-block hover:underline" style={{ color: q.text }}>Zum Versteigerungskatalog →</Link>
                      </>
                    ) : (
                      <>
                        <div><b className="text-zinc-900">{st?.aktiv ?? 0}</b> aktuelle Angebote</div>
                        <div>{st?.letzterEingang ? `neuestes ${vorTagen(st.letzterEingang)}` : "noch keine Angebote"}</div>
                        {markt?.kontingent?.used != null ? (
                          <div className={markt.kontingent.hidden ? "text-amber-700" : ""}>
                            immoMetrica: {markt.kontingent.used} von {markt.kontingent.limit ?? 600} Objekten im Monat
                          </div>
                        ) : null}
                        {markt?.eingerichtet ? <button type="button" onClick={marktHolen} disabled={holtMarkt}
                          className="mt-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-60" style={{ background: q.farbe }}>
                          {holtMarkt ? "holt …" : "Jetzt holen"}
                        </button> : null}
                        <div className="mt-1"><a href="https://www.immometrica.com/de/searches" target="_blank" rel="noopener noreferrer" className="hover:underline" style={{ color: q.text }}>Suchen in immoMetrica ↗</a></div>
                      </>
                    )}
                  </div>
                </div>
                {reiter !== "ZVG" && markt ? (
                  <ImmoMetricaZugang
                    key={String(markt.eingerichtet)}
                    eingerichtet={markt.eingerichtet} zugang={markt.zugang ?? null} praefix={markt.praefix ?? "Oikos"} farbe={q.farbe}
                    onGeaendert={(t) => { setMarktInfo(t); void laden(); }}
                  />
                ) : null}
                {marktInfo && reiter !== "ZVG" ? <div className="mt-2 text-xs text-zinc-700">{marktInfo}</div> : null}
                {markt?.abrufFehler && reiter !== "ZVG" ? <div className="mt-2 text-xs text-rose-700">Letzter Abruf von immoMetrica: {markt.abrufFehler}</div> : null}
                {leer && markt?.eingerichtet ? (
                  <div className="mt-3 rounded-xl border border-dashed bg-white/70 p-3 text-xs text-zinc-700" style={{ borderColor: q.farbe + "88" }}>
                    <b>So kommen Anzeigen hier an:</b>{" "}
                    {"In immoMetrica eine Suche speichern, deren Name mit „Oikos“ beginnt (z. B. „Oikos ETW Ruhrgebiet bis 80.000 €“: Kaufen, Objektart, Ort mit Umkreis, Preis). Oikos holt daraus alle 30 Minuten nur neue Angebote – so bleibt das Kontingent von 600 Objekten im Monat geschont."}
                  </div>
                ) : null}
              </div>
            );
          })() : null}
        </div>
      ) : null}

      {fehler ? <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{fehler}</div> : null}
      {daten.status === "fehler" && daten.fehler ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">Die letzte Suche ist fehlgeschlagen: {daten.fehler}</div>
      ) : null}

      {laeuft ? (
        <div className="flex items-center gap-5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-white p-5">
          <Radar />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-zinc-900">Das Radar sucht – das dauert ein bis zwei Minuten.</div>
            {SCHRITTE.map((s, i) => (
              <div key={s} className={`text-xs ${i < schritt ? "text-emerald-700" : i === schritt ? "font-medium text-indigo-700" : "text-zinc-400"}`}>
                {i < schritt ? "✓" : i === schritt ? "●" : "○"} {s}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {erg ? (
        <>
          {/* Trichter */}
          <div className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${reiter !== "ALLE" ? "hidden" : ""}`}>
            {[
              [markt ? "Termine und Anzeigen" : "Termine bundesweit", erg.geprueft.katalog],
              ["passen zu Ihren Vorlieben", erg.geprueft.nachFilter],
              [markt ? "genauer angesehen" : "Bekanntmachungen gelesen", erg.geprueft.gelesen],
              ["von der KI bewertet", erg.geprueft.bewertet]
            ].map(([t, n], i) => (
              <div key={t as string} className="rounded-2xl border border-zinc-200 bg-white p-4">
                <div className="text-2xl font-bold tabular-nums text-zinc-900">{(n as number).toLocaleString("de-DE")}</div>
                <div className="text-xs text-zinc-500">{t}</div>
                <div className="mt-2 h-1.5 rounded-full bg-zinc-100">
                  <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${Math.max(3, (Math.log((n as number) + 1) / Math.log(erg.geprueft.katalog + 1)) * 100)}%`, opacity: 1 - i * 0.15 }} />
                </div>
              </div>
            ))}
          </div>

          {erg.kiFehler ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Die KI-Schätzung war diesmal nicht verfügbar. Die Liste ist nur nach Entfernung, Preis und Objektart sortiert. Bitte später „Neu suchen".
            </div>
          ) : null}

          {aussortiert > 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
              {aussortiert} bewertete {aussortiert === 1 ? "Objekt hat" : "Objekte haben"} die weiteren Bedingungen Ihrer Suchfilter nicht bestanden und {aussortiert === 1 ? "wird" : "werden"} nicht gezeigt.
            </div>
          ) : null}

          {top.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-10 text-center text-sm text-zinc-500">
              {reiter === "ALLE" ? "Zu Ihren Vorlieben passt gerade kein Objekt." : `In „${QUELLEN.find((q) => q.id === reiter)?.name}“ passt beim letzten Suchlauf nichts zu Ihren Vorlieben.`}{" "}

              <div className="mt-3"><span className="text-zinc-500">Suchfilter oben anpassen oder einschalten, dann neu suchen.</span></div>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <div className="text-lg font-semibold text-zinc-900">Ihre Top-Kandidaten{reiter !== "ALLE" ? ` · ${QUELLEN.find((q) => q.id === reiter)?.name}` : ""}</div>
                <div className="text-xs text-zinc-400">Stand {new Date(erg.stand).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {top.map((k, i) => (
                  <KandidatKarte key={k.id} k={k} rang={i + 1} onBekanntmachung={() => setOffen(k)}
                    dealId={beobachtetLokal[k.id] ?? daten.beobachtet?.[k.id] ?? null} onBeobachten={() => beobachten(k)} />
                ))}
              </div>
            </div>
          )}

          {rest.length > 0 ? (
            <div>
              <button type="button" onClick={() => setAlle(!alle)}
                className="flex w-full items-center justify-between rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-left text-sm font-medium text-zinc-800 hover:bg-zinc-50">
                <span>{alle ? "Weitere Kandidaten ausblenden" : `Weitere ${rest.length} Kandidaten anzeigen`}</span>
                <span className="text-zinc-400">{alle ? "▲" : "▼"}</span>
              </button>
              {alle ? (
                <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {rest.map((k, i) => (
                    <KandidatKarte key={k.id} k={k} rang={top.length + i + 1} onBekanntmachung={() => setOffen(k)}
                      dealId={beobachtetLokal[k.id] ?? daten.beobachtet?.[k.id] ?? null} onBeobachten={() => beobachten(k)} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <p className="text-[11px] leading-relaxed text-zinc-400">
            Punkte = Passung zu Ihren Vorlieben und rechnerische Attraktivität (0–100). Miete, Verkaufspreis und Sanierung sind KI-Schätzungen
            aus allgemeiner Marktkenntnis{erg.hinweis ? ` (${erg.hinweis.replace(/\.$/, "")})` : ""}; Grundlage sind Terminliste und Bekanntmachung,
            nicht das Gutachten. Vor einem Gebot Gutachten lesen und Objekt von außen ansehen. Keine Rechts-, Steuer- oder Anlageberatung.
          </p>
        </>
      ) : !laeuft ? (
        <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-10 text-center text-sm text-zinc-600">
          Noch keine Suche gelaufen.
          <div className="mt-3"><button type="button" onClick={suchen} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Kandidaten suchen</button></div>
        </div>
      ) : null}

      {dialog ? (
        <VorliebenDialog
          vorlieben={daten.vorlieben}
          ohneSuche
          onClose={() => setDialog(false)}
          onGespeichert={(neu) => { setDialog(false); setDaten({ ...daten, vorlieben: neu }); void suchen(); }}
        />
      ) : null}

      {filterOffen ? (
        <SuchfilterDialog
          filter={filterOffen.f}
          neu={filterOffen.neu}
          portale={portalIds}
          speichert={filterSpeichert}
          onClose={() => setFilterOffen(null)}
          onSpeichern={async (f) => {
            const liste = filterOffen.neu ? [...suchfilter, f] : suchfilter.map((x) => (x.id === f.id ? f : x));
            if (await filterSpeichern(liste)) setFilterOffen(null);
          }}
          onLoeschen={!filterOffen.neu && suchfilter.length > 1 ? async () => {
            if (await filterSpeichern(suchfilter.filter((x) => x.id !== filterOffen.f.id))) setFilterOffen(null);
          } : undefined}
        />
      ) : null}

      {offen ? (
        <ZvgBekanntmachungDialog
          pfad={`/zvg/bekanntmachung/${offen.zvgId}?land=${offen.land}`}
          titel={`${offen.objectType.split(",")[0]}${offen.city ? ` in ${offen.city}` : ""}`}
          onClose={() => setOffen(null)}
        />
      ) : null}
    </div>
  );
}
