"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight, BadgeCheck, Calculator, ChartColumn, Check, DoorOpen, FileText, type LucideIcon } from "lucide-react";
import { ease, viewportOnce } from "@/lib/motion";
import { RevealHeadline } from "@/components/ui/Reveal";

/**
 * /pricing "02 — Vergleich": Minimal Architectural Feature Gallery.
 *
 * Source of truth is the existing comparison rows passed in from app/pricing/page.tsx:
 *  · rows exclusive to the Investor Club (free === false)  → selectable gallery tabs
 *  · rows available in the free account (free !== false)   → expandable "Grundfunktionen" list
 * The original row text is shown in full as each feature's description. Navigation labels,
 * editorial headlines and icons below are presentation only. A row without a presentation
 * entry is still shown (label/headline derived from its own text), so new or changed rows
 * are never silently dropped.
 */

export type ComparisonRow = { feature: string; free: boolean | string; club: boolean | string };

type Presentation = { label: string; headline: string; icon: LucideIcon };

const presentation: Record<string, Presentation> = {
  "Zugang zu Off-Market-Inseraten": { label: "Off-Market", headline: "Chancen abseits der Portale.", icon: DoorOpen },
  "KI-Bietlimit pro Objekt": { label: "KI-Bietlimit", headline: "Fundierter entscheiden.", icon: Calculator },
  "Volle KI-Analyse: Mietspiegel, Lage, Energiestatus, Off-Market-Vergleiche": {
    label: "KI-Analyse",
    headline: "Immobilien besser verstehen.",
    icon: ChartColumn,
  },
  "Verifiziert-Badge im Investorenprofil": { label: "Verifiziert", headline: "Ihr verifiziertes Profil.", icon: BadgeCheck },
  "Verkaufs-Tools: Preisstrategie, Exposé-Generator, Bonitäts-Check, Verhandlungs-Spickzettel": {
    label: "Verkaufs-Tools",
    headline: "Intelligenter verkaufen.",
    icon: FileText,
  },
};

/** Fallback for rows without a presentation entry: label = text before ":" (max. 3 words). */
function present(feature: string): Presentation {
  return (
    presentation[feature] ?? {
      label: feature.split(":")[0].split(" ").slice(0, 3).join(" "),
      headline: feature.split(":")[0] + ".",
      icon: Check,
    }
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/* ── Entrance (plays once) ── */
const parent: Variants = { hidden: {}, visible: {} };
const fadeUp = (delay: number, y = 6, duration = 0.35): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});
const fadeIn = (delay: number, duration = 0.35): Variants => ({
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration, ease, delay } },
});

/* ── Feature switch ──
   All five features are stacked in one grid cell, so the panel always has the size of the
   longest one and never resizes. Outgoing layer: 140ms fade + 5px up. Incoming layer: its
   parts rise 7px and fade in with a short stagger (≈ 450ms in total). The incoming parts
   start after the outgoing fade, so texts never overlap, and every layer is driven by the
   current selection, so rapid switching always settles on the latest choice. */
const layerV: Variants = {
  out: { opacity: 0, y: -5, transition: { duration: 0.14, ease } },
  in: { opacity: 1, y: 0, transition: { duration: 0 } },
};
const partV = (k: number): Variants => ({
  out: {},
  in: { opacity: [0, 1], y: [7, 0], transition: { duration: 0.28, ease, delay: 0.08 + k * 0.03 } },
});

