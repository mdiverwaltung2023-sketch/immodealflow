"use client";

// "Objekt beobachten" (Marco 09.12.2026): alle beobachteten Objekte mit ihren Daten auf einen Blick –
// aus dem Deal-Radar (Versteigerung, Kleinanzeigen, Portale) oder manuell angelegt.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { HausFoto } from "@/components/HausFoto";
import { STATUS_LABELS, type DealStatus } from "@/lib/api";
import { NewPropertyForm } from "./NewPropertyForm";

type Objekt = {
  id: string;
  title: string;
  price: number;
  rent: number;
  location: string;
  size: number;
  status: DealStatus;
  dealType: "FREE_SALE" | "AUCTION" | string;
  assetType: string | null;
  yearBuilt: number | null;
  condition: string | null;
  energyClass: string | null;
  units: number | null;
  radarQuelleId?: string | null;
  updatedAt: string;
  auction: { auctionDate: string | null; marketValue: number | null; bidLimit: number | null; auctionLocation: string | null; caseNumber: string | null } | null;
};

const ART: Record<string, string> = { APARTMENT: "Wohnung", MFH: "Mehrfamilienhaus", SINGLE_FAMILY: "Haus", COMMERCIAL: "Gewerbe", MIXED_USE: "Wohn- & Geschäftshaus", LAND: "Grundstück", OTHER: "Sonstiges" };
const ZUSTAND: Record<string, string> = { NEW: "neuwertig", REFURBISHED: "kernsaniert", MODERNIZED: "modernisiert", MAINTAINED: "gepflegt", NEEDS_RENOVATION: "sanierungsbedürftig" };
const STATUS_FARBE: Record<string, string> = {
  WATCHING: "bg-zinc-100 text-zinc-700", INQUIRED: "bg-sky-50 text-sky-700", NEGOTIATING: "bg-amber-50 text-amber-700",
  LOI: "bg-violet-50 text-violet-700", NOTAR: "bg-emerald-50 text-emerald-700", CLOSED: "bg-emerald-100 text-emerald-800", REJECTED: "bg-rose-50 text-rose-700"
};

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
function inTagen(iso: string) {
  const t = Math.round((new Date(iso).setHours(12) - new Date().setHours(12)) / 86_400_000);
  return t === 0 ? "heute" : t === 1 ? "morgen" : t > 0 ? `in ${t} Tagen` : `vor ${-t} Tagen`;
}

function Wert({ k, v, hervor }: { k: string; v: string; hervor?: boolean }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-2 py-1.5">
      <div className="text-[10px] text-zinc-400">{k}</div>
      <div className={`truncate text-xs font-semibold tabular-nums ${hervor ? "text-emerald-700" : "text-zinc-900"}`}>{v}</div>
    </div>
  );
}

function Karte({ o }: { o: Objekt }) {
  const versteigerung = o.dealType === "AUCTION";
  const brutto = o.price > 0 && o.rent > 0 ? (o.rent * 12) / o.price : null;
  const qm = o.size > 0 ? o.price / o.size : null;
  const termin = o.auction?.auctionDate ?? null;
  const fakten = [o.assetType ? ART[o.assetType] : null, o.units ? `${o.units} Einheiten` : null, o.yearBuilt ? `Bj. ${o.yearBuilt}` : null,
    o.condition ? ZUSTAND[o.condition] : null, o.energyClass ? `Energie ${o.energyClass.replace("_PLUS", "+")}` : null].filter(Boolean);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
      style={{ borderTop: `3px solid ${versteigerung ? "#e11d48" : "#4f46e5"}` }}>
      {o.radarQuelleId ? <HausFoto listingId={o.radarQuelleId} adresse={o.location} hoehe="h-32" /> : null}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
          <span className={`rounded px-1.5 py-0.5 ${versteigerung ? "bg-rose-50 text-rose-700" : "bg-indigo-50 text-indigo-700"}`}>{versteigerung ? "Versteigerung" : "Freier Kauf"}</span>
          <span className={`rounded px-1.5 py-0.5 ${STATUS_FARBE[o.status] ?? "bg-zinc-100 text-zinc-700"}`}>{STATUS_LABELS[o.status] ?? o.status}</span>
          {o.radarQuelleId ? <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-500">aus Deal-Radar</span> : null}
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900">{o.title}</h3>
        <div className="truncate text-xs text-zinc-500">{o.location}</div>
        {fakten.length ? <div className="mt-1 text-[11px] text-zinc-500">{fakten.join(" · ")}</div> : null}

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <Wert k={versteigerung ? "Gebot (Plan)" : "Kaufpreis"} v={eur(o.price)} />
          <Wert k="Fläche" v={`${Math.round(o.size)} m²`} />
          <Wert k="€/m²" v={qm ? eur(qm) : "–"} />
          <Wert k="Kaltmiete" v={o.rent ? `${eur(o.rent)}/M.` : "–"} />
          <Wert k="Rendite brutto" v={brutto ? `${(brutto * 100).toFixed(1).replace(".", ",")} %` : "–"} hervor={!!brutto && brutto >= 0.06} />
          {versteigerung ? <Wert k="Verkehrswert" v={o.auction?.marketValue ? eur(o.auction.marketValue) : "–"} /> : <Wert k="Stand" v={new Date(o.updatedAt).toLocaleDateString("de-DE")} />}
        </div>

        {versteigerung && termin ? (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800">
            <span>🔨 {new Date(termin).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })} · {o.auction?.auctionLocation ?? ""}</span>
            <span className="font-semibold">{inTagen(termin)}</span>
          </div>
        ) : null}
        {versteigerung && o.auction?.bidLimit ? <div className="mt-1 text-[11px] text-zinc-500">Bietlimit {eur(o.auction.bidLimit)}</div> : null}

        <div className="mt-auto flex items-center gap-3 pt-3 text-xs">
          <Link href={`/property/${o.id}`} className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700">Öffnen</Link>
          {termin ? <Link href="/kalender" className="text-indigo-600 hover:underline">Im Kalender</Link> : null}
          {o.radarQuelleId ? <Link href={`/deal-radar/${o.radarQuelleId}`} className="text-zinc-500 hover:underline">Szenarien</Link> : null}
        </div>
      </div>
    </article>
  );
}

