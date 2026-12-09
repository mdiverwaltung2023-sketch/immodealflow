"use client";

// Szenario-Studio: ein Versteigerungstermin, Fix & Flip und Buy & Hold nebeneinander.
// Startwerte = KI-Schaetzung (Miete, Verkaufspreis, Sanierung) + Bekanntmachung; jeder Regler rechnet sofort neu.
// Die Reglerstellung wird je Nutzer und Termin gemerkt.

import { HausFoto } from "@/components/HausFoto";
import { KartenLink } from "@/components/KartenLink";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { ZvgBekanntmachungDialog } from "@/components/ZvgBekanntmachung";
import { flip, flipSensitivitaet, hold, standardEingaben, ZINS_49_ZVG, WOCHEN_BIS_VERTEILUNG, type Eingaben } from "@/lib/szenario";
import {
  CashflowBalken, FARBE, GebotsLeiste, Heatmap, ScoreRing, VergleichsBalken, Vermoegensaufbau, Wasserfall, eur, eurKurz, pct
} from "../Diagramme";
import { LAND_KURZ, LAND_NAME, QUELLEN, STRATEGIE_TEXT, tageBis, terminText, vorTagen, type DetailAuszug, type KiKandidat, type QuelleId } from "../typen";

type Daten = {
  listing: {
    quelle?: QuelleId; url?: string | null; eingang?: string | null; kontakt?: string | null;
    id: string; zvgId: string | null; land: string; court: string; caseNumber: string | null; objectType: string;
    address: string | null; plz: string | null; city: string | null; marketValue: number | null; auctionDate: string | null; active: boolean;
  };
  standard?: Eingaben;          // Startwerte vom Server (Kaufart, Makler, Kaufpreis-Anteil je Quelle)
  entfernungKm: number | null;
  detail: DetailAuszug | null;
  ki: KiKandidat | null;
  kiFehler: string | null;
  eingaben: Partial<Eingaben> | null;
  steuerModus: "PRIVAT" | "GMBH";
  strategie: "FLIP" | "HOLD" | "BEIDES";
  eigenkapital: number | null;
};
type Tab = "vergleich" | "flip" | "hold";

// ── Bausteine ────────────────────────────────────────────────────────────────

function Regler({ label, wert, min, max, step, format, onChange, ki, hinweis }: {
  label: string; wert: number; min: number; max: number; step: number; format: (n: number) => string;
  onChange: (n: number) => void; ki?: number | null; hinweis?: string;
}) {
  const abw = ki != null && Math.abs(ki - wert) > step / 2;
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-zinc-600" title={hinweis}>{label}</span>
        <span className="text-xs font-semibold tabular-nums text-zinc-900">{format(wert)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={Math.min(max, Math.max(min, wert))}
        onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-indigo-600" aria-label={label} />
      {abw ? (
        <button type="button" onClick={() => onChange(ki!)} className="text-[10px] text-indigo-600 hover:underline">
          ↺ Schätzung {format(ki!)}
        </button>
      ) : null}
    </div>
  );
}

function Gruppe({ titel, farbe, children, auf = true }: { titel: string; farbe?: string; children: ReactNode; auf?: boolean }) {
  const [offen, setOffen] = useState(auf);
  return (
    <div className="border-b border-zinc-100 py-2 last:border-0">
      <button type="button" onClick={() => setOffen(!offen)} className="flex w-full items-center gap-2 text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        {farbe ? <span className="h-2 w-2 rounded-full" style={{ background: farbe }} /> : null}
        {titel}
        <span className="ml-auto text-zinc-300">{offen ? "▲" : "▼"}</span>
      </button>
      {offen ? <div className="mt-1">{children}</div> : null}
    </div>
  );
}

function Kachel({ titel, wert, unter, ton }: { titel: string; wert: string; unter?: string; ton?: "plus" | "minus" | "flip" | "hold" }) {
  const farbe = ton === "plus" ? "text-emerald-700" : ton === "minus" ? "text-rose-700" : "text-zinc-900";
  const rand = ton === "flip" ? FARBE.flip : ton === "hold" ? FARBE.hold : undefined;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3" style={rand ? { borderTop: `3px solid ${rand}` } : undefined}>
      <div className="text-[11px] text-zinc-500">{titel}</div>
      <div className={`mt-0.5 text-lg font-bold tabular-nums ${farbe}`}>{wert}</div>
      {unter ? <div className="text-[11px] tabular-nums text-zinc-500">{unter}</div> : null}
    </div>
  );
}

function Karte({ titel, children, rechts }: { titel: string; children: ReactNode; rechts?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-zinc-900">{titel}</h3>
        {rechts}
      </div>
      {children}
    </section>
  );
}

const p0 = (n: number) => pct(n, 0);
const p1 = (n: number) => pct(n, 1);
const p2 = (n: number) => pct(n, 2);
const qm = (n: number) => `${Math.round(n).toLocaleString("de-DE")} €/m²`;

// ── Hauptkomponente ──────────────────────────────────────────────────────────

