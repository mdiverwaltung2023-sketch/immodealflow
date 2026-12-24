"use client";

import { useState } from "react";
import { CheckoutButton } from "./CheckoutButton";
import type { UserPlanT } from "@/lib/api";

/**
 * Phase L9 — Pricing-Pivot.
 *
 * Zwei Karten: Beobachter (Free) + Investor Club (19 €/Mo, 190 €/Jahr).
 * Verkaeufer-Pro entfaellt; Verkaeufer/Vermieter inserieren in der
 * Wachstumsphase generell kostenlos. Bestandskunden auf SELLER_PRO
 * laufen am Periodenende automatisch auf FREE.
 *
 * Tonalitaet: Mitgliedschaft im Investment-Club, nicht "SaaS-Plan".
 */

type Interval = "monthly" | "yearly";

const FREE_FEATURES = [
  { label: "Inseriere als Verkäufer oder Vermieter — unbegrenzt", bold: true },
  { label: "Durchsuche den öffentlichen Marktplatz" },
  { label: "Lege Watchlist-Objekte an" },
  { label: "Eigenes Profil mit Verifizierung" }
];

const INVESTOR_FEATURES: { label: string; bold?: boolean }[] = [
  { label: "Off-Market-Inserate gezielt finden", bold: true },
  { label: "KI-Bietlimit pro Objekt — eine nachvollziehbare Obergrenze für dein Gebot", bold: true },
  { label: "Marktvergleich auf Knopfdruck — Yield, Mietmultiplikator, WALT" },
  { label: "Verifiziert-Badge — Verkäufer sehen, mit wem sie sprechen" },
  { label: "Investor-Profil mit Trackrecord — du wirst sichtbar, nicht nur ein Name" },
  { label: "Unbegrenzte Anfragen — kein Tageslimit, kein Stress" }
];

const INVESTOR_PRICE_MONTHLY = 19;
const INVESTOR_PRICE_YEARLY = 190;

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(n);
}

type Props = {
  currentPlan: UserPlanT;
  stripeReady: boolean;
  /** Vorauswahl, z. B. von der Website (?laufzeit=jaehrlich) */
  start?: Interval;
};

export function PricingTable({ currentPlan, stripeReady, start = "monthly" }: Props) {
  const [interval, setInterval] = useState<Interval>(start);

  const investorPrice =
    interval === "monthly" ? INVESTOR_PRICE_MONTHLY : INVESTOR_PRICE_YEARLY;
  const isCurrentInvestor = currentPlan === "INVESTOR_PRO";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[45fr_55fr]">
        <section className="auf-dunkel flex flex-col bg-night p-6 text-white sm:p-8" aria-label="Investor Club">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="eyebrow !text-night-soft">Mitgliedschaft</p>
            <div role="radiogroup" aria-label="Laufzeit" className="grid grid-cols-2 border border-white/20 p-[3px]">
              {(["monthly", "yearly"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={interval === k}
                  onClick={() => setInterval(k)}
                  className={`h-10 px-4 text-[0.8125rem] font-semibold transition-colors duration-300 ease-premium sm:h-9 ${
                    interval === k ? "bg-white text-ink" : "text-night-soft hover:text-white"
                  }`}
                >
                  {k === "monthly" ? "Monatlich" : "Jährlich"}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-10 flex items-baseline gap-3">
            <span className="text-[clamp(3.5rem,2.6rem+3vw,5.5rem)] font-medium leading-none tracking-[-0.05em] tabular-nums">{eur(investorPrice)}</span>
            <span className="text-night-soft">pro {interval === "monthly" ? "Monat" : "Jahr"}</span>
          </p>
          <p className="mb-10 mt-3 text-sm text-night-soft">
            {interval === "yearly" ? "2 Monate gratis · 38 € Ersparnis pro Jahr" : "Kündbar zum Ende des Monats"}
          </p>
          <div className="mt-auto">
            <CheckoutButton
              plan="INVESTOR_PRO"
              interval={interval}
              label="Jetzt Mitglied werden"
              disabledReason={!stripeReady ? "Zahlung noch nicht eingerichtet" : isCurrentInvestor ? "Dein aktueller Tarif" : null}
            />
            <p className="mt-3 text-xs text-night-soft">Karte, SEPA oder Apple Pay. Inklusive MwSt.</p>
          </div>
        </section>

        <section className="border border-line bg-white p-6 sm:p-8" aria-label="Leistungen">
          <h2 className="text-2xl text-ink">Das ist drin.</h2>
          <ul className="mt-6">
            {INVESTOR_FEATURES.map((f) => {
              const [titel, rest] = f.label.split(" — ");
              return (
                <li key={f.label} className="flex gap-4 border-t border-line py-3.5">
                  <Haken />
                  <span className="text-[0.9375rem]">
                    <span className="font-semibold text-ink">{titel}</span>
                    {rest ? <span className="block text-[0.8125rem] text-ink-soft">{rest.charAt(0).toUpperCase() + rest.slice(1)}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="grid gap-x-10 gap-y-4 bg-stone p-6 sm:p-8 lg:grid-cols-[1fr_2fr]" aria-label="Kostenlos">
        <div>
          <h2 className="text-lg font-medium text-ink">Beobachter</h2>
          <p className="mt-1 text-sm text-ink-soft">Kostenlos, dauerhaft{currentPlan === "FREE" ? ". Dein aktueller Tarif." : "."}</p>
        </div>
        <ul className="grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">
          {FREE_FEATURES.map((f) => (
            <li key={f.label} className="flex gap-3">
              <Haken />
              {f.label.replace(" — ", ", ")}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Haken() {
  return (
    <svg className="mt-1 h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
