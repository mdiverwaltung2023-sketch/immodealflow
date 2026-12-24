"use client";

/**
 * Homepage "05 — Haltung" — compact dark editorial manifesto.
 * Upper area: text (≈41 %) + one wide photograph (≈59 %).
 * Lower area: hairline divider + four principles in one row (2 × 2 on tablet).
 * Entrance plays once; afterwards everything stays put. Hydration-safe: identical
 * initial markup on server and client, reduced motion only zeroes durations.
 */
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Fragment, useRef } from "react";
import { principles } from "@/content/home";
import { images } from "@/content/images";
import { ease } from "@/lib/motion";

const LINES = ["Mehr als", "Immobilien."];
const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

export function Philosophy() {
  const introRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const introIn = useInView(introRef, VIEWPORT);
  const listIn = useInView(listRef, VIEWPORT);
  const reduce = useReducedMotion();
  const img = images.haltungVilla;

  const t = (duration: number, delay = 0) => ({ duration: reduce ? 0 : duration, delay: reduce ? 0 : delay, ease });
  const up = (on: boolean, delay: number, y = 10, duration = 0.5) => ({
    initial: { opacity: 0, y },
    animate: on ? { opacity: 1, y: 0 } : undefined,
    transition: t(duration, delay),
  });

  return (
    <section
      className="on-dark section bg-night text-paper"
      aria-labelledby="haltung-title"
    >
      <div className="container-site">
        {/* Upper area — editorial introduction */}
        <div
          ref={introRef}
          className="grid gap-y-9 md:grid-cols-[minmax(0,41fr)_minmax(0,59fr)] md:items-center md:gap-x-10 lg:gap-x-14 xl:gap-x-20"
        >
          <div>
            <motion.p {...up(introIn, 0, 8, 0.4)} className="eyebrow mb-[var(--label-gap)] flex items-center gap-3 !text-night-soft">
              <span className="tabular-nums">05</span>
              <span aria-hidden className="h-px w-8 bg-current opacity-50" />
              <span>Haltung</span>
            </motion.p>

            {/* Masked line-by-line reveal; stationary afterwards */}
            <h2
              id="haltung-title"
              aria-label={LINES.join(" ")}
              className="text-section font-medium text-balance"
            >
              {LINES.map((line, i) => (
                <Fragment key={line}>
                {i > 0 ? " " : null}
                <span aria-hidden className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em] align-top">
                  <motion.span
                    className="block"
                    initial={{ y: "105%" }}
                    animate={introIn ? { y: "0%" } : undefined}
                    transition={t(0.76, 0.08 + i * 0.12)}
                  >
                    {line}
                  </motion.span>
                </span>
                </Fragment>
              ))}
            </h2>

            <motion.p
              {...up(introIn, 0.36)}
              className="mt-5 max-w-[24rem] text-[clamp(1rem,0.95rem+0.2vw,1.125rem)] leading-[1.55] text-night-soft"
            >
              Transparente Entscheidungen.
              <br />
              Ein Geschäftsmodell, das zu Ihnen passt.
            </motion.p>

            <motion.div {...up(introIn, 0.46, 6, 0.45)} className="mt-6">
              <Link
                href="/verkaufen"
                className="group inline-flex items-center gap-2 py-1.5 text-[0.9375rem] font-semibold text-paper"
              >
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-premium group-hover:bg-[length:100%_1px] group-focus-visible:bg-[length:100%_1px] motion-reduce:transition-none">
                  Zum Verkaufsberater
                </span>
                <ArrowUpRight
                  aria-hidden
                  strokeWidth={1.6}
                  className="size-4 transition-transform duration-[280ms] ease-premium group-hover:-translate-y-[3px] group-hover:translate-x-[3px] motion-reduce:transition-none"
                />
              </Link>
            </motion.div>
          </div>

          {/* One wide photograph — masked entrance, contained hover zoom */}
          <motion.figure
            className="group relative aspect-[16/9] overflow-hidden bg-[#222221] md:aspect-[4/3] lg:aspect-auto lg:h-[clamp(15rem,min(20vw,calc(100svh-27rem)),17.75rem)]"
            initial={{ clipPath: "inset(0% 100% 0% 0%)", opacity: 0 }}
            animate={introIn ? { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } : undefined}
            transition={{ clipPath: t(0.86, 0.12), opacity: t(reduce ? 0.3 : 0.6, 0.12) }}
          >
            <motion.div
              className="absolute inset-0"
              initial={{ scale: 1.04 }}
              animate={introIn ? { scale: 1 } : undefined}
              transition={t(0.9, 0.12)}
            >
              <div className="absolute inset-0 transition-transform duration-[600ms] ease-premium group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(min-width: 1440px) 760px, (min-width: 1024px) 56vw, (min-width: 768px) 58vw, 100vw"
                  className="object-cover object-[50%_60%]"
                />
              </div>
            </motion.div>
            <figcaption className="absolute bottom-3 left-3 z-10 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
              Symbolbild
            </figcaption>
          </motion.figure>
        </div>

        {/* Lower area — four principles */}
        <div ref={listRef} className="relative mt-10 pt-6 lg:mt-8 lg:pt-5">
          <motion.span
            aria-hidden
            className="absolute inset-x-0 top-0 h-px origin-left bg-white/15"
            initial={{ scaleX: 0 }}
            animate={listIn ? { scaleX: 1 } : undefined}
            transition={t(0.5, 0.05)}
          />
          <ol className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-10 xl:gap-x-14">
            {principles.map((p, i) => (
              <motion.li key={p.title} {...up(listIn, 0.18 + i * 0.09)} className="group relative pt-3.5">
                {/* Thin line drawn on hover (decorative; the principle is not interactive) */}
                <span
                  aria-hidden
                  className="absolute left-0 top-0 h-px w-10 origin-left scale-x-0 bg-paper/70 transition-transform duration-[350ms] ease-premium group-hover:scale-x-100 motion-reduce:transition-none"
                />
                <span className="block text-[0.75rem] font-semibold tabular-nums tracking-[0.08em] text-night-soft">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 text-[clamp(1.0625rem,1rem+0.25vw,1.25rem)] font-medium leading-[1.25] tracking-[-0.01em]">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[0.875rem] leading-[1.55] text-night-soft transition-colors duration-[350ms] ease-premium group-hover:text-[#d6d6d1]">
                  {p.text}
                </p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
