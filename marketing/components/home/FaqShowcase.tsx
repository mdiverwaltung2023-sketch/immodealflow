"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { motion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { FaqItem } from "@/components/ui/Accordion";
import { ease, viewportOnce } from "@/lib/motion";

/**
 * Homepage-only "09 — Fragen" question & answer showcase.
 * The shared <Accordion> (used on /pricing, /verkaufen, /mieten) is unchanged.
 *
 * Stable dimensions: every answer is rendered in the same grid cell of the
 * dark panel (inactive ones transparent + aria-hidden), so from md upwards the
 * panel is always as tall as the longest answer at the current width — no
 * fixed height, no clipping, no resizing when switching. Below md only the
 * active answer takes space, so the panel adapts naturally on phones.
 */

const pad = (n: number) => String(n).padStart(2, "0");

// Outgoing content fades out (150ms); the incoming one starts as it reaches ~0
// (no overlapping text, minimal empty frames), rises 9px and staggers
// heading → divider → answer. Whole switch ≈ 470ms.
const OUT = 0.15;
const IN_DELAY = 0.11;
const layer: Variants = {
  out: { opacity: 0, transition: { duration: OUT, ease } },
  in: { opacity: 1, transition: { duration: 0, delayChildren: IN_DELAY, staggerChildren: 0.05 } },
};
const part: Variants = {
  out: { opacity: 0, y: 0, transition: { duration: OUT, ease } },
  in: { opacity: [0, 1], y: [9, 0], transition: { duration: 0.32, ease } },
};
const divider: Variants = {
  out: { opacity: 0, scaleX: 1, transition: { duration: OUT, ease } },
  in: { opacity: [0, 1], scaleX: [0.4, 1], transition: { duration: 0.32, ease } },
};

const rowsEnter: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } } };
const rowEnter: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};

export function FaqShowcase({ items }: { items: FaqItem[] }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const tabId = (i: number) => `${uid}-q${i}`;
  const panelId = `${uid}-panel`;
  const total = pad(items.length);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = items.length - 1;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (i === last ? 0 : i + 1)
      : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus({ preventScroll: true });
  };

  return (
    <div className="container-site">
      {/* Compact heading */}
      <motion.p
        className="eyebrow mb-[var(--label-gap)] flex items-center gap-3"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={viewportOnce}
        transition={{ duration: 0.6, ease }}
      >
        <span className="tabular-nums">09</span>
        <span aria-hidden className="h-px w-8 bg-current opacity-50" />
        <span>Fragen</span>
      </motion.p>
      <motion.h2
        id="faq-title"
        className="text-section font-medium text-balance"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewportOnce}
        transition={{ duration: 0.7, ease, delay: 0.06 }}
      >
        Was Sie wissen sollten.
      </motion.h2>

      <div className="mt-[var(--heading-gap)] grid gap-6 md:grid-cols-[minmax(0,53fr)_minmax(0,47fr)] md:gap-7 lg:gap-8">
        {/* Left — question navigation */}
        <motion.div
          role="tablist"
          aria-orientation="vertical"
          aria-label="Häufige Fragen"
          className="relative grid auto-rows-fr border-t border-line"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          variants={rowsEnter}
        >
          {/* Active background indicator — slides between equal-height rows */}
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 bg-[#e8e8e4]"
            style={{ height: `${100 / items.length}%` }}
            initial={false}
            animate={{ y: `${active * 100}%` }}
            transition={{ duration: 0.38, ease }}
          />
          {items.map((item, i) => {
            const selected = i === active;
            return (
              <motion.button
                key={item.q}
                variants={rowEnter}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                id={tabId(i)}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`group relative flex w-full items-center gap-4 border-b border-line px-4 py-3.5 text-left transition-colors duration-[280ms] ease-premium focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ink md:gap-5 md:px-5 ${
                  selected ? "" : "hover:bg-[#efefec]"
                }`}
              >
                <span
                  className={`w-5 shrink-0 text-[0.75rem] font-semibold tabular-nums tracking-[0.04em] transition-colors duration-[280ms] ease-premium ${
                    selected ? "text-ink" : "text-ink-soft group-hover:text-ink"
                  }`}
                >
                  {pad(i + 1)}
                </span>
                <span
                  className={`flex-1 text-[clamp(1rem,0.95rem+0.2vw,1.125rem)] leading-[1.4] tracking-[-0.01em] transition-[font-variation-settings,color] duration-[280ms] ease-premium ${
                    selected ? "font-medium text-ink" : "font-normal text-ink"
                  }`}
                >
                  {item.q}
                </span>
                <ArrowUpRight
                  aria-hidden
                  strokeWidth={1.6}
                  className={`size-4 shrink-0 transition-[transform,color,opacity] duration-[280ms] ease-premium ${
                    selected
                      ? "text-ink opacity-100"
                      : "text-ink-soft opacity-50 group-hover:translate-x-[3px] group-hover:-translate-y-[3px] group-hover:opacity-100 motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                  }`}
                />
              </motion.button>
            );
          })}
        </motion.div>

        {/* Right — dark answer panel */}
        <motion.div
          id={panelId}
          role="tabpanel"
          aria-labelledby={tabId(active)}
          className="on-dark flex flex-col bg-ink p-6 text-paper lg:p-7"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewportOnce}
          transition={{ duration: 0.7, ease, delay: 0.2 }}
        >
          <motion.div
            className="flex flex-1 flex-col"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={viewportOnce}
            transition={{ duration: 0.5, ease, delay: 0.45 }}
          >
            {/* Counter "01 / 04" */}
            <p className="flex text-[0.75rem] font-semibold tabular-nums tracking-[0.12em] text-night-soft">
              <span className="grid" aria-hidden>
                {items.map((_, i) => (
                  <motion.span
                    key={i}
                    className="[grid-area:1/1]"
                    initial={false}
                    animate={i === active ? "in" : "out"}
                    variants={{
                      out: { opacity: 0, transition: { duration: OUT, ease } },
                      in: { opacity: 1, transition: { duration: 0.3, ease, delay: IN_DELAY } },
                    }}
                  >
                    {pad(i + 1)}
                  </motion.span>
                ))}
              </span>
              <span aria-hidden>&nbsp;/ {total}</span>
              <span className="sr-only">
                Frage {active + 1} von {items.length}
              </span>
            </p>

            {/* All answers share one cell → panel height = longest answer (md+) */}
            <div className="mt-4 grid flex-1">
              {items.map((item, i) => {
                const on = i === active;
                return (
                  <motion.div
                    key={item.q}
                    aria-hidden={!on}
                    className={`[grid-area:1/1] flex flex-col justify-center ${on ? "" : "pointer-events-none select-none max-md:hidden"}`}
                    initial={false}
                    animate={on ? "in" : "out"}
                    variants={layer}
                  >
                    <motion.h3
                      variants={part}
                      className="text-h3 font-medium text-paper"
                    >
                      {item.q}
                    </motion.h3>
                    <motion.span aria-hidden variants={divider} className="mt-4 block h-px w-10 origin-left bg-white/25" />
                    <motion.p variants={part} className="mt-4 text-[0.9375rem] leading-[1.6] text-night-soft md:text-[1rem]">
                      {item.a}
                    </motion.p>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
