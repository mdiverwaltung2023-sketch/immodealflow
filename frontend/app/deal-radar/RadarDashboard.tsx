"use client";

// Deal-Radar: oeffnet direkt mit den Top-Kandidaten. Vorlieben und neue Suche nur als Knopf.

import { HausFoto } from "@/components/HausFoto";
import { KartenLink } from "@/components/KartenLink";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { ZvgBekanntmachungDialog } from "@/components/ZvgBekanntmachung";
import VorliebenDialog from "./VorliebenDialog";
import { ScoreRing, eur, eurKurz, pct, FARBE } from "./Diagramme";
import { ARTEN, LAND_KURZ, LAND_NAME, STRATEGIE_TEXT, tageBis, terminText, type Kandidat, type RadarAntwort } from "./typen";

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

function KandidatKarte({ k, rang, onBekanntmachung }: { k: Kandidat; rang: number; onBekanntmachung: () => void }) {
  const kz = k.kennzahlen;
  const ki = k.ki;
  return (
    <article className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <HausFoto listingId={k.id} className="-mx-1 -mt-1 mb-3" />
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <ScoreRing wert={k.score} />
          <span className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-zinc-900 text-[10px] font-bold text-white">{rang}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-zinc-900" title={k.objectType}>{k.objectType}</div>
          <div className="flex min-w-0 items-baseline gap-1.5 text-xs text-zinc-500">
            <span className="truncate" title={k.address ?? ""}>{k.address ?? k.city ?? `Amtsgericht ${k.court}`}</span>
            <KartenLink adresse={k.address ?? (k.plz && k.city ? `${k.plz} ${k.city}` : null)} />
          </div>
          <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
            {k.entfernungKm != null ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600">{k.entfernungKm} km</span> : null}
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-600" title={LAND_NAME[k.land]}>{LAND_KURZ[k.land] ?? k.land}</span>
            {k.auctionDate ? <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">{tageBis(k.auctionDate)}</span> : null}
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
        <div><span className="text-zinc-400">Verkehrswert</span><div className="font-semibold tabular-nums text-zinc-900">{k.marketValue ? eur(k.marketValue) : "–"}</div></div>
        <div><span className="text-zinc-400">Gebot (70 %)</span><div className="font-semibold tabular-nums text-zinc-900">{kz ? eur(kz.gebot) : k.marketValue ? eur(k.marketValue * 0.7) : "–"}</div></div>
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
        <button type="button" onClick={onBekanntmachung} className="text-xs text-indigo-600 hover:underline">Bekanntmachung</button>
        {k.auctionDate ? <span className="ml-auto text-[10px] text-zinc-400">{terminText(k.auctionDate)}</span> : null}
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

  async function suchen() {
    setFehler(null);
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
  const kandidaten = (erg?.kandidaten ?? []).filter((k) => k.score > 0);
  const top = kandidaten.slice(0, 6);
  const rest = kandidaten.slice(6);
  const laeuft = daten.status === "laeuft";

  const vorliebenChips = [
    v.gebiet === "BUNDESWEIT" ? "Bundesweit"
      : v.gebiet === "LAENDER" ? (v.laender.length > 3 ? `${v.laender.length} Bundesländer` : v.laender.map((l) => LAND_NAME[l] ?? l).join(", ") || null)
        : v.homePlz ? `${v.radiusKm ?? 50} km um ${v.homePlz}` : null,
    v.regionen.length ? v.regionen.join(", ") : null,
    v.minPreis != null || v.maxPreis != null ? `${v.minPreis != null ? eurKurz(v.minPreis) : "0"} – ${v.maxPreis != null ? eurKurz(v.maxPreis) : "offen"}` : null,
    v.arten.length ? v.arten.map((a) => ARTEN.find((x) => x.id === a)?.label ?? a).join(", ") : "alle Wohnobjekte",
    STRATEGIE_TEXT[v.strategie],
    v.steuerModus === "GMBH" ? "über GmbH" : "privat"
  ].filter(Boolean) as string[];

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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Termine bundesweit", erg.geprueft.katalog],
              ["passen zu Ihren Vorlieben", erg.geprueft.nachFilter],
              ["Bekanntmachungen gelesen", erg.geprueft.gelesen],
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

          {top.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-10 text-center text-sm text-zinc-500">
              Zu Ihren Vorlieben steht gerade kein passender Termin an. Größerer Umkreis oder weitere Preisspanne?
              <div className="mt-3"><button type="button" onClick={() => setDialog(true)} className="text-indigo-600 underline">Vorlieben anpassen</button></div>
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <div className="text-lg font-semibold text-zinc-900">Ihre Top-Kandidaten</div>
                <div className="text-xs text-zinc-400">Stand {new Date(erg.stand).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {top.map((k, i) => <KandidatKarte key={k.id} k={k} rang={i + 1} onBekanntmachung={() => setOffen(k)} />)}
              </div>
            </div>
          )}

          {rest.length > 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white">
              <button type="button" onClick={() => setAlle(!alle)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-zinc-800">
                Weitere {rest.length} Kandidaten
                <span className="text-zinc-400">{alle ? "▲" : "▼"}</span>
              </button>
              {alle ? (
                <div className="overflow-x-auto border-t border-zinc-100">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="bg-zinc-50 text-zinc-500">
                      <tr>{["Punkte", "Objekt", "Ort", "km", "Verkehrswert", "Flip-Gewinn", "Hold brutto", "Termin", ""].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-zinc-700">
                      {rest.map((k) => (
                        <tr key={k.id} className="hover:bg-zinc-50">
                          <td className="px-3 py-2 font-semibold tabular-nums">{k.score}</td>
                          <td className="max-w-[200px] truncate px-3 py-2" title={k.objectType}>{k.objectType}</td>
                          <td className="max-w-[200px] truncate px-3 py-2">{k.city ?? k.court}</td>
                          <td className="px-3 py-2 tabular-nums">{k.entfernungKm ?? LAND_KURZ[k.land] ?? "–"}</td>
                          <td className="px-3 py-2 tabular-nums">{k.marketValue ? eur(k.marketValue) : "–"}</td>
                          <td className="px-3 py-2 tabular-nums">{k.kennzahlen ? eurKurz(k.kennzahlen.flipGewinn) : "–"}</td>
                          <td className="px-3 py-2 tabular-nums">{k.kennzahlen ? pct(k.kennzahlen.holdBrutto) : "–"}</td>
                          <td className="whitespace-nowrap px-3 py-2">{k.auctionDate ? tageBis(k.auctionDate) : "–"}</td>
                          <td className="px-3 py-2"><Link href={`/deal-radar/${k.id}`} className="text-indigo-600 hover:underline">Szenarien</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
          onClose={() => setDialog(false)}
          onGespeichert={(neu) => { setDialog(false); setDaten({ ...daten, vorlieben: neu }); void suchen(); }}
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