export default function BeobachteteObjekte() {
  const apiFetch = useApiFetch();
  const [objekte, setObjekte] = useState<Objekt[] | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [neu, setNeu] = useState(false);
  const [filter, setFilter] = useState<"AKTIV" | "ALLE">("AKTIV");

  useEffect(() => {
    apiFetch("/properties")
      .then(async (r) => { if (!r.ok) throw new Error(`Laden fehlgeschlagen (${r.status})`); setObjekte(await r.json()); })
      .catch((e) => setFehler(e instanceof Error ? e.message : "Fehler"));
  }, [apiFetch]);

  const sichtbar = useMemo(() => (objekte ?? []).filter((o) => filter === "ALLE" || !["CLOSED", "REJECTED"].includes(o.status)), [objekte, filter]);
  const termine = sichtbar.filter((o) => o.auction?.auctionDate && new Date(o.auction.auctionDate) >= new Date(new Date().toDateString())).length;
  const volumen = sichtbar.reduce((s, o) => s + (o.price || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-2xl font-semibold text-zinc-900">Beobachtete Objekte</div>
          <div className="mt-1 text-sm text-zinc-500">
            {objekte ? `${sichtbar.length} Objekte · ${eur(volumen)} Volumen · ${termine} kommende Versteigerungstermine` : "lädt …"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200 bg-white p-1 text-xs shadow-sm">
            {(["AKTIV", "ALLE"] as const).map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${filter === f ? "bg-indigo-600 text-white" : "text-zinc-600 hover:bg-zinc-100"}`}>
                {f === "AKTIV" ? "Aktiv" : "Alle"}
              </button>
            ))}
          </div>
          <Link href="/deal-radar" className="rounded-xl px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50">Deal-Radar</Link>
          <button type="button" onClick={() => setNeu((x) => !x)} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700">
            {neu ? "Schließen" : "＋ Objekt anlegen"}
          </button>
        </div>
      </div>

      {neu ? (
        <div className="rounded-3xl border border-indigo-100 bg-indigo-50/40 p-4">
          <div className="mb-3 text-sm text-zinc-600">Objekt manuell anlegen – danach analysieren und ein Angebot generieren.</div>
          <NewPropertyForm />
        </div>
      ) : null}

      {fehler ? <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{fehler}</div> : null}

      {objekte && !sichtbar.length ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-600">
          Noch keine Objekte. Im <Link href="/deal-radar" className="font-semibold text-indigo-600 hover:underline">Deal-Radar</Link> auf „☆ Beobachten“ klicken
          oder oben ein Objekt anlegen.
        </div>
      ) : null}

      {!objekte && !fehler ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-zinc-100" />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sichtbar.map((o) => <Karte key={o.id} o={o} />)}
        </div>
      )}
    </div>
  );
}
