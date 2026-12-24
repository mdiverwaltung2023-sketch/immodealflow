"use client";

/**
 * Reusable valuation result — presentation only.
 * Zeigt das Ergebnis aus lib/tools/estimate.ts → fetchEstimate().
 * The user's entered details are always shown separately in the right column.
 */
import { motion, useReducedMotion } from "motion/react";
import { ButtonLink } from "@/components/ui/Button";
import { formatArea, formatEUR, formatNumberDE } from "@/lib/format";
import { estimateAssetTypes, type EstimateRequest, type Valuation } from "@/lib/tools/estimate";
import { rangeLine, rangeMarker, revealItem, staggerParent } from "./valuationMotion";

function formatMoney(amount: number, currency: string) {
  if (currency === "EUR") return formatEUR(amount);
  return new Intl.NumberFormat("de-DE", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

const t = {
  kicker: "Marktorientierung",
  sub: "Grobe Orientierung, kein Gutachten",
  lowCaption: "Untere Schätzung",
  highCaption: "Obere Schätzung",
} as const;

export function ValuationResult({
  valuation,
  input,
  signUpHref,
}: {
  valuation: Valuation;
  input: EstimateRequest;
  signUpHref: string;
}) {
  const reduce = !!useReducedMotion();
  const item = revealItem(reduce);
  const { value, low, high, currency } = valuation;
  const markerPct = value === null ? null : high === low ? 50 : ((value - low) / (high - low)) * 100;
  const assetLabel = estimateAssetTypes.find((o) => o.value === input.assetType)?.label ?? input.assetType;

  const entered = [
    { label: "Standort", value: input.city },
    { label: "Immobilienart", value: assetLabel },
    { label: "Wohnfläche", value: formatArea(input.livingArea) },
    { label: "Baujahr", value: String(input.yearBuilt) },
  ];

  return (
    <motion.div variants={staggerParent(reduce)} initial="hidden" animate="visible">
      <motion.p variants={item} className="eyebrow">
        {`${t.kicker} · ${input.city}`}
      </motion.p>

      <div className="mt-6 grid gap-8 md:mt-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-0">
        {/* Left — valuation (example or genuine) */}
        <motion.section variants={item} aria-label="Geschätzter Marktwert" className="md:border-r md:border-line md:pr-10 lg:pr-14">
          <h3 className="text-[0.9375rem] font-medium text-ink">Geschätzter Marktwert</h3>
          <p
            className={`mt-3 font-medium leading-none tracking-[-0.04em] tabular-nums ${
              value === null ? "text-[clamp(2rem,1.5rem+1.6vw,3rem)]" : "text-[clamp(2.75rem,1.9rem+2.4vw,4.5rem)]"
            }`}
          >
            {value === null ? `${formatMoney(low, currency)} – ${formatMoney(high, currency)}` : formatMoney(value, currency)}
          </p>
          <p className="mt-3 text-ink-soft">{t.sub}</p>

          {/* Range indicator — a plain example span in demo mode, not a confidence interval */}
          <div className="mt-8 md:mt-10" role="group" aria-label={`Wertspanne von ${formatMoney(low, currency)} bis ${formatMoney(high, currency)}`}>
            <div className="relative h-3" aria-hidden>
              <motion.span
                variants={rangeLine(reduce)}
                className="absolute inset-x-0 top-1/2 h-px origin-left -translate-y-1/2 bg-line-strong"
              />
              <motion.span variants={rangeLine(reduce)} className="absolute left-0 top-1/2 h-3 w-px origin-left -translate-y-1/2 bg-line-strong" />
              <motion.span variants={rangeMarker(reduce)} className="absolute right-0 top-1/2 h-3 w-px -translate-y-1/2 bg-line-strong" />
              {markerPct !== null && (
                <motion.span
                  variants={rangeMarker(reduce)}
                  className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand"
                  style={{ left: `${markerPct}%` }}
                />
              )}
            </div>
            <div className="mt-3 flex justify-between gap-4 text-[0.8125rem]">
              <div>
                <p className="font-medium tabular-nums text-ink">{formatMoney(low, currency)}</p>
                <p className="text-ink-soft">{t.lowCaption}</p>
              </div>
              <div className="text-right">
                <p className="font-medium tabular-nums text-ink">{formatMoney(high, currency)}</p>
                <p className="text-ink-soft">{t.highCaption}</p>
              </div>
            </div>
          </div>

          {/* Optional supporting information — genuine API responses only */}
          {(valuation.perSqm !== undefined || valuation.details.length > 0) && (
            <dl className="mt-8 border-t border-line text-[0.875rem]">
              {valuation.perSqm !== undefined && (
                <Row label="Preis pro m²" value={`${formatNumberDE(valuation.perSqm)} ${currency === "EUR" ? "€" : currency}`} />
              )}
              {valuation.details.map((d) => <Row key={d.label} label={d.label} value={d.value} />)}
            </dl>
          )}
          {valuation.note && <p className="mt-4 text-[0.8125rem] text-ink-soft">{valuation.note}</p>}
        </motion.section>

        {/* Right — the user's own input, always kept separate from the valuation */}
        <motion.section variants={item} aria-label="Ihre eingegebenen Eckdaten" className="border-t border-line pt-8 md:border-t-0 md:pl-10 md:pt-0 lg:pl-14">
          <h3 className="text-[0.9375rem] font-medium text-ink">Ihre eingegebenen Eckdaten</h3>
          <dl className="mt-4 border-t border-line">
            {entered.map((r) => <Row key={r.label} label={r.label} value={r.value} />)}
          </dl>
        </motion.section>
      </div>

      {/* Registration CTA — existing sign-up redirect with the entered data */}
      <motion.div
        variants={item}
        className="mt-8 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="font-medium text-ink">Jetzt richtig durchrechnen.</p>
          <p className="mt-1 text-ink-soft">Mit Finanzierung, Cashflow und Bietlimit in Ihrem kostenlosen Konto.</p>
        </div>
        <ButtonLink href={signUpHref} className="w-full sm:w-auto">Kostenlos fortfahren</ButtonLink>
      </motion.div>
    </motion.div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-b border-line py-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
