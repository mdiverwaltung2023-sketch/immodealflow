"use client";

import { useEffect, useId, useRef, useState } from "react";
import { dealExample as d, yearlyRent } from "@/content/preview";

const eur = (n: number) => `${new Intl.NumberFormat("de-DE").format(Math.round(n))} €`;
const dec = (n: number, digits = 1) =>
  new Intl.NumberFormat("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

/** Bewertung als Ring, wie im Deal-Radar der App. */
export function ScoreRing({ score, size = 56, tone = "light" }: { score: number; size?: number; tone?: "light" | "dark" }) {
  const r = 24;
  const len = 2 * Math.PI * r;
  return (
    <span
      role="img"
      aria-label={`Bewertung ${score} von 100`}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r={r} fill="none" strokeWidth="4" className={tone === "dark" ? "stroke-paper/15" : "stroke-line"} />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          strokeWidth="4"
          strokeDasharray={`${(score / 100) * len} ${len}`}
          className={tone === "dark" ? "stroke-brand-hell" : "stroke-brand"}
        />
      </svg>
      <span aria-hidden className="relative font-semibold tabular-nums" style={{ fontSize: size * 0.32 }}>
        {score}
      </span>
    </span>
  );
}

/**
 * Produktansicht im Hero: Bietlimit zum Ausprobieren. Der Regler ändert das Gebot,
 * Rendite, Faktor und Abstand zum Limit rechnen live mit.
 */
export function DealPreview({ className = "" }: { className?: string }) {
  const [bid, setBid] = useState<number>(d.bidStart);
  const id = useId();
  const touched = useRef(false);

  // Beim Laden fährt der Regler einmal bis über das Limit und zurück; die erste Eingabe beendet das.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let start = 0;
    const path = [d.bidStart, 430_000, d.bidStart];
    const step = (t: number) => {
      if (touched.current) return;
      start ||= t + 1600;
      const p = Math.min(Math.max((t - start) / 3600, 0), 1) * 2;
      const i = Math.min(Math.floor(p), 1);
      const e = (1 - Math.cos(Math.PI * (p - i))) / 2;
      setBid(Math.round((path[i] + (path[i + 1] - path[i]) * e) / 1000) * 1000);
      if (p < 2) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const gap = d.limit - bid;
  const ok = gap >= 0;
  const pos = (n: number) => ((n - d.bidMin) / (d.bidMax - d.bidMin)) * 100;

  return (
    <div role="group" aria-label="Beispiel: KI-Bietlimit für ein Mehrfamilienhaus" className={`bg-paper p-5 text-ink sm:p-7 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">Beispielobjekt</p>
          <p className="mt-2 text-h3 font-semibold">
            {d.title}, {d.place}
          </p>
          <p className="mt-1 text-[0.875rem] text-ink-soft">
            {d.units} Einheiten · {d.area} m² · Verkehrswert {eur(d.marketValue)}
          </p>
        </div>
        <ScoreRing score={d.score} />
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={id} className="text-[0.875rem] font-medium text-ink-soft">
            Ihr Gebot
          </label>
          <output htmlFor={id} className="text-[1.75rem] font-medium leading-none tracking-[-0.03em] tabular-nums">
            {eur(bid)}
          </output>
        </div>

        <div className="relative mt-5 pb-7">
          <input
            id={id}
            type="range"
            min={d.bidMin}
            max={d.bidMax}
            step={1000}
            value={bid}
            onPointerDown={() => (touched.current = true)}
            onChange={(e) => {
              touched.current = true;
              setBid(Number(e.target.value));
            }}
            aria-valuetext={`${eur(bid)}, ${ok ? "unter" : "über"} dem Bietlimit`}
            className="bid-range"
            style={{ "--p": `${pos(bid)}%`, "--c": ok ? "var(--color-brand)" : "var(--color-over)" } as React.CSSProperties}
          />
          {/* Markierung des Limits: gleicher Versatz wie der Reglerknopf (halbe Knopfbreite) */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col items-center"
            style={{ left: `calc(${pos(d.limit)}% + ${11 - pos(d.limit) * 0.22}px)` }}
          >
            <span className="h-7 w-[2px] bg-ink" />
            <span className="mt-1 whitespace-nowrap text-[0.75rem] font-semibold">Limit {eur(d.limit)}</span>
          </span>
        </div>
      </div>

      <p
        className={`mt-3 px-3 py-2.5 text-[0.875rem] font-semibold ${ok ? "bg-brand-tint text-brand-dark" : "bg-over text-paper"}`}
      >
        {gap === 0 ? "Genau am Bietlimit." : ok ? `${eur(gap)} Luft bis zum Limit` : `${eur(-gap)} über dem Limit: hier besser aussteigen`}
      </p>

      <dl className="mt-5 grid grid-cols-3 gap-px bg-line">
        {[
          ["Bruttorendite", `${dec((yearlyRent / bid) * 100)} %`],
          ["Faktor", dec(bid / yearlyRent)],
          ["Miete / Jahr", eur(yearlyRent)],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col justify-between bg-paper pr-2 pt-1 [&:not(:first-child)]:pl-3">
            <dt className="text-[0.75rem] leading-snug text-ink-soft">{k}</dt>
            <dd className="mt-1 text-[1rem] sm:text-[1.0625rem] whitespace-nowrap font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
