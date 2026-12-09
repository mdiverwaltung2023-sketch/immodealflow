"use client";

// Kalender: oeffnet direkt mit Monatsuebersicht, naechstem wichtigen Termin und Tagesdetails.
// Versteigerungen erscheinen nur fuer eigene Deals (Objekt uebernommen, nicht abgelehnt).

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import TerminDialog from "./TerminDialog";
import { ArtSymbol, GoogleLogo } from "./Symbole";
import {
  ARTEN, META, MONATE, WOCHENTAGE, ausIso, datumKurz, datumLang, eur, heuteIso, inTagen, monatsRaster, nachTag,
  tageZwischen, vorZeit, zeitText, type Art, type Eintrag, type GoogleStatus, type KalenderAntwort
} from "./typen";

type Ansicht = "monat" | "agenda";

const MEHRZAHL: Record<Art, [string, string]> = {
  VERSTEIGERUNG: ["Versteigerung", "Versteigerungen"],
  NOTAR: ["Notartermin", "Notartermine"],
  BESICHTIGUNG: ["Besichtigung", "Besichtigungen"],
  BANK: ["Banktermin", "Banktermine"],
  HANDWERKER: ["Handwerkertermin", "Handwerkertermine"],
  SONSTIGES: ["Termin", "Termine"]
};

// ── Kleine Bausteine ─────────────────────────────────────────────────────────

function ArtPunkt({ art, gross = 28 }: { art: Art; gross?: number }) {
  const m = META[art];
  return (
    <span className="grid shrink-0 place-items-center rounded-xl" style={{ width: gross, height: gross, background: m.hell, color: m.farbe, boxShadow: `inset 0 0 0 1px ${m.ring}` }}>
      <ArtSymbol art={art} gross={Math.round(gross * 0.55)} />
    </span>
  );
}