export default function Studio({ id }: { id: string }) {
  const apiFetch = useApiFetch();
  const router = useRouter();
  const [daten, setDaten] = useState<Daten | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [e, setE] = useState<Eingaben | null>(null);
  const [tab, setTab] = useState<Tab>("vergleich");
  const [gemerkt, setGemerkt] = useState<"" | "speichert" | "ok">("");
  const [bekanntmachung, setBekanntmachung] = useState(false);
  const [holt, setHolt] = useState(false);
  const [tabelle, setTabelle] = useState(false);
  const geladen = useRef(false);

  useEffect(() => {
    let weg = false;
    (async () => {
      try {
        const res = await apiFetch(`/radar/szenario/${id}`);
        if (!res.ok) throw new Error(res.status === 404 ? "Dieser Termin ist nicht (mehr) im Katalog." : `Laden fehlgeschlagen (${res.status})`);
        const d = (await res.json()) as Daten;
        if (weg) return;
        setDaten(d);
        setTab(d.strategie === "HOLD" ? "hold" : d.strategie === "FLIP" ? "flip" : "vergleich");
      } catch (err) {
        if (!weg) setFehler(err instanceof Error ? err.message : "Laden fehlgeschlagen");
      }
    })();
    return () => { weg = true; };
  }, [apiFetch, id]);

  // Startwerte aus KI + Bekanntmachung
  const standard = useMemo<Eingaben | null>(() => {
    if (!daten) return null;
    if (daten.standard) return daten.standard;
    const vw = daten.listing.marketValue ?? 0;
    const wf = daten.detail?.wohnflaeche ?? daten.ki?.wohnflaeche_qm ?? 80;
    return standardEingaben({
      verkehrswert: vw, land: daten.listing.land, wohnflaeche: wf, baujahr: daten.detail?.baujahr,
      verkaufQm: daten.ki?.verkaufspreis_qm_saniert ?? (wf > 0 ? (vw / wf) * 1.2 : 0),
      mieteQm: daten.ki?.miete_qm ?? 8, sanierungQm: daten.ki?.sanierung_qm ?? 400, steuerModus: daten.steuerModus
    });
  }, [daten]);

  useEffect(() => {
    if (!standard || !daten || geladen.current) return;
    geladen.current = true;
    const g = daten.eingaben ?? {};
    const sauber: Partial<Eingaben> = {};
    for (const [k, v] of Object.entries(g)) {
      if (k in standard && (typeof v === "number" ? Number.isFinite(v) : v === "PRIVAT" || v === "GMBH")) (sauber as Record<string, unknown>)[k] = v;
    }
    setE({ ...standard, ...sauber, verkehrswert: standard.verkehrswert });
  }, [standard, daten]);

  // Reglerstellung merken (1,5 s nach der letzten Aenderung)
  const ersterLauf = useRef(true);
  useEffect(() => {
    if (!e) return;
    if (ersterLauf.current) { ersterLauf.current = false; return; }
    setGemerkt("speichert");
    const t = window.setTimeout(async () => {
      const res = await apiFetch(`/radar/szenario/${id}`, { method: "PUT", body: JSON.stringify({ eingaben: e }) }).catch(() => null);
      setGemerkt(res?.ok ? "ok" : "");
    }, 1500);
    return () => window.clearTimeout(t);
  }, [e, apiFetch, id]);

  const f = useMemo(() => (e ? flip(e) : null), [e]);
  const h = useMemo(() => (e ? hold(e) : null), [e]);
  const freiKauf = daten?.listing.quelle && daten.listing.quelle !== "ZVG";
  const gebote = useMemo(() => (freiKauf ? [75, 80, 85, 88, 90, 92, 94, 96, 98, 100, 105] : [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]), [freiKauf]);
  const abweichungen = useMemo(() => [-0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.2], []);
  const sens = useMemo(() => (e ? flipSensitivitaet(e, gebote, abweichungen) : []), [e, gebote, abweichungen]);

  if (fehler) return <div className="space-y-3 p-2"><Link href="/deal-radar" className="text-sm text-indigo-600">← Deal-Radar</Link><div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{fehler}</div></div>;
  if (!daten || !e || !f || !h || !standard) {
    return (
      <div className="flex items-center gap-3 p-6 text-sm text-zinc-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        Lade Szenario – beim ersten Öffnen liest Oikos die Bekanntmachung und holt die KI-Schätzung (bis 30 Sekunden) …
      </div>
    );
  }

  const set = (patch: Partial<Eingaben>) => setE({ ...e, ...patch });
  const l = daten.listing;
  const vw = l.marketValue ?? 0;
  const ki = daten.ki;
  const quelle: QuelleId = l.quelle ?? "ZVG";
  const zvg = quelle === "ZVG";
  const qMeta = QUELLEN.find((x) => x.id === quelle)!;
  const nk = e.grest + e.gerichtGrundbuch + (zvg ? ZINS_49_ZVG * (WOCHEN_BIS_VERTEILUNG / 52) : e.makler || 0);
  const gebotFuer5 = Math.max(0, Math.round((h.jahresmiete / 0.05 - f.a.sanierung) / (1 + nk)));
  const holdVerm = h.vermoegenEnde - h.a.ek;
  const flipEkBasis = f.a.ek + f.haltekosten + f.finanzierung;

  // Rechnerische Einordnung
  const urteil = (() => {
    const fa = f.ekRenditeJahr, ha = Number.isFinite(h.irr) ? h.irr : -1;
    if (f.gewinnNachSteuer <= 0 && ha <= 0) return { ton: "minus" as const, text: "Bei diesen Annahmen verlieren beide Szenarien Geld. Gebot senken oder den Termin auslassen." };
    if (f.gewinnNachSteuer <= 0) return { ton: "hold" as const, text: `Rechnerisch stärker: Buy & Hold. Ein Flip lohnt bei diesem Gebot nicht (Break-even ${qm(f.breakEvenQm)}); als Bestand bringt das Objekt ${p1(ha)} p. a. aufs Eigenkapital.` };
    if (ha <= 0) return { ton: "flip" as const, text: `Rechnerisch stärker: Fix & Flip mit ${eur(f.gewinnNachSteuer)} nach Steuer in ${e.dauerMonate} Monaten. Als Bestand trägt sich das Objekt bei diesen Annahmen nicht.` };
    if (fa > ha * 1.3) return { ton: "flip" as const, text: `Rechnerisch stärker: Fix & Flip – ${p0(fa)} p. a. aufs eingesetzte Kapital gegenüber ${p1(ha)} bei Buy & Hold. Dafür ist es ein einmaliger Gewinn (${eur(f.gewinnNachSteuer)}); Buy & Hold baut in ${e.horizontJahre} Jahren ${eurKurz(holdVerm)} Vermögen auf.` };
    if (ha > fa) return { ton: "hold" as const, text: `Rechnerisch stärker: Buy & Hold – ${p1(ha)} p. a. über ${e.horizontJahre} Jahre und ${eurKurz(holdVerm)} Vermögenszuwachs, mehr als der Flip (${p0(fa)} p. a.).` };
    return { ton: "flip" as const, text: `Knapp: Fix & Flip bringt ${p0(fa)} p. a. (einmalig ${eur(f.gewinnNachSteuer)}), Buy & Hold ${p1(ha)} p. a. mit ${eurKurz(holdVerm)} Vermögen nach ${e.horizontJahre} Jahren. Entscheidend ist, ob Sie Kapital schnell wieder einsetzen wollen.` };
  })();

  const grenzeText = e.gebotProzent < 50
    ? { c: "text-rose-700", t: "unter 5/10 – im ersten Termin kein Zuschlag (§ 85a ZVG)" }
    : e.gebotProzent < 70
      ? { c: "text-amber-700", t: "zwischen 5/10 und 7/10 – im ersten Termin kann ein Gläubiger die Versagung beantragen (§ 74a ZVG)" }
      : { c: "text-emerald-700", t: "über 7/10 – keine Wertgrenze im Weg" };

  async function uebernehmen() {
    setHolt(true);
    try {
      const res = await apiFetch(zvg ? `/zvg/${l.id}/uebernehmen` : `/radar/markt/${l.id}/uebernehmen`, { method: "POST" });
      if (!res.ok) throw new Error(`Übernehmen fehlgeschlagen (${res.status})`);
      const j = (await res.json()) as { propertyId: string };
      router.push(`/property/${j.propertyId}`);
    } catch (err) {
      setFehler(err instanceof Error ? err.message : "Übernehmen fehlgeschlagen");
      setHolt(false);
    }
  }

  const sensZeile = gebote.reduce((best, g, i) => (Math.abs(g - e.gebotProzent) < Math.abs(gebote[best] - e.gebotProzent) ? i : best), 0);

  return (
    <div className="space-y-5">
      {/* Kopf */}
      <div>
        <Link href="/deal-radar" className="text-sm text-indigo-600 hover:underline">← Deal-Radar</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {ki ? <ScoreRing wert={Math.round(ki.eignung)} groesse={56} /> : null}
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-zinc-900">{l.objectType}</h1>
              <div className="flex flex-wrap items-baseline gap-2 text-sm text-zinc-500">
                <span>{l.address ?? l.city ?? ""}</span>
                <KartenLink adresse={l.address ?? (l.plz && l.city ? `${l.plz} ${l.city}` : null)} className="text-xs" />
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded px-1.5 py-0.5 font-semibold" style={{ background: qMeta.hell, color: qMeta.text }}>{qMeta.name}</span>
                {l.land ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700" title={LAND_NAME[l.land]}>{LAND_KURZ[l.land] ?? l.land}</span> : null}
                {!zvg && l.eingang ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">gefunden {vorTagen(l.eingang)}</span> : null}
                {l.kontakt === "gesendet" ? <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">Verkäufer angeschrieben</span> : null}
                {daten.entfernungKm != null ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">{daten.entfernungKm} km von Ihnen</span> : null}
                {l.auctionDate ? <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-medium text-indigo-700">Termin {terminText(l.auctionDate)} · {tageBis(l.auctionDate)}</span> : null}
                {zvg ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">AG {l.court}{l.caseNumber ? ` · ${l.caseNumber}` : ""}</span> : null}
                {daten.detail?.baujahr ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700">Baujahr {daten.detail.baujahr}</span> : null}
                {daten.detail?.teilungsversteigerung ? <span className="rounded bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700">Teilungsversteigerung</span> : null}
                {daten.detail?.gutachten ? <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">Gutachten liegt vor</span> : null}
                {!l.active ? <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-zinc-700">{zvg ? "nicht mehr im Portal" : "nicht mehr aktuell"}</span> : null}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {zvg ? (
              <button type="button" onClick={() => setBekanntmachung(true)} className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 hover:bg-zinc-50">Bekanntmachung &amp; Gutachten</button>
            ) : l.url ? (
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-xl border bg-white px-3 py-2 text-sm hover:bg-zinc-50" style={{ borderColor: qMeta.farbe + "88", color: qMeta.text }}>Anzeige bei {qMeta.kurz} öffnen ↗</a>
            ) : null}
            <button type="button" onClick={uebernehmen} disabled={holt} className="rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {holt ? "Übernimmt …" : "In meine Deals"}
            </button>
          </div>
        </div>
      </div>

      <HausFoto listingId={l.id} adresse={l.address} hoehe="h-56 sm:h-72" />

      {/* KI-Einschaetzung */}
      {ki ? (
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-white p-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
            KI-Einschätzung
            <span className="rounded bg-white px-1.5 py-0.5 font-medium normal-case tracking-normal text-zinc-700">Lage {ki.lage}</span>
            <span className="rounded bg-white px-1.5 py-0.5 font-medium normal-case tracking-normal text-zinc-700">Zustand {ki.zustand}</span>
            <span className="rounded bg-white px-1.5 py-0.5 font-medium normal-case tracking-normal text-zinc-700">eher {STRATEGIE_TEXT[ki.strategie]}</span>
            {ki.wohnflaeche_geschaetzt && !daten.detail?.wohnflaeche ? <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium normal-case tracking-normal text-amber-800">Wohnfläche geschätzt</span> : null}
          </div>
          <p className="mt-1.5 text-sm text-zinc-800">{ki.begruendung}</p>
          {ki.risiken.length ? <div className="mt-2 flex flex-wrap gap-1">{ki.risiken.map((r) => <span key={r} className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">⚠ {r}</span>)}</div> : null}
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Keine KI-Schätzung verfügbar{daten.kiFehler ? ` (${daten.kiFehler.slice(0, 120)})` : ""}. Die Startwerte sind grobe Annahmen – bitte Miete, Verkaufspreis und Sanierung selbst einstellen.
        </div>
      )}

      {/* Gebot im Verhaeltnis zu den Grenzen */}
      <Karte titel={zvg ? "Ihr Gebot im Verhältnis zu den Wertgrenzen" : "Ihr Kaufpreis im Verhältnis zum Angebot"}
        rechts={zvg ? <span className={`text-[11px] ${grenzeText.c}`}>{grenzeText.t}</span> : <span className="text-[11px] text-zinc-500">{e.gebotProzent < 100 ? `${100 - e.gebotProzent} % unter Angebotspreis` : "zum Angebotspreis"}</span>}>
        <GebotsLeiste verkehrswert={vw} zonen={zvg} marken={[
          ...(zvg ? [
            { label: "5/10", wert: vw * 0.5, farbe: "#e11d48", oben: true },
            { label: "7/10", wert: vw * 0.7, farbe: "#b45309", oben: true },
            { label: "Verkehrswert", wert: vw, farbe: "#52525b", oben: true }
          ] : [{ label: "Angebotspreis", wert: vw, farbe: "#52525b", oben: true }]),
          { label: zvg ? "Ihr Gebot" : "Ihr Kaufpreis", wert: f.a.gebot, farbe: "#18181b" },
          ...(f.maxGebotFuerMarge > 0 ? [{ label: "Flip 15 % Marge", wert: f.maxGebotFuerMarge, farbe: FARBE.flip }] : []),
          ...(gebotFuer5 > 0 ? [{ label: "Hold 5 % brutto", wert: gebotFuer5, farbe: FARBE.hold }] : [])
        ]} />
        <div className="mt-1 text-[11px] text-zinc-500">
          Höchstpreis für 15 % Flip-Marge: <b className="text-zinc-800">{eur(f.maxGebotFuerMarge)}</b> ({p0(f.maxGebotFuerMarge / (vw || 1))} {zvg ? "vom VW" : "des Angebots"}) ·
          für 5 % Bruttorendite im Bestand: <b className="text-zinc-800">{eur(gebotFuer5)}</b> ({p0(gebotFuer5 / (vw || 1))} {zvg ? "vom VW" : "des Angebots"})
        </div>
      </Karte>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* Regler */}
        <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm lg:sticky lg:top-4">
          <div className="mb-1 flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-900">Annahmen</div>
            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
              {gemerkt === "speichert" ? "merkt …" : gemerkt === "ok" ? "gemerkt ✓" : null}
              <button type="button" onClick={() => setE({ ...standard })} className="text-indigo-600 hover:underline">alle zurücksetzen</button>
            </div>
          </div>
          <Gruppe titel="Ankauf">
            <Regler label={`${zvg ? "Gebot" : "Kaufpreis"} (${eur(f.a.gebot)})`} wert={e.gebotProzent} min={zvg ? 30 : 60} max={zvg ? 130 : 110} step={1}
              format={(n) => `${n} % ${zvg ? "VW" : "Angebot"}`} onChange={(n) => set({ gebotProzent: n })} ki={standard.gebotProzent} />
            <Regler label="Wohnfläche" wert={e.wohnflaeche} min={20} max={Math.max(400, standard.wohnflaeche * 3)} step={1} format={(n) => `${n} m²`} onChange={(n) => set({ wohnflaeche: n })} ki={standard.wohnflaeche} />
            <Regler label={`Sanierung (${eur(f.a.sanierung)} inkl. Puffer)`} wert={e.sanierungQm} min={0} max={2500} step={25} format={qm} onChange={(n) => set({ sanierungQm: n })} ki={standard.sanierungQm} />
            <Regler label="Puffer auf Sanierung" wert={e.sanierungPuffer} min={0} max={0.4} step={0.05} format={p0} onChange={(n) => set({ sanierungPuffer: n })} />
            {!zvg ? (
              <Regler label="Maklerprovision (Käufer)" wert={e.makler} min={0} max={0.0714} step={0.0001} format={p2} onChange={(n) => set({ makler: n })} ki={standard.makler} hinweis="0 % bei Privatverkauf, sonst meist 3,57 %" />
            ) : null}
            <Regler label={`Grunderwerbsteuer (${LAND_KURZ[l.land] ?? (l.land || "Land")})`} wert={e.grest} min={0.035} max={0.065} step={0.005} format={p1} onChange={(n) => set({ grest: n })} ki={standard.grest} />
          </Gruppe>
          <Gruppe titel="Finanzie-\nrung">
            <Regler label={`Eigenkapital (${eur(f.a.ek)})`} wert={e.ekQuote} min={0} max={1} step={0.05} format={p0} onChange={(n) => set({ ekQuote: n })} hinweis="Anteil an Gebot, Nebenkosten und Sanierung" />
            <Regler label="Zins" wert={e.zins} min={0.01} max={0.08} step={0.001} format={p1} onChange={(n) => set({ zins: n })} />
            <Regler label="Tilgung (Bestand)" wert={e.tilgung} min={0.01} max={0.05} step={0.0025} format={p2} onChange={(n) => set({ tilgung: n })} />
          </Gruppe>
          <Gruppe titel="Fix & Flip" farbe={FARBE.flip}>
            <Regler label={`Verkaufspreis saniert (${eurKurz(f.erloes)})`} wert={e.verkaufQm} min={300} max={Math.max(8000, standard.verkaufQm * 2)} step={25} format={qm} onChange={(n) => set({ verkaufQm: n })} ki={standard.verkaufQm} />
            <Regler label="Dauer bis Verkauf" wert={e.dauerMonate} min={3} max={24} step={1} format={(n) => `${n} Monate`} onChange={(n) => set({ dauerMonate: n })} />
            <Regler label="Haltekosten" wert={e.haltekostenQmMonat} min={0} max={6} step={0.1} format={(n) => `${n.toLocaleString("de-DE", { maximumFractionDigits: 1 })} €/m²·Mon.`} onChange={(n) => set({ haltekostenQmMonat: n })} hinweis="Hausgeld, Grundsteuer, Versicherung, Strom während Leerstand" />
            <Regler label="Verkaufskosten" wert={e.verkaufskosten} min={0} max={0.07} step={0.0025} format={p1} onChange={(n) => set({ verkaufskosten: n })} />
          </Gruppe>
          <Gruppe titel="Buy & Hold" farbe={FARBE.hold}>
            <Regler label={`Kaltmiete (${eur(h.jahresmiete / 12)}/Mon.)`} wert={e.mieteQm} min={3} max={Math.max(30, standard.mieteQm * 2)} step={0.1} format={(n) => `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/m²`} onChange={(n) => set({ mieteQm: n })} ki={standard.mieteQm} />
            <Regler label="Mietsteigerung" wert={e.mietsteigerung} min={0} max={0.04} step={0.0025} format={(n) => `${p2(n)} p. a.`} onChange={(n) => set({ mietsteigerung: n })} />
            <Regler label="Wertsteigerung" wert={e.wertsteigerung} min={-0.02} max={0.05} step={0.0025} format={(n) => `${p2(n)} p. a.`} onChange={(n) => set({ wertsteigerung: n })} />
            <Regler label="Bewirtschaftung" wert={e.bewirtschaftung} min={0.05} max={0.4} step={0.01} format={(n) => `${p0(n)} der Miete`} onChange={(n) => set({ bewirtschaftung: n })} hinweis="nicht umlagefähige Kosten, Instandhaltung, Mietausfall" />
            <Regler label="Betrachtung" wert={e.horizontJahre} min={5} max={30} step={1} format={(n) => `${n} Jahre`} onChange={(n) => set({ horizontJahre: n })} />
          </Gruppe>
          <Gruppe titel="Steuer" auf={false}>
            <div className="my-1 inline-flex overflow-hidden rounded-lg border border-zinc-200 text-xs">
              {(["PRIVAT", "GMBH"] as const).map((m) => (
                <button key={m} type="button" onClick={() => set({ steuerModus: m })} className={`px-3 py-1 ${e.steuerModus === m ? "bg-zinc-900 text-white" : "bg-white text-zinc-700"}`}>
                  {m === "PRIVAT" ? "privat" : "GmbH"}
                </button>
              ))}
            </div>
            {e.steuerModus === "PRIVAT" ? (
              <Regler label="Grenzsteuersatz" wert={e.grenzsteuersatz} min={0} max={0.475} step={0.005} format={p1} onChange={(n) => set({ grenzsteuersatz: n })} />
            ) : <p className="text-[11px] text-zinc-500">GmbH: Flip ca. 30 % (gewerblich), Vermietung ca. 15,8 % (erweiterte Kürzung).</p>}
            <Regler label="AfA" wert={e.afaSatz} min={0.02} max={0.03} step={0.005} format={(n) => `${p1(n)} p. a.`} onChange={(n) => set({ afaSatz: n })} ki={standard.afaSatz} />
          </Gruppe>
        </aside>

        {/* Ergebnisse */}
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Kachel titel="Gesamtkosten bis saniert" wert={eur(f.a.gesamt)} unter={`${zvg ? "Gebot" : "Kaufpreis"} ${eurKurz(f.a.gebot)} + Nebenkosten ${eurKurz(f.a.grest + f.a.gericht + f.a.zinsen49 + f.a.makler)} + Sanierung ${eurKurz(f.a.sanierung)}`} />
            <Kachel titel="Fix & Flip · Gewinn nach Steuer" wert={eur(f.gewinnNachSteuer)} unter={`${p0(f.ekRenditeJahr)} p. a. aufs Eigenkapital · ${e.dauerMonate} Monate`} ton="flip" />
            <Kachel titel="Buy & Hold · Rendite p. a. (IRR)" wert={Number.isFinite(h.irr) ? p1(h.irr) : "–"} unter={`${h.cashflowMonat >= 0 ? "+" : ""}${eur(h.cashflowMonat)}/Mon. nach Steuer · ${p1(h.bruttoRendite)} brutto`} ton="hold" />
          </div>

          <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 text-sm">
            {([["vergleich", "Vergleich"], ["flip", "Fix & Flip"], ["hold", "Buy & Hold"]] as [Tab, string][]).map(([t, n]) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${tab === t ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"}`}>{n}</button>
            ))}
          </div>

          {tab === "vergleich" ? (
            <>
              <div className={`rounded-2xl border p-4 text-sm ${urteil.ton === "minus" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-zinc-200 bg-white text-zinc-800"}`}
                style={urteil.ton !== "minus" ? { borderLeft: `4px solid ${urteil.ton === "flip" ? FARBE.flip : FARBE.hold}` } : undefined}>
                {urteil.text}
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <Karte titel="Direkter Vergleich">
                  <VergleichsBalken zeilen={[
                    { label: "Rendite aufs Eigenkapital p. a.", flip: f.ekRenditeJahr, hold: Number.isFinite(h.irr) ? h.irr : 0, format: p1 },
                    { label: `Vermögenszuwachs (Flip einmalig, Hold nach ${e.horizontJahre} J.)`, flip: f.gewinnNachSteuer, hold: holdVerm, format: eurKurz },
                    { label: "Eingesetztes Eigenkapital", flip: flipEkBasis, hold: h.a.ek, format: eurKurz }
                  ]} />
                </Karte>
                <Karte titel="Auf einen Blick">
                  <table className="w-full text-xs">
                    <thead><tr className="text-zinc-500"><th className="py-1 text-left font-medium" /><th className="py-1 text-right font-semibold" style={{ color: FARBE.flip }}>Fix &amp; Flip</th><th className="py-1 text-right font-semibold" style={{ color: FARBE.hold }}>Buy &amp; Hold</th></tr></thead>
                    <tbody className="divide-y divide-zinc-100 tabular-nums text-zinc-800">
                      <tr><td className="py-1.5 text-zinc-500">Kapitalbindung</td><td className="text-right">{e.dauerMonate} Monate</td><td className="text-right">{e.horizontJahre} Jahre</td></tr>
                      <tr><td className="py-1.5 text-zinc-500">Ergebnis vor Steuer</td><td className="text-right">{eur(f.gewinnVorSteuer)}</td><td className="text-right">{eur(h.jahre.reduce((s, j) => s + j.cashflowVorSteuer, 0))} CF</td></tr>
                      <tr><td className="py-1.5 text-zinc-500">Steuer</td><td className="text-right">{eur(f.steuer)}</td><td className="text-right">{eur(h.jahre.reduce((s, j) => s + j.steuer, 0) + h.steuerVerkauf)}</td></tr>
                      <tr><td className="py-1.5 text-zinc-500">Marge / Bruttorendite</td><td className="text-right">{p1(f.marge)}</td><td className="text-right">{p1(h.bruttoRendite)}</td></tr>
                      <tr><td className="py-1.5 text-zinc-500">Kaufpreisfaktor</td><td className="text-right">–</td><td className="text-right">{h.faktor.toLocaleString("de-DE", { maximumFractionDigits: 1 })}</td></tr>
                      <tr><td className="py-1.5 text-zinc-500">Größtes Risiko</td><td className="text-right">Verkaufspreis</td><td className="text-right">Miete, Zins</td></tr>
                    </tbody>
                  </table>
                </Karte>
              </div>
              <Karte titel={`Vermögensaufbau Buy & Hold über ${e.horizontJahre} Jahre`}>
                <Vermoegensaufbau
                  start={{ restschuld: h.a.darlehen, ekImObjekt: h.wertStart - h.a.darlehen }}
                  jahre={h.jahre.map((j, i) => ({ jahr: j.jahr, restschuld: j.restschuld, ekImObjekt: j.ekImObjekt, kumCashflow: h.jahre.slice(0, i + 1).reduce((s, x) => s + x.cashflowNachSteuer, 0) }))}
                />
              </Karte>
            </>
          ) : null}

          {tab === "flip" ? (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Kachel titel="Gewinn vor Steuer" wert={eur(f.gewinnVorSteuer)} ton={f.gewinnVorSteuer >= 0 ? "plus" : "minus"} />
                <Kachel titel="Marge" wert={p1(f.marge)} unter="vom Verkaufspreis" ton={f.marge >= 0.15 ? "plus" : f.marge < 0 ? "minus" : undefined} />
                <Kachel titel="Rendite aufs EK" wert={p0(f.ekRendite)} unter={`${p0(f.ekRenditeJahr)} p. a.`} />
                <Kachel titel="Break-even Verkauf" wert={qm(f.breakEvenQm)} unter={`Annahme ${qm(e.verkaufQm)}`} />
              </div>
              <Karte titel="Vom Verkaufserlös zum Gewinn">
                <Wasserfall posten={[
                  { label: "Verkaufs-\nerlös", wert: f.erloes, art: "start" },
                  { label: "Gebot", wert: f.a.gebot, art: "minus" },
                  { label: "Neben-\nkosten", wert: f.a.grest + f.a.gericht + f.a.zinsen49, art: "minus" },
                  { label: "Sanie-\nrung", wert: f.a.sanierung, art: "minus" },
                  { label: "Halte-\nkosten", wert: f.haltekosten, art: "minus" },
                  { label: "Finanzie-\nrung", wert: f.finanzierung, art: "minus" },
                  { label: "Verkaufs-\nkosten", wert: f.verkaufskosten, art: "minus" },
                  { label: "Steuer", wert: f.steuer, art: "minus" },
                  { label: "Gewinn", wert: f.gewinnNachSteuer, art: "ende" }
                ]} />
              </Karte>
              <Karte titel="Was passiert, wenn Gebot oder Verkaufspreis anders ausfallen?" rechts={<span className="text-[11px] text-zinc-400">Gewinn nach Steuer</span>}>
                <Heatmap
                  zeilen={gebote.map((g) => `${g} % (${eurKurz(vw * g / 100)})`)}
                  spalten={abweichungen.map((d) => `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.round(Math.abs(d) * 100)} %`)}
                  werte={sens}
                  markZeile={Math.abs(gebote[sensZeile] - e.gebotProzent) < 0.5 ? sensZeile : undefined}
                  markSpalte={3}
                  onWaehle={(i, j) => set({ gebotProzent: gebote[i], verkaufQm: Math.round(e.verkaufQm * (1 + abweichungen[j])) })}
                />
              </Karte>
              <Karte titel="Wann wie viel Geld fließt">
                <ol className="space-y-2 text-xs text-zinc-700">
                  {zvg ? <>
                  <li className="flex justify-between gap-3"><span><b>Im Termin</b> – Sicherheitsleistung 10 % vom Verkehrswert (Bundesbank-Scheck/Überweisung vorab)</span><span className="tabular-nums">{eur(f.a.sicherheitsleistung)}</span></li>
                  <li className="flex justify-between gap-3"><span><b>Bis zum Verteilungstermin (~{WOCHEN_BIS_VERTEILUNG} Wochen)</b> – Restgebot + 4 % Zinsen ab Zuschlag</span><span className="tabular-nums">{eur(f.a.gebot - f.a.sicherheitsleistung + f.a.zinsen49)}</span></li>
                  <li className="flex justify-between gap-3"><span><b>Nach Bescheid</b> – Grunderwerbsteuer, Zuschlag/Grundbuch</span><span className="tabular-nums">{eur(f.a.grest + f.a.gericht)}</span></li>
                  </> : <>
                  <li className="flex justify-between gap-3"><span><b>Bei Fälligkeit</b> (nach Notartermin, meist 4–8 Wochen) – Kaufpreis</span><span className="tabular-nums">{eur(f.a.gebot)}</span></li>
                  {f.a.makler ? <li className="flex justify-between gap-3"><span><b>Mit dem Kaufvertrag</b> – Maklerprovision</span><span className="tabular-nums">{eur(f.a.makler)}</span></li> : null}
                  <li className="flex justify-between gap-3"><span><b>Nach Bescheid/Rechnung</b> – Grunderwerbsteuer, Notar und Grundbuch</span><span className="tabular-nums">{eur(f.a.grest + f.a.gericht)}</span></li>
                  </>}
                  <li className="flex justify-between gap-3"><span><b>Während der Sanierung</b> – Handwerker inkl. Puffer, Haltekosten, Zinsen</span><span className="tabular-nums">{eur(f.a.sanierung + f.haltekosten + f.finanzierung)}</span></li>
                  <li className="flex justify-between gap-3 border-t border-zinc-100 pt-2"><span><b>Nach {e.dauerMonate} Monaten</b> – Verkauf abzüglich Verkaufskosten</span><span className="font-semibold tabular-nums text-emerald-700">+{eur(f.erloes - f.verkaufskosten)}</span></li>
                </ol>
                {e.steuerModus === "PRIVAT" ? (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                    Privat: Gewinne aus Verkäufen innerhalb von 10 Jahren sind einkommensteuerpflichtig. Wer in 5 Jahren mehr als 3 Objekte kauft und verkauft,
                    wird in der Regel gewerblicher Grundstückshändler (dann auch Gewerbesteuer). Mit dem Steuerberater klären.
                  </p>
                ) : null}
              </Karte>
            </>
          ) : null}

          {tab === "hold" ? (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Kachel titel="Bruttorendite" wert={p1(h.bruttoRendite)} unter={`Faktor ${h.faktor.toLocaleString("de-DE", { maximumFractionDigits: 1 })}`} />
                <Kachel titel="Nettorendite" wert={p1(h.nettoRendite)} unter="nach Bewirtschaftung" />
                <Kachel titel="Cashflow/Monat" wert={eur(h.cashflowMonat)} unter={`vor Steuer ${eur(h.cashflowMonatVorSteuer)}`} ton={h.cashflowMonat >= 0 ? "plus" : "minus"} />
                <Kachel titel={`Vermögen nach ${e.horizontJahre} J.`} wert={eurKurz(h.vermoegenEnde)} unter={`aus ${eurKurz(h.a.ek)} Eigenkapital`} ton="hold" />
              </div>
              <Karte titel="Vermögensaufbau">
                <Vermoegensaufbau
                  start={{ restschuld: h.a.darlehen, ekImObjekt: h.wertStart - h.a.darlehen }}
                  jahre={h.jahre.map((j, i) => ({ jahr: j.jahr, restschuld: j.restschuld, ekImObjekt: j.ekImObjekt, kumCashflow: h.jahre.slice(0, i + 1).reduce((s, x) => s + x.cashflowNachSteuer, 0) }))}
                />
              </Karte>
              <Karte titel="Cashflow je Jahr">
                <CashflowBalken werte={h.jahre.map((j) => ({ label: `J ${j.jahr}`, wert: j.cashflowNachSteuer, vorSteuer: j.cashflowVorSteuer }))} />
              </Karte>
              <Karte titel="Jahr für Jahr" rechts={<button type="button" onClick={() => setTabelle(!tabelle)} className="text-xs text-indigo-600 hover:underline">{tabelle ? "einklappen" : "anzeigen"}</button>}>
                {tabelle ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-right text-[11px] tabular-nums">
                      <thead className="text-zinc-500"><tr>{["Jahr", "Miete", "Bewirtsch.", "Zins", "Tilgung", "AfA", "CF v. St.", "Steuer", "CF n. St.", "Restschuld", "Wert"].map((x) => <th key={x} className="px-1.5 py-1 font-medium">{x}</th>)}</tr></thead>
                      <tbody className="divide-y divide-zinc-100 text-zinc-700">
                        {h.jahre.map((j) => (
                          <tr key={j.jahr}>
                            <td className="px-1.5 py-1">{j.jahr}</td>
                            {[j.miete, -j.bewirtschaftung, -j.zins, -j.tilgung, j.afa, j.cashflowVorSteuer, -j.steuer, j.cashflowNachSteuer, j.restschuld, j.objektwert].map((v, i) => (
                              <td key={i} className={`px-1.5 py-1 ${i === 7 ? (v >= 0 ? "font-semibold text-emerald-700" : "font-semibold text-rose-700") : ""}`}>{Math.round(v).toLocaleString("de-DE")}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-xs text-zinc-500">Miete, Kosten, Zins, Tilgung, AfA, Steuer und Restschuld für alle {e.horizontJahre} Jahre.</p>}
              </Karte>
            </>
          ) : null}

          <p className="text-[11px] leading-relaxed text-zinc-400">
            {zvg
              ? <>Vereinfachte Rechnung: Kaufnebenkosten = Grunderwerbsteuer {LAND_NAME[l.land] ?? ""} + ca. 1 % Zuschlag/Grundbuch, Bargebot 8 Wochen mit 4 % verzinst (§ 49 ZVG),
                Sanierung voll in der AfA-Basis, Steuer als Pauschalsatz. Miete, Verkaufspreis und Sanierung sind Schätzungen. Ob der Termin der erste ist
                (Wertgrenzen) und welche Rechte bestehen bleiben, steht in der Bekanntmachung. Keine Rechts-, Steuer- oder Anlageberatung.</>
              : <>Vereinfachte Rechnung: Kaufnebenkosten = Grunderwerbsteuer {LAND_NAME[l.land] ?? "des Landes"} + ca. 2 % Notar/Grundbuch{e.makler ? " + Maklerprovision" : ""},
                Sanierung voll in der AfA-Basis, Steuer als Pauschalsatz. Von der Anzeige kennt Oikos nur Titel, Preis und Ort – Wohnfläche, Miete,
                Verkaufspreis und Sanierung sind Schätzungen. Vor einem Angebot Exposé, Energieausweis und Grundbuch ansehen. Keine Rechts-, Steuer- oder Anlageberatung.</>}
          </p>
        </div>
      </div>

      {bekanntmachung ? (
        <ZvgBekanntmachungDialog
          pfad={`/zvg/bekanntmachung/${l.zvgId}?land=${l.land}`}
          titel={`${l.objectType.split(",")[0]}${l.city ? ` in ${l.city}` : ""}`}
          onClose={() => setBekanntmachung(false)}
        />
      ) : null}
    </div>
  );
}
