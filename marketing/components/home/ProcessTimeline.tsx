"use client";

import { useState } from "react";
import { motion, type Variants } from "motion/react";
import { ease, viewportOnce } from "@/lib/motion";
import { SectionHeading } from "@/components/ui/SectionHeading";

type Step = { title: string; text: string };

/**
 * Homepage-only "07 — Ablauf": floating connected timeline.
 * The shared <Process> (still used by /verkaufen "02 — Methode") is unchanged.
 *
 * Desktop/tablet: three equal columns, one continuous 1px line from the centre of the first
 * circle to the centre of the last; the circles have the page background, so the line never
 * shows through them. Mobile: vertical timeline, circles left, line segments between circles.
 *
 * Hover (pointer devices): the hovered step's circle fills; leaving the list restores step 01.
 * Nothing moves or resizes on hover. Entrance plays once; reduced motion shows everything
 * immediately via CSS (no render-time branching → no hydration mismatch).
 */

// Entrance timeline (s), relative to the timeline entering the viewport.
const T = { first: 0.3, line: 0.4, lineDur: 0.8, text: 0.6, textStep: 0.11 };
const circleDelay = (i: number, n: number) => (i === 0 ? T.first : T.line + (T.lineDur * i) / Math.max(1, n - 1) - 0.05);

const circleV = (delay: number): Variants => ({
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease, delay } },
});
const lineV: Variants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: T.lineDur, ease, delay: T.line } },
};
const segV = (delay: number): Variants => ({
  hidden: { scaleY: 0 },
  visible: { scaleY: 1, transition: { duration: 0.35, ease, delay } },
});
const textV = (delay: number): Variants => ({
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease, delay } },
});

/** Hyphenated compounds ("Off-Market-Zugang") stay on one line; the text itself is unchanged. */
function keepCompounds(text: string) {
  return text.split(/(\s+)/).map((part, i) =>
    part.includes("-") ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Reduced motion: show the finished state immediately (CSS overrides motion's inline styles). */
const still = "motion-reduce:!opacity-100 motion-reduce:![transform:none]";

export function ProcessTimeline({
  steps,
  intro,
  id = "ablauf",
}: {
  steps: Step[];
  intro: string;
  id?: string;
}) {
  // Highlighted step: the hovered one, otherwise step 01.
  const [hovered, setHovered] = useState<number | null>(null);
  const active = hovered ?? 0;
  const n = steps.length;

  return (
    // Spacing: standard `.section` (half the section gap top and bottom), like its neighbours.
    <section
      id={id}
      className="section"
      aria-labelledby={`${id}-title`}
    >
      <div className="container-site">
        <SectionHeading id={`${id}-title`} index="07" eyebrow="Ablauf" title={["So funktioniert’s."]} intro={intro} />

        <motion.ol
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          onMouseLeave={() => setHovered(null)}
          className="relative mt-[var(--heading-gap)] grid gap-0 [--c:3rem] md:grid-cols-3 md:gap-x-6 md:[--c:4rem] lg:[--c:4.5rem]"
        >
          {/* Desktop/tablet: one continuous line, centre of circle 01 → centre of the last circle */}
          <motion.span
            aria-hidden
            variants={lineV}
            className={`pointer-events-none absolute top-[calc(var(--c)/2)] hidden h-px origin-left bg-line-strong md:block ${still}`}
            style={{ left: `calc(100% / ${n * 2})`, right: `calc(100% / ${n * 2})` }}
          />

          {steps.map((s, i) => {
            const on = i === active;
            const last = i === n - 1;
            return (
              <li
                key={s.title}
                onMouseEnter={() => setHovered(i)}
                className={`relative grid grid-cols-[var(--c)_minmax(0,1fr)] gap-x-4 md:flex md:flex-col md:items-center md:text-center ${last ? "" : "pb-6 md:pb-0"}`}
              >
                {/* Mobile: vertical segment from this circle to the next */}
                {!last && (
                  <motion.span
                    aria-hidden
                    variants={segV(circleDelay(i, n) + 0.15)}
                    className={`pointer-events-none absolute bottom-0 left-[calc(var(--c)/2)] top-[var(--c)] w-px origin-top bg-line-strong md:hidden ${still}`}
                  />
                )}

                <motion.span
                  aria-hidden
                  variants={circleV(circleDelay(i, n))}
                  className={`relative z-10 grid size-[var(--c)] shrink-0 place-items-center rounded-full border text-[1.125rem] font-medium tabular-nums tracking-[-0.02em] transition-[background-color,border-color,color] ease-premium [transition-duration:400ms,400ms,320ms] md:text-[1.5rem] lg:text-[1.625rem] ${
                    on ? "border-brand bg-brand text-paper" : "border-ink/70 bg-canvas text-ink"
                  } ${still}`}
                >
                  {String(i + 1).padStart(2, "0")}
                </motion.span>

                <motion.div variants={textV(T.text + i * T.textStep)} className={`pt-2.5 md:pt-0 ${still}`}>
                  <h3
                    className={`text-[clamp(1.125rem,1rem+0.45vw,1.375rem)] font-semibold leading-[1.25] tracking-[-0.015em] transition-colors duration-[320ms] ease-premium md:mt-5 ${
                      on ? "text-ink" : "text-ink/80"
                    }`}
                  >
                    <span className="sr-only">Schritt {i + 1}: </span>
                    {s.title}
                  </h3>
                  <p className="mt-1.5 max-w-[20rem] text-[0.9375rem] leading-[1.6] text-ink-soft hyphens-manual text-pretty md:mx-auto md:mt-2">
                    {keepCompounds(s.text)}
                  </p>
                </motion.div>
              </li>
            );
          })}
        </motion.ol>
      </div>
    </section>
  );
}
