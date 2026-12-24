"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ASSET_TYPE_LABELS,
  AssetTypeEnum,
  type AssetTypeT
} from "@/lib/api";
import type { MarketplaceFilterState } from "./MarketplaceFilters";

const ASSET_TYPES = AssetTypeEnum.options;

/**
 * USP-Quick-Presets — jeder Preset triggert einen echten Investor-Filter,
 * den Privatkäufer-Portale gar nicht haben.
 */
const QUICK_PRESETS: { label: string; tone: "indigo" | "amber" | "emerald" | "rose"; params: Record<string, string> }[] = [
  {
    label: "Renditestark (≥ 5 % brutto)",
    tone: "emerald",
    params: { yieldMin: "5", sort: "yield-desc" }
  },
  {
    label: "Off-Market Bestand",
    tone: "indigo",
    params: { offMarket: "true" }
  },
  {
    label: "Vollvermietet + Indexmiete",
    tone: "emerald",
    params: { fullyRented: "true", indexedRent: "true" }
  },
  {
    label: "Gewerbe mit Ankermieter",
    tone: "amber",
    params: { type: "COMMERCIAL", withAnchor: "true" }
  },
  {
    label: "WALT 5+ Jahre",
    tone: "indigo",
    params: { waltMin: "60" }
  },
  {
    label: "Modernisierungschancen",
    tone: "rose",
    params: { modernizationOnly: "true" }
  }
];

type Props = {
  initial: MarketplaceFilterState;
  totalCount: number;
};

export function MarketplaceHero({ initial, totalCount }: Props) {
  const router = useRouter();
  const [city, setCity] = useState(initial.city);
  const [type, setType] = useState<AssetTypeT | "">(initial.type);
  const [priceMax, setPriceMax] = useState(initial.priceMax);

  function search(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set("city", city.trim());
    if (type) params.set("type", type);
    if (priceMax && /^\d+$/.test(priceMax)) params.set("priceMax", priceMax);
    // Bestehende area/priceMin nicht verlieren
    if (initial.priceMin) params.set("priceMin", initial.priceMin);
    if (initial.areaMin) params.set("areaMin", initial.areaMin);
    const qs = params.toString();
    router.push(qs ? `/marketplace?${qs}` : "/marketplace");
  }

  function applyPreset(p: Record<string, string>) {
    const params = new URLSearchParams(p);
    router.push(`/marketplace?${params.toString()}`);
  }

  return (
    <section className="auf-dunkel bg-night p-6 sm:p-8 lg:p-10">
      <div>
        <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow !text-night-soft">Marktplatz</p>
            <h1 className="mt-4 text-[clamp(2rem,1.4rem+2.6vw,3.5rem)] font-medium leading-none tracking-[-0.045em] text-white">
              Finden, was zu dir passt.
            </h1>
          </div>
          <p className="text-[0.9375rem] text-night-soft">
            {totalCount === 1 ? "1 aktives Inserat" : `${totalCount.toLocaleString("de-DE")} aktive Inserate`}. Verkäufer sehen Bonität, Trackrecord und
            Finanzierungsstatus aus deinem Profil, bevor sie zusagen.
          </p>
        </div>

        {/* Such-Bar */}
        <form
          onSubmit={search}
          className="mt-8 grid gap-px bg-line md:grid-cols-[1fr,1fr,1fr,auto]"
        >
          <div className="flex h-14 items-center gap-2.5 bg-white px-4 focus-within:shadow-[inset_0_-2px_0_#241a16]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-zinc-500">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Stadt — z. B. Berlin, München, Hamburg"
              className="h-10 w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          <div className="flex h-14 items-center gap-2.5 bg-white px-4 focus-within:shadow-[inset_0_-2px_0_#241a16]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-zinc-500">
              <path d="M3 9l9-6 9 6" />
              <path d="M5 9v11h14V9" />
            </svg>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as AssetTypeT | "")}
              className="h-10 w-full bg-transparent text-sm text-zinc-900 focus:outline-none"
            >
              <option value="">Alle Asset-Typen</option>
              {ASSET_TYPES.map((t) => (
                <option key={t} value={t}>{ASSET_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          <div className="flex h-14 items-center gap-2.5 bg-white px-4 focus-within:shadow-[inset_0_-2px_0_#241a16]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-zinc-500">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
            <input
              inputMode="numeric"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="Max. Preis (EUR)"
              className="h-10 w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-14 items-center justify-center gap-2 bg-stone px-8 text-sm font-semibold text-ink transition-colors hover:bg-[#e6dbcf]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-5-5" />
            </svg>
            Suchen
          </button>
        </form>

        {/* USP-Quick-Presets — investor-spezifische Suchen */}
        <div className="mt-6">
          <p className="eyebrow !text-night-soft">Schnellsuche</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.params)}
                className="border border-white/20 px-3.5 py-2 text-[0.8125rem] font-medium text-white/85 transition-colors hover:border-white hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