export function InvestorClubComparison({ rows }: { rows: ComparisonRow[] }) {
  const clubRows = rows.filter((r) => r.free === false && r.club !== false);
  const freeRows = rows.filter((r) => r.free !== false);
  const freeAlsoInClub = freeRows.every((r) => r.club !== false);

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const tabId = (i: number) => `${uid}-tab-${i}`;
  const panelId = `${uid}-panel`;
  const freeId = `${uid}-free`;

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = clubRows.length;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % n;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <header>
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{ duration: 0.32, ease }}
          className="eyebrow mb-[var(--label-gap)] flex items-center gap-3"
        >
          <span className="tabular-nums">02</span>
          <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          <span>Vergleich</span>
        </motion.p>
        <RevealHeadline
          id="vergleich-title"
          lines={["Kostenlos starten, jederzeit erweitern."]}
          delay={0.06}
          lineDuration={0.55}
          className="text-section font-medium text-balance"
        />
      </header>

      <motion.div initial="hidden" whileInView="visible" viewport={viewportOnce} variants={parent} className="mt-[var(--heading-gap)]">
        {/* Gallery: navigation ~32% / detail panel ~68% */}
        <div className="grid gap-4 md:grid-cols-[minmax(0,32fr)_minmax(0,68fr)] md:gap-6 lg:gap-8">
          {/* Left — feature navigation */}
          <div>
            <motion.p variants={fadeIn(0.06, 0.3)} id={`${uid}-label`} className="eyebrow mb-2.5">
              Investor Club
            </motion.p>
            <div
              role="tablist"
              aria-labelledby={`${uid}-label`}
              aria-orientation="vertical"
              className="grid grid-cols-2 gap-1 md:flex md:flex-col"
            >
              {clubRows.map((r, i) => {
                const selected = i === active;
                return (
                  <motion.button
                    key={r.feature}
                    variants={fadeUp(0.1 + i * 0.045, 6, 0.34)}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    id={tabId(i)}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={panelId}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className={`group relative flex h-10 w-full items-center justify-between gap-3 px-3 text-[0.9375rem] font-medium tracking-[-0.01em] transition-colors duration-[220ms] ease-premium md:px-3.5 ${
                      clubRows.length % 2 === 1 && i === clubRows.length - 1 ? "col-span-2" : ""
                    } ${
                      selected ? "text-ink" : "text-ink-soft hover:bg-ink/[0.035] hover:text-ink"
                    }`}
                  >
                    {/* Shared active background — slides between items */}
                    {selected && (
                      <motion.span
                        layoutId={`${uid}-indicator`}
                        aria-hidden
                        className="absolute inset-0 bg-stone"
                        transition={{ duration: 0.3, ease }}
                      />
                    )}
                    <span className="relative whitespace-nowrap">{present(r.feature).label}</span>
                    <ArrowRight
                      aria-hidden
                      strokeWidth={1.6}
                      className={`relative size-3.5 shrink-0 transition-[transform,opacity] duration-[250ms] ease-premium motion-reduce:transition-none ${
                        selected
                          ? "translate-x-[3px] opacity-100 motion-reduce:translate-x-0"
                          : "opacity-50 group-hover:translate-x-[2px] group-hover:opacity-80 motion-reduce:group-hover:translate-x-0"
                      }`}
                    />
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Right — detail panel. Fixed by its longest feature; content swaps inside it. */}
          <motion.div
            variants={fadeUp(0.12, 7, 0.5)}
            role="tabpanel"
            id={panelId}
            aria-labelledby={tabId(active)}
            tabIndex={0}
            className="grid bg-stone px-5 py-6 md:px-7 md:py-7 lg:px-9"
          >
            {clubRows.map((r, i) => {
              const p = present(r.feature);
              const Icon = p.icon;
              const on = i === active;
              return (
                <motion.div
                  key={r.feature}
                  aria-hidden={!on}
                  inert={!on}
                  initial={false}
                  animate={on ? "in" : "out"}
                  variants={layerV}
                  className={`[grid-area:1/1] flex flex-col justify-center ${on ? "" : "pointer-events-none select-none"}`}
                >
                  <motion.div variants={partV(0)} className="flex items-center justify-between gap-4">
                    <Icon aria-hidden strokeWidth={1.4} className="size-[1.375rem] text-ink" />
                    <span className="text-[0.6875rem] font-semibold tabular-nums tracking-[0.12em] text-ink-soft">
                      {pad(i + 1)} / {pad(clubRows.length)}
                    </span>
                  </motion.div>
                  <motion.h3
                    variants={partV(1)}
                    className="mt-5 text-h3 font-medium text-pretty"
                  >
                    {p.headline}
                  </motion.h3>
                  {/* Original comparison text, unabridged */}
                  <motion.p
                    variants={partV(2)}
                    className="mt-2.5 max-w-[40rem] text-[0.9375rem] leading-[1.5] text-ink-soft hyphens-manual text-pretty md:text-base"
                  >
                    {r.feature}.
                  </motion.p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Free-account features — collapsed by default */}
        <motion.div variants={fadeIn(0.3, 0.35)} className="mt-4 border-t border-line md:mt-5">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={freeId}
            onClick={() => setOpen((o) => !o)}
            className="group flex w-full items-center justify-between gap-4 py-3 text-left"
          >
            <span className="flex flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:items-baseline">
              <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">
                {freeRows.length} kostenlose Grundfunktionen inklusive
              </span>
              {freeAlsoInClub && (
                <span className="text-[0.8125rem] text-ink-soft transition-colors duration-[220ms] ease-premium group-hover:text-ink">
                  Im kostenlosen Konto und im Investor Club enthalten.
                </span>
              )}
            </span>
            {/* Plus → minus: the vertical bar folds away */}
            <span
              aria-hidden
              className="relative grid size-7 shrink-0 place-items-center text-ink-soft transition-colors duration-[220ms] ease-premium group-hover:text-ink"
            >
              <span className="absolute h-px w-3 bg-current" />
              <span
                className={`absolute h-3 w-px bg-current transition-transform duration-300 ease-premium motion-reduce:transition-none ${
                  open ? "scale-y-0" : "scale-y-100"
                }`}
              />
            </span>
          </button>

          <motion.div
            id={freeId}
            aria-hidden={!open}
            inert={!open}
            initial={false}
            animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.35, ease }}
            className="overflow-hidden"
          >
            <ul className="grid gap-x-8 gap-y-2.5 pb-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
              {freeRows.map((r, i) => (
                <motion.li
                  key={r.feature}
                  initial={false}
                  animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
                  transition={open ? { duration: 0.28, ease, delay: 0.06 + i * 0.03 } : { duration: 0.12, ease }}
                  className="flex items-start gap-3 text-[0.9063rem] leading-[1.45]"
                >
                  <Check aria-hidden className="mt-[0.3em] size-3.5 shrink-0 text-ink" strokeWidth={1.8} />
                  <span className="hyphens-manual text-pretty">
                    {r.feature.replace(/ · /g, " · ")}
                    {typeof r.free === "string" && (
                      <>
                        {" "}
                        <span className="whitespace-nowrap">
                          — <strong className="font-semibold">{r.free}</strong>
                        </span>
                      </>
                    )}
                  </span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  );
}
