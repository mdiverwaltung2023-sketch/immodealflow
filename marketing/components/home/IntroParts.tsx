"use client";

/**
 * Client pieces of the homepage section "01 — Die Plattform" (see Intro.tsx).
 * Scoped to this section only — shared components stay untouched.
 */
import Image from "next/image";
import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { images, type ImageKey } from "@/content/images";
import { platformFacts } from "@/content/site";
import { formatNumberDE } from "@/lib/format";
import { ease, viewportOnce } from "@/lib/motion";

/* -------------------------------------------------------------------------- */
/* Masked photograph: clip reveal from below + 1.04 → 1.00 settle + fade      */
/* -------------------------------------------------------------------------- */

export function PlatformImage({
  image,
  sizes,
  ratio,
  delay = 0,
  caption,
  className = "",
}: {
  image: ImageKey;
  sizes: string;
  /** Aspect-ratio utilities — fixed box, so the image never shifts layout. */
  ratio: string;
  delay?: number;
  caption?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const img = images[image];
  // Identical initial markup on server and client; reduced motion only shortens
  // the clip/scale transitions after hydration (a soft fade remains).
  const dur = 0.95;
  const t = (d: number) => ({ duration: reduce ? 0 : d, ease, delay: reduce ? 0 : delay });

  return (
    <figure className={className}>
      <motion.div
        className={`relative overflow-hidden bg-stone ${ratio}`}
        initial={{ clipPath: "inset(100% 0% 0% 0%)", opacity: 0 }}
        whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
        viewport={viewportOnce}
        transition={{
          clipPath: t(dur),
          opacity: { duration: reduce ? 0.4 : 0.7, ease, delay: reduce ? 0 : delay },
        }}
      >
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.04 }}
          whileInView={{ scale: 1 }}
          viewport={viewportOnce}
          transition={t(dur + 0.05)}
        >
          <Image src={img.src} alt={img.alt} fill sizes={sizes} className="object-cover" />
        </motion.div>
      </motion.div>
      {caption && (
        <figcaption className="mt-3 flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
          <span aria-hidden className="h-px w-5 bg-current opacity-50" />
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/* Statistics — Architectural Bento Grid                                                              */
/* -------------------------------------------------------------------------- */

const EASE_CSS = "ease-premium"; // cubic-bezier(0.22, 1, 0.36, 1) — globals.css token
const PANEL_STAGGER = 0.12;
const COUNT_DURATION = 1.4;

/** Counts 0 → value once, German formatting; the invisible final value reserves the width. */
function CountUp({
  value,
  decimals,
  prefix,
  suffix,
  start,
  delay,
}: {
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
  start: boolean;
  delay: number;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      done.current = true;
      return;
    }
    if (!start || done.current) return;
    const controls = animate(0, value, {
      duration: COUNT_DURATION,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setDisplay,
      onComplete: () => {
        done.current = true;
        setDisplay(value);
      },
    });
    return () => controls.stop();
  }, [start, reduce, value, delay]);

  const final = `${prefix}${formatNumberDE(value, decimals)}${suffix}`;
  return (
    <span className="inline-grid tabular-nums">
      <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
        {final}
      </span>
      {/* One text node (not prefix/number/suffix nodes) so the suffix never registers as a layout shift. */}
      <span aria-hidden className="col-start-1 row-start-1 whitespace-nowrap">
        {`${prefix}${formatNumberDE(display, decimals)}${suffix}`}
      </span>
      <span className="sr-only">{final}</span>
    </span>
  );
}

const kickerCls = "text-label font-semibold uppercase tabular-nums";

/**
 * 55 / 45 bento: Marktanalyse (full height, with photograph) on the left,
 * KI-Analyse (charcoal) and Fairness (white) stacked on the right.
 * Plays once when the grid enters the viewport; panels stay put afterwards.
 */
export function PlatformBento() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const { market, ai, fairness } = platformFacts;
  const img = images.platformStats;

  // Same initial markup on server and client; reduced motion only zeroes the
  // durations after hydration so everything is visible at once.
  const enter = (step: number, y = 24, duration = 0.7) => ({
    initial: { opacity: 0, y },
    animate: inView ? { opacity: 1, y: 0 } : undefined,
    transition: { duration: reduce ? 0 : duration, ease, delay: reduce ? 0 : step },
  });
  const panelDelay = (i: number) => 0.1 + i * PANEL_STAGGER;

  return (
    <div ref={ref}>
      <motion.p {...enter(0, 8, 0.4)} className="eyebrow mb-6 md:mb-8">
        Daten, die den Unterschied machen.
      </motion.p>

      <dl className="grid gap-3 md:grid-cols-[55fr_45fr] md:grid-rows-2 md:gap-3.5 lg:gap-4">
        {/* 01 — Marktanalyse */}
        <motion.div
          {...enter(panelDelay(0))}
          className="flex flex-col bg-[#e7e7e3] p-5 sm:p-7 md:row-span-2 lg:p-9 xl:p-10"
        >
          <dt className="contents">
            <span className={`${kickerCls} text-ink-soft`}>{market.kicker}</span>
          </dt>
          <dd className="mt-6 md:mt-8 md:mb-10 lg:mt-10">
            <span className="block text-[clamp(3.25rem,1.6rem+3.9vw,6rem)] font-medium leading-[0.95] tracking-[-0.045em] text-ink">
              <CountUp {...market} start={inView} delay={reduce ? 0 : panelDelay(0) + 0.15} />
            </span>
            <span className="mt-3 block text-[clamp(0.9375rem,0.9rem+0.15vw,1.0625rem)] text-ink-soft md:mt-4">
              {market.label}
            </span>
          </dd>
          {/* Photograph: fixed 16:9 frame, hover zoom stays inside it. */}
          <div className="group relative mt-6 aspect-video overflow-hidden bg-stone md:mt-auto">
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="(min-width: 1440px) 700px, (min-width: 768px) 52vw, 92vw"
              className={`object-cover transition-transform duration-500 ${EASE_CSS} group-hover:scale-[1.035]`}
            />
          </div>
        </motion.div>

        {/* 02 — KI-Analyse */}
        <motion.div
          {...enter(panelDelay(1))}
          className={`flex flex-col justify-between gap-8 md:min-h-[13rem] md:gap-10 bg-night p-5 text-paper transition-colors duration-500 ${EASE_CSS} hover:bg-[#1f1f1e] sm:p-7 lg:p-9 xl:p-10`}
        >
          <dt className="contents">
            <span className={`${kickerCls} text-night-soft`}>{ai.kicker}</span>
          </dt>
          <dd>
            <span className="block text-[clamp(2.75rem,1.6rem+2.4vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em]">
              <CountUp {...ai} start={inView} delay={reduce ? 0 : panelDelay(1) + 0.15} />
            </span>
            <span className="mt-3 block max-w-[20rem] text-[clamp(0.9375rem,0.9rem+0.15vw,1.0625rem)] text-night-soft md:mt-4">
              {ai.label}
            </span>
          </dd>
        </motion.div>

        {/* 03 — Fairness */}
        <motion.div
          {...enter(panelDelay(2))}
          className={`flex flex-col justify-between gap-8 md:min-h-[13rem] md:gap-10 bg-paper p-5 transition-colors duration-500 ${EASE_CSS} hover:bg-[#fbfbfa] sm:p-7 lg:p-9 xl:p-10`}
        >
          <dt className="contents">
            <span className={`${kickerCls} text-ink-soft`}>{fairness.kicker}</span>
          </dt>
          <dd>
            {/* AGG: masked fade-up, no counter */}
            <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em] text-[clamp(2.75rem,1.6rem+2.4vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink">
              <motion.span
                className="block"
                initial={{ y: "105%", opacity: 0 }}
                animate={inView ? { y: "0%", opacity: 1 } : undefined}
                transition={{ duration: reduce ? 0 : 0.8, ease, delay: reduce ? 0 : panelDelay(2) + 0.2 }}
              >
                {fairness.text}
              </motion.span>
            </span>
            <span className="mt-3 block max-w-[20rem] text-[clamp(0.9375rem,0.9rem+0.15vw,1.0625rem)] text-ink-soft md:mt-4">
              {fairness.label}
            </span>
          </dd>
        </motion.div>
      </dl>
    </div>
  );
}
