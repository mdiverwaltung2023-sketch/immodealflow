"use client";

/**
 * Homepage "06 — Bereiche" — five cinematic photographic cards (no carousel).
 * Desktop: five equal cards in one row. Tablet: 3 columns. Mobile: 2 columns.
 * Each card is ONE link (no nested controls). Hover / keyboard focus zooms the
 * photo and reveals the description over it; on touch devices (no hover) the
 * description is shown below the title instead, so nothing depends on hover.
 * Cards never change size: only the photo and its overlay animate.
 */
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Fragment, useRef } from "react";
import { areas } from "@/content/home";
import { images } from "@/content/images";
import { ease } from "@/lib/motion";

const LINES = ["Ein Marktplatz für", "jede Assetklasse."];
const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

/** Display-only break points for long German compounds (content data unchanged). */
const SOFT: Record<string, string> = {
  Mehrfamilienhäuser: "Mehrfamilien\u00ADhäuser",
  Eigentumswohnungen: "Eigentums\u00ADwohnungen",
  Zwangsversteigerungen: "Zwangs\u00ADversteigerungen",
  Mietwohnungen: "Miet\u00ADwohnungen",
};

/* Hover choreography (CSS, premium easing) */
const EASE = "ease-premium";
const zoom = `transition-transform duration-[650ms] ${EASE} group-hover:scale-[1.05] group-focus-visible:scale-[1.05]`;
const shade = `transition-opacity duration-[350ms] ${EASE} opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100`;
const reveal = `transition-[opacity,translate] duration-[420ms] ${EASE} opacity-0 translate-y-3.5 group-hover:opacity-100 group-hover:translate-y-0 group-hover:delay-[60ms] group-focus-visible:opacity-100 group-focus-visible:translate-y-0`;

export function AreasGallery() {
  const headRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const headIn = useInView(headRef, VIEWPORT);
  const gridIn = useInView(gridRef, VIEWPORT);
  const reduce = useReducedMotion();

  const t = (duration: number, delay = 0) => ({ duration: reduce ? 0 : duration, delay: reduce ? 0 : delay, ease });
  const up = (on: boolean, delay: number, y: number, duration: number) => ({
    initial: { opacity: 0, y },
    animate: on ? { opacity: 1, y: 0 } : undefined,
    transition: t(duration, delay),
  });

  return (
    <section className="section" aria-labelledby="bereiche-title">
      <div className="container-site">
        {/* Intro — headline left, copy right */}
        <header ref={headRef} className="grid grid-cols-12 gap-x-6 gap-y-4 lg:items-end">
          <div className="col-span-12 lg:col-span-7">
            <motion.p {...up(headIn, 0, 8, 0.4)} className="eyebrow mb-[var(--label-gap)] flex items-center gap-3">
              <span className="tabular-nums">06</span>
              <span aria-hidden className="h-px w-8 bg-current opacity-50" />
              <span>Bereiche</span>
            </motion.p>
            <h2
              id="bereiche-title"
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
                    animate={headIn ? { y: "0%" } : undefined}
                    transition={t(0.76, 0.08 + i * 0.1)}
                  >
                    {line}
                  </motion.span>
                </span>
                </Fragment>
              ))}
            </h2>
          </div>
          <motion.p
            {...up(headIn, 0.2, 10, 0.55)}
            className="col-span-12 max-w-md text-body text-ink-soft lg:col-span-4 lg:col-start-9 lg:pb-1"
          >
            Mehrfamilienhäuser, Eigentumswohnungen und Gewerbe — dazu Zwangsversteigerungen und eine faire Mietbörse.
          </motion.p>
        </header>

        {/* Five photographic cards */}
        <ul ref={gridRef} className="mt-[var(--heading-gap)] grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-3 md:gap-x-3.5 lg:grid-cols-5 lg:gap-x-3.5">
          {areas.map((a, i) => {
            const img = images[a.image];
            const num = String(i + 1).padStart(2, "0");
            return (
              <motion.li key={a.key} {...up(gridIn, 0.12 + i * 0.08, 15, 0.6)} className="min-w-0">
                <Link href={a.href} className="group block outline-offset-4">
                  {/* Photograph frame — fixed size; only its contents animate */}
                  <div className="relative aspect-[3/4] overflow-hidden bg-stone lg:aspect-auto lg:h-[clamp(15rem,calc(100svh-29rem),18.75rem)]">
                    <div className={`absolute inset-0 motion-reduce:transition-none motion-reduce:!scale-100 ${zoom}`}>
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        sizes="(min-width: 1440px) 270px, (min-width: 1024px) 19vw, (min-width: 768px) 32vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                    {/* Dark gradient for legible overlay text */}
                    <div
                      aria-hidden
                      className={`absolute inset-0 bg-[linear-gradient(to_top,rgba(12,12,12,0.82)_0%,rgba(12,12,12,0.45)_42%,rgba(12,12,12,0)_72%)] motion-reduce:transition-none ${shade}`}
                    />
                    {/* Description + visual cue (part of the single card link) */}
                    <div
                      className={`absolute inset-x-0 bottom-0 hidden p-4 text-paper motion-reduce:transition-none [@media(hover:hover)]:block lg:p-5 ${reveal}`}
                    >
                      <p className="text-[0.8125rem] leading-[1.5] lg:text-[0.84375rem]">{a.text}</p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-[0.75rem] font-semibold tracking-[0.02em]">
                        Mehr erfahren
                        <ArrowUpRight aria-hidden strokeWidth={1.8} className="size-3.5" />
                      </span>
                    </div>
                    <span className="absolute left-2.5 top-2.5 rounded-xs bg-paper/85 px-1.5 py-0.5 text-[0.5625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
                      Symbolbild
                    </span>
                  </div>

                  {/* Label row */}
                  <div className="mt-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-[0.6875rem] font-semibold tabular-nums tracking-[0.1em] text-ink-soft">
                        {num}
                      </span>
                      <h3 className="mt-1 text-[clamp(0.9375rem,0.85rem+0.3vw,1.0625rem)] font-medium leading-[1.25] tracking-[-0.01em] [overflow-wrap:break-word]">
                        {/* Soft hyphens: long compounds break at word joints, never mid-word */}
                        {SOFT[a.title] ?? a.title}
                      </h3>
                      {/* Touch devices: description visible without hover */}
                      <p className="mt-1.5 hidden text-[0.8125rem] leading-[1.5] text-ink-soft [@media(hover:none)]:block">
                        {a.text}
                      </p>
                    </div>
                    <ArrowUpRight
                      aria-hidden
                      strokeWidth={1.6}
                      className="mt-3.5 size-4 shrink-0 transition-transform duration-[280ms] ease-premium group-hover:-translate-y-[3px] group-hover:translate-x-[3px] group-focus-visible:-translate-y-[3px] group-focus-visible:translate-x-[3px] motion-reduce:transition-none"
                    />
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