function Countdown({ tage, farbe }: { tage: number; farbe: string }) {
  // Ring fuellt sich, je naeher der Termin ruecken (voll bei 0 Tagen, leer ab 30 Tagen)
  const r = 30, u = 2 * Math.PI * r;
  const anteil = Math.max(0.06, Math.min(1, 1 - tage / 30));
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden>
      <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={farbe} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${u * anteil} ${u}`} transform="rotate(-90 38 38)" />
      <text x="38" y="38" textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={tage > 99 ? 18 : 22} fontWeight="700">{tage}</text>
    </svg>
  );
}

function Pille({ e, kompakt }: { e: Eintrag; kompakt?: boolean }) {
  const m = META[e.art];
  return (
    <div
      className="flex items-center gap-1 truncate rounded-md px-1.5 py-[3px] text-[11px] font-medium leading-tight"
      style={{ background: m.hell, color: m.text, boxShadow: `inset 3px 0 0 ${m.farbe}` }}
      title={`${e.titel} · ${zeitText(e)}`}
    >
      {!kompakt && e.uhrzeit ? <span className="tabular-nums opacity-70">{e.uhrzeit}</span> : null}
      <span className="truncate">{e.titel}</span>
    </div>
  );
}

function TerminKarte({ e, onBearbeiten }: { e: Eintrag; onBearbeiten: () => void }) {
  const m = META[e.art];
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: m.farbe }} />
      <div className="flex items-start gap-3">
        <ArtPunkt art={e.art} gross={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: m.farbe }}>
            {m.name}
            {e.quelle === "DEAL" ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 normal-case tracking-normal text-zinc-500">aus Deal</span> : null}
            {e.quelle === "VERKAUF" ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 normal-case tracking-normal text-zinc-500">aus Verkaufsabwicklung</span> : null}
          </div>
          <h3 className="mt-0.5 text-sm font-semibold leading-snug text-zinc-900">{e.titel}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-500">
            <span className="tabular-nums">🕑 {zeitText(e)}</span>
            {e.ort ? <span className="truncate">📍 {e.ort}</span> : null}
          </div>
        </div>
      </div>

      {e.art === "VERSTEIGERUNG" && e.details ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["Verkehrswert", e.details.verkehrswert ? eur(e.details.verkehrswert) : "–"],
            ["Bietlimit", e.details.bietlimit ? eur(e.details.bietlimit) : "–"],
            ["Aktenzeichen", e.details.aktenzeichen || "–"]
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-zinc-50 px-2 py-1.5">
              <div className="text-[10px] text-zinc-400">{k}</div>
              <div className="truncate text-xs font-semibold tabular-nums text-zinc-900">{v}</div>
            </div>
          ))}
        </div>
      ) : null}

      {e.quelle === "TERMIN" && e.details?.objekt ? <div className="mt-2 text-xs text-zinc-500">Deal: <span className="font-medium text-zinc-700">{e.details.objekt}</span></div> : null}
      {e.notiz && e.quelle === "TERMIN" ? <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-zinc-600">{e.notiz}</p> : null}

      <div className="mt-3 flex items-center gap-3 text-xs">
        {e.link ? <Link href={e.link} className="font-semibold text-indigo-600 hover:underline">{e.quelle === "VERKAUF" ? "Verkauf öffnen →" : "Deal öffnen →"}</Link> : null}
        {e.bearbeitbar ? <button type="button" onClick={onBearbeiten} className="ml-auto text-zinc-500 hover:text-zinc-900">Bearbeiten</button> : null}
      </div>
    </article>
  );
}

// ── Google-Karte ─────────────────────────────────────────────────────────────

function GoogleKarte({ g, onVerbinden, onSync, onTrennen, arbeitet }: {
  g: GoogleStatus; onVerbinden: () => void; onSync: () => void; onTrennen: () => void; arbeitet: boolean;
}) {
  const [trennenFragen, setTrennenFragen] = useState(false);
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow ring-1 ring-zinc-200"><GoogleLogo gross={22} /></span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-zinc-900">Google Kalender</div>
          <div className="truncate text-xs text-zinc-500">
            {!g.eingerichtet ? "Wird gerade eingerichtet" : g.verbunden ? (g.email ?? "verbunden") : "Termine aufs Handy bringen"}
          </div>
        </div>
        {g.verbunden && !g.letzterFehler ? (
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
        ) : null}
      </div>

      {!g.eingerichtet ? (
        <p className="mt-3 text-xs leading-relaxed text-zinc-500">Die Verbindung zu Google wird auf dem Server noch freigeschaltet. Danach reicht ein Klick.</p>
      ) : !g.verbunden ? (
        <>
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">Oikos legt in Ihrem Google-Konto den Kalender <b>„Infinity Oikos“</b> an und hält ihn automatisch aktuell – mit Erinnerung am Vortag jeder Versteigerung.</p>
          <button type="button" onClick={onVerbinden} disabled={arbeitet} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 disabled:opacity-60">
            <GoogleLogo gross={16} /> Mit Google verbinden
          </button>
        </>
      ) : (
        <>
          {g.letzterFehler ? (
            <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {g.letzterFehler}
              <button type="button" onClick={onVerbinden} className="ml-1 font-semibold underline">Neu verbinden</button>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <span>{g.anzahl} Termine synchron</span>
              <span className="text-emerald-700/80">{g.letzterSync ? vorZeit(g.letzterSync) : "läuft …"}</span>
            </div>
          )}
          <div className="mt-3 flex items-center gap-3 text-xs">
            <button type="button" onClick={onSync} disabled={arbeitet} className="font-semibold text-indigo-600 hover:underline disabled:opacity-50">{arbeitet ? "Gleicht ab …" : "Jetzt abgleichen"}</button>
            {trennenFragen ? (
              <span className="ml-auto flex items-center gap-2">
                <button type="button" onClick={() => { setTrennenFragen(false); onTrennen(); }} className="font-semibold text-rose-600 hover:underline">Ja, trennen</button>
                <button type="button" onClick={() => setTrennenFragen(false)} className="text-zinc-500 hover:underline">Nein</button>
              </span>
            ) : (
              <button type="button" onClick={() => setTrennenFragen(true)} className="ml-auto text-zinc-400 hover:text-zinc-700">Trennen</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Hauptansicht ─────────────────────────────────────────────────────────────

export default function KalenderApp() {
  const apiFetch = useApiFetch();
  const heute = heuteIso();
  const [daten, setDaten] = useState<KalenderAntwort | null>(null);
  const [laden, setLaden] = useState(true);
  const [fehler, setFehler] = useState<string | null>(null);
  const [monat, setMonat] = useState(() => { const d = new Date(); return { j: d.getFullYear(), m: d.getMonth() }; });
  const [gewaehlt, setGewaehlt] = useState(heute);
  const [ansicht, setAnsicht] = useState<Ansicht>("monat");
  const [aus, setAus] = useState<Set<Art>>(new Set());
  const [dialog, setDialog] = useState<{ eintrag: Eintrag | null; datum: string } | null>(null);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [googleArbeitet, setGoogleArbeitet] = useState(false);

  const neuLaden = useCallback(async () => {
    try {
      const r = await apiFetch("/kalender");
      if (!r.ok) throw new Error(`Kalender konnte nicht geladen werden (${r.status})`);
      setDaten(await r.json());
      setFehler(null);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler beim Laden");
    } finally { setLaden(false); }
  }, [apiFetch]);

  useEffect(() => { void neuLaden(); }, [neuLaden]);

  // Rueckkehr von Google + mobile Standardansicht
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setAnsicht("agenda");
    const p = new URLSearchParams(window.location.search).get("google");
    if (p) {
      setHinweis(p === "verbunden" ? "Google Kalender verbunden – Ihre Termine erscheinen jetzt im Kalender „Infinity Oikos“."
        : p === "abgebrochen" ? "Verbindung mit Google abgebrochen."
        : p === "rechte" ? "Google hat den Kalender-Zugriff nicht erlaubt. Bitte beim Verbinden das Häkchen für den Kalender setzen."
        : "Die Verbindung mit Google hat nicht geklappt. Bitte erneut versuchen.");
      window.history.replaceState(null, "", "/kalender");
    }
  }, []);

  useEffect(() => {
    if (!hinweis) return;
    const t = setTimeout(() => setHinweis(null), 6000);
    return () => clearTimeout(t);
  }, [hinweis]);

  const sichtbar = useMemo(() => (daten?.eintraege ?? []).filter((e) => !aus.has(e.art)), [daten, aus]);
  const proTag = useMemo(() => nachTag(sichtbar), [sichtbar]);
  const raster = useMemo(() => monatsRaster(monat.j, monat.m), [monat]);
  const kommend = useMemo(() => sichtbar.filter((e) => e.bisDatum >= heute), [sichtbar, heute]);
  const naechsteVersteigerung = useMemo(() => (daten?.eintraege ?? []).find((e) => e.art === "VERSTEIGERUNG" && e.datum >= heute) ?? null, [daten, heute]);
  const naechster = naechsteVersteigerung ?? kommend[0] ?? null;

  const monatsStart = `${monat.j}-${String(monat.m + 1).padStart(2, "0")}-01`;
  const imMonat = sichtbar.filter((e) => e.datum.slice(0, 7) === monatsStart.slice(0, 7));
  const zaehler = ARTEN.map((a) => ({ ...a, n: (daten?.eintraege ?? []).filter((e) => e.art === a.id && e.bisDatum >= heute).length }));

  function blaettern(n: number) {
    setMonat(({ j, m }) => { const d = new Date(j, m + n, 1); return { j: d.getFullYear(), m: d.getMonth() }; });
  }
  function zuHeute() {
    const d = new Date();
    setMonat({ j: d.getFullYear(), m: d.getMonth() });
    setGewaehlt(heute);
  }
  function tagWaehlen(t: string) {
    setGewaehlt(t);
    const d = ausIso(t);
    if (d.getMonth() !== monat.m) setMonat({ j: d.getFullYear(), m: d.getMonth() });
  }

  async function googleVerbinden() {
    setGoogleArbeitet(true);
    try {
      const r = await apiFetch("/kalender/google/start");
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error ?? "Start fehlgeschlagen");
      window.location.href = j.url;
    } catch (e) {
      setHinweis(e instanceof Error ? e.message : "Verbindung fehlgeschlagen");
      setGoogleArbeitet(false);
    }
  }
  async function googleAktion(pfad: string, methode: "POST" | "DELETE", text: string) {
    setGoogleArbeitet(true);
    try {
      const r = await apiFetch(pfad, { method: methode });
      const j = await r.json();
      if (r.ok && daten) setDaten({ ...daten, google: j.google });
      setHinweis(r.ok ? text : j.error ?? "Aktion fehlgeschlagen");
    } finally { setGoogleArbeitet(false); }
  }

  const tagesListe = proTag.get(gewaehlt) ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {/* ── Kopf ── */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white shadow-xl shadow-indigo-900/20 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-violet-400/30 blur-3xl" />
        <svg className="pointer-events-none absolute right-6 top-6 hidden opacity-[0.08] lg:block" width="220" height="160" viewBox="0 0 220 160" aria-hidden>
          {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 7 }).map((__, c) => (
            <rect key={`${r}-${c}`} x={c * 31} y={r * 31} width="25" height="25" rx="6" fill="#fff" />
          )))}
        </svg>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">Kalender</div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{datumLang(heute).replace(/ \d{4}$/, "")}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {zaehler.filter((z) => z.n > 0).map((z) => (
                <span key={z.id} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                  <span className="h-2 w-2 rounded-full" style={{ background: z.farbe, boxShadow: `0 0 0 2px rgba(255,255,255,0.6)` }} />
                  {z.n} {MEHRZAHL[z.id][z.n === 1 ? 0 : 1]}
                </span>
              ))}
              {!laden && kommend.length === 0 ? <span className="rounded-full bg-white/15 px-3 py-1 text-xs">Keine anstehenden Termine</span> : null}
            </div>
          </div>

          {naechster ? (
            <button
              type="button" onClick={() => tagWaehlen(naechster.datum)}
              className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 text-left ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20 lg:min-w-[360px]"
            >
              <div className="relative">
                <Countdown tage={Math.max(0, tageZwischen(heute, naechster.datum))} farbe={naechster.art === "VERSTEIGERUNG" ? "#fda4af" : "#a5f3fc"} />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 text-[9px] font-bold uppercase text-indigo-700">Tage</span>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-200">
                  {naechster.art === "VERSTEIGERUNG" ? "Nächste Versteigerung" : "Nächster Termin"} · {inTagen(naechster.datum)}
                </div>
                <div className="mt-0.5 line-clamp-2 text-base font-semibold leading-snug">{naechster.titel.replace(/^Versteigerung · /, "")}</div>
                <div className="mt-1 text-xs text-indigo-100">{datumKurz(naechster.datum)} · {zeitText(naechster)}{naechster.ort ? ` · ${naechster.ort}` : ""}</div>
                {naechster.details?.bietlimit ? <div className="mt-1 text-xs font-semibold text-rose-100">Bietlimit {eur(naechster.details.bietlimit)}</div> : null}
              </div>
            </button>
          ) : null}
        </div>
      </section>

      {hinweis ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-zinc-900 px-5 py-3 text-sm text-white shadow-2xl">{hinweis}</div>
      ) : null}

      {fehler ? <div className="mt-6 rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">{fehler} <button type="button" onClick={() => void neuLaden()} className="ml-2 font-semibold underline">Erneut versuchen</button></div> : null}

      {/* ── Werkzeugleiste ── */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
          <button type="button" onClick={() => blaettern(-1)} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Vorheriger Monat">‹</button>
          <button type="button" onClick={zuHeute} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100">Heute</button>
          <button type="button" onClick={() => blaettern(1)} className="grid h-8 w-8 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100" aria-label="Nächster Monat">›</button>
        </div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-900">
          {MONATE[monat.m]} <span className="font-light text-zinc-400">{monat.j}</span>
        </h2>
        <span className="hidden rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-500 sm:inline">{imMonat.length} Termine</span>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
            {(["monat", "agenda"] as Ansicht[]).map((a) => (
              <button key={a} type="button" onClick={() => setAnsicht(a)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${ansicht === a ? "bg-indigo-600 text-white shadow" : "text-zinc-600 hover:bg-zinc-100"}`}>
                {a === "monat" ? "Monat" : "Agenda"}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setDialog({ eintrag: null, datum: gewaehlt >= heute ? gewaehlt : heute })}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700">
            <span className="text-base leading-none">＋</span> Termin
          </button>
        </div>
      </div>

      {/* Legende = Filter */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ARTEN.map((a) => {
          const an = !aus.has(a.id);
          return (
            <button key={a.id} type="button"
              onClick={() => setAus((s) => { const n = new Set(s); if (n.has(a.id)) n.delete(a.id); else n.add(a.id); return n; })}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition"
              style={an ? { background: a.hell, borderColor: a.ring, color: a.text } : { background: "#fff", borderColor: "#e4e4e7", color: "#a1a1aa", textDecoration: "line-through" }}
              aria-pressed={an}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: an ? a.farbe : "#d4d4d8" }} />{a.name}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* ── Hauptbereich ── */}
        <div>
          {laden ? (
            <div className="grid h-[520px] animate-pulse grid-cols-7 gap-px overflow-hidden rounded-3xl bg-zinc-200">
              {Array.from({ length: 42 }).map((_, i) => <div key={i} className="bg-white" />)}
            </div>
          ) : ansicht === "monat" ? (
            <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
              <div className="grid grid-cols-7 border-b border-zinc-100 bg-zinc-50/80">
                {WOCHENTAGE.map((w, i) => (
                  <div key={w} className={`px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider ${i >= 5 ? "text-zinc-400" : "text-zinc-500"}`}>{w}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {raster.map((z, i) => {
                  const liste = proTag.get(z.datum) ?? [];
                  const istHeute = z.datum === heute;
                  const istGewaehlt = z.datum === gewaehlt;
                  const hatVersteigerung = liste.some((e) => e.art === "VERSTEIGERUNG");
                  return (
                    <button
                      key={z.datum} type="button" onClick={() => tagWaehlen(z.datum)} onDoubleClick={() => setDialog({ eintrag: null, datum: z.datum })}
                      className={`group relative flex min-h-[78px] flex-col items-stretch gap-1 border-zinc-100 p-1.5 text-left transition sm:min-h-[108px] ${i % 7 !== 6 ? "border-r" : ""} ${i < 35 ? "border-b" : ""} ${z.wochenende ? "bg-zinc-50/60" : "bg-white"} ${istGewaehlt ? "z-10 ring-2 ring-inset ring-indigo-500" : "hover:bg-indigo-50/40"}`}
                    >
                      {hatVersteigerung && z.imMonat ? <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-rose-50/80 to-transparent" /> : null}
                      <span className="relative flex items-center justify-between">
                        <span className={`grid h-7 w-7 place-items-center rounded-full text-xs tabular-nums ${istHeute ? "bg-indigo-600 font-bold text-white shadow-md shadow-indigo-600/40" : z.imMonat ? "font-semibold text-zinc-800" : "text-zinc-300"}`}>{z.tag}</span>
                        {liste.length ? (
                          <span className="flex gap-0.5 sm:hidden">
                            {liste.slice(0, 3).map((e) => <span key={e.key} className="h-1.5 w-1.5 rounded-full" style={{ background: META[e.art].farbe }} />)}
                          </span>
                        ) : null}
                      </span>
                      <span className={`relative hidden flex-col gap-0.5 sm:flex ${z.imMonat ? "" : "opacity-40"}`}>
                        {liste.slice(0, 3).map((e) => <Pille key={e.key + z.datum} e={e} />)}
                        {liste.length > 3 ? <span className="px-1 text-[10px] font-medium text-zinc-400">+{liste.length - 3} weitere</span> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <Agenda eintraege={kommend} onWaehlen={(e) => e.bearbeitbar ? setDialog({ eintrag: e, datum: e.datum }) : tagWaehlen(e.datum)} />
          )}
        </div>

        {/* ── Seitenleiste ── */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">{gewaehlt === heute ? "Heute" : inTagen(gewaehlt)}</div>
                <div className="text-base font-semibold text-zinc-900">{datumLang(gewaehlt)}</div>
              </div>
              <button type="button" onClick={() => setDialog({ eintrag: null, datum: gewaehlt })} className="grid h-8 w-8 place-items-center rounded-full bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100" aria-label="Termin an diesem Tag anlegen">＋</button>
            </div>
            <div className="mt-3 space-y-3">
              {tagesListe.length ? tagesListe.map((e) => (
                <TerminKarte key={e.key} e={e} onBearbeiten={() => setDialog({ eintrag: e, datum: e.datum })} />
              )) : (
                <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 px-4 py-8 text-center">
                  <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden>
                    <rect x="6" y="10" width="44" height="40" rx="10" fill="#eef2ff" />
                    <rect x="6" y="10" width="44" height="12" rx="6" fill="#c7d2fe" />
                    <circle cx="20" cy="34" r="3" fill="#a5b4fc" /><circle cx="36" cy="34" r="3" fill="#e0e7ff" />
                  </svg>
                  <div className="mt-2 text-sm font-medium text-zinc-700">Keine Termine</div>
                  <button type="button" onClick={() => setDialog({ eintrag: null, datum: gewaehlt })} className="mt-1 text-xs font-semibold text-indigo-600 hover:underline">Termin anlegen</button>
                </div>
              )}
            </div>
          </div>

          {daten ? (
            <GoogleKarte
              g={daten.google} arbeitet={googleArbeitet} onVerbinden={googleVerbinden}
              onSync={() => void googleAktion("/kalender/google/sync", "POST", "Mit Google abgeglichen")}
              onTrennen={() => void googleAktion("/kalender/google", "DELETE", "Google Kalender getrennt")}
            />
          ) : null}

          <div className="rounded-2xl bg-zinc-100/70 px-4 py-3 text-[11px] leading-relaxed text-zinc-500">
            Versteigerungstermine erscheinen automatisch, sobald Sie eine Versteigerung als Deal übernehmen. Ziel-Notartermine kommen aus der Verkaufsabwicklung.
          </div>
        </aside>
      </div>

      {dialog ? (
        <TerminDialog
          eintrag={dialog.eintrag} startDatum={dialog.datum} onZu={() => setDialog(null)}
          onGespeichert={(t) => { setDialog(null); setHinweis(t); void neuLaden(); }}
        />
      ) : null}
    </div>
  );
}

// ── Agenda ──────────────────────────────────────────────────────────────────

function Agenda({ eintraege, onWaehlen }: { eintraege: Eintrag[]; onWaehlen: (e: Eintrag) => void }) {
  if (!eintraege.length) {
    return <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">Keine anstehenden Termine.</div>;
  }
  const gruppen: { titel: string; liste: Eintrag[] }[] = [];
  for (const e of eintraege) {
    const d = ausIso(e.datum);
    const t = `${MONATE[d.getMonth()]} ${d.getFullYear()}`;
    if (gruppen.at(-1)?.titel !== t) gruppen.push({ titel: t, liste: [] });
    gruppen.at(-1)!.liste.push(e);
  }
  return (
    <div className="space-y-6">
      {gruppen.map((g) => (
        <section key={g.titel}>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">{g.titel}</h3>
          <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-sm">
            {g.liste.map((e, i) => {
              const m = META[e.art];
              const d = ausIso(e.datum);
              return (
                <button key={e.key} type="button" onClick={() => onWaehlen(e)}
                  className={`flex w-full items-center gap-4 px-4 py-3 text-left transition hover:bg-zinc-50 ${i ? "border-t border-zinc-100" : ""}`}>
                  <div className="w-12 shrink-0 text-center">
                    <div className="text-[10px] font-semibold uppercase text-zinc-400">{d.toLocaleDateString("de-DE", { weekday: "short" })}</div>
                    <div className="text-2xl font-bold leading-none tabular-nums text-zinc-900">{d.getDate()}</div>
                  </div>
                  <span className="h-10 w-1 shrink-0 rounded-full" style={{ background: m.farbe }} />
                  <ArtPunkt art={e.art} gross={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-zinc-900">{e.titel}</div>
                    <div className="truncate text-xs text-zinc-500">{zeitText(e)}{e.ort ? ` · ${e.ort}` : ""}</div>
                  </div>
                  <span className="hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline" style={{ background: m.hell, color: m.text }}>{inTagen(e.datum)}</span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
