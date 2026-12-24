"use client";

/**
 * Homepage "04 — Leistungen" — compact horizontal-tab showcase.
 * Intro (headline left, copy right) → five horizontal tabs → photograph (≈57 %)
 * + feature text (≈43 %). Click/tap activates a tab; no autoplay, no hover switching.
 *
 * Layout stability: on desktop the showcase row has one fixed, viewport-aware
 * height for all five states; the text blocks of all services share a single
 * grid cell (inactive ones invisible), so switching never changes the page height.
 * Hydration: identical initial markup on server and client; reduced motion only
 * zeroes durations after hydration.
 */
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { services } from "@/content/home";
import { images } from "@/content/images";
import { RevealHeadline } from "@/components/ui/Reveal";
import { ease } from "@/lib/motion";

const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;
const total = String(services.length).padStart(2, "0");
const pad = (n: number) => String(n).padStart(2, "0");

export function ServiceShowcase() {
  const [active, setActive] = useState(0);
  // Photo stack by recency (last = active). Layers beneath the active photo stay
  // opaque until its fade-in has finished, so even rapid switching never shows a gap.
  const [order, setOrder] = useState<number[]>(() => [...services.keys()].filter((k) => k !== 0).concat(0));
  const [settled, setSettled] = useState(true);
  const id = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inView = useInView(sectionRef, VIEWPORT);
  const reduce = useReducedMotion();

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const t = (duration: number, delay = 0) => ({ duration: reduce ? 0 : duration, delay: reduce ? 0 : delay, ease });
  const enter = (delay: number, y = 14) => ({
    initial: { opacity: 0, y },
    animate: inView ? { opacity: 1, y: 0 } : undefined,
    transition: t(0.6, delay),
  });

  const select = (i: number, focus = false) => {
    if (i === active) return;
    setOrder((o) => [...o.filter((k) => k !== i), i]);
    setSettled(false);
    setActive(i);
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => setSettled(true), reduce ? 0 : 520);
    const tab = tabRefs.current[i];
    if (focus) tab?.focus({ preventScroll: true });
    // Mobile: bring the tab into the swipeable strip horizontally only (never scrolls the page).
    const list = listRef.current;
    if (list && tab && list.scrollWidth > list.clientWidth) {
      const offset = tab.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
      const left = offset - (list.clientWidth - tab.offsetWidth) / 2;
      list.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    const n = services.length;
    const map: Record<string, number> = {
      ArrowRight: (active + 1) % n,
      ArrowLeft: (active - 1 + n) % n,
      Home: 0,
      End: n - 1,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    select(map[e.key], true);
  };

  return (
    <section
      ref={sectionRef}
      className="section bg-stone"
      aria-labelledby="leistungen-title"
    >
      <div className="container-site">
        {/* Intro — headline left, copy right */}
        <header className="grid grid-cols-12 gap-x-6 gap-y-4 lg:items-end">
          <div className="col-span-12 lg:col-span-7">
            <motion.p {...enter(0, 8)} className="eyebrow mb-[var(--label-gap)] flex items-center gap-3">
              <span className="tabular-nums">04</span>
              <span aria-hidden className="h-px w-8 bg-current opacity-50" />
              <span>Leistungen</span>
            </motion.p>
            <RevealHeadline
              id="leistungen-title"
              lines={["Was wir für Sie", "möglich machen."]}
              flow
              className="text-section font-medium text-balance"
              delay={0.08}
              stagger={0.1}
            />
          </div>
          <motion.p
            {...enter(0.2, 10)}
            className="col-span-12 max-w-sm text-body text-ink-soft lg:col-span-4 lg:col-start-9 lg:pb-1"
          >
            Intelligente Werkzeuge für Ihre Immobilienentscheidungen.
          </motion.p>
        </header>

        {/* Horizontal tabs */}
        <motion.div {...enter(0.28, 10)} className="relative mt-[var(--heading-gap)]">
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line" />
          <div
            ref={listRef}
            role="tablist"
            aria-label="Leistungen"
            onKeyDown={onKey}
            className="-mx-[var(--gutter)] flex gap-7 overflow-x-auto overscroll-x-contain px-[var(--gutter)] [scrollbar-width:none] lg:mx-0 lg:justify-between lg:gap-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {services.map((srv, i) => {
              const on = i === active;
              return (
                <button
                  key={srv.key}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${i}`}
                  aria-label={srv.tab}
                  aria-selected={on}
                  aria-controls={`${id}-panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => select(i)}
                  className={`relative flex shrink-0 items-baseline gap-2.5 whitespace-nowrap py-3 text-[0.875rem] transition-colors duration-300 ease-premium lg:text-[0.9375rem] ${
                    on ? "font-semibold text-ink" : "font-medium text-ink-soft hover:text-ink"
                  }`}
                >
                  <span className="text-[0.6875rem] font-semibold tabular-nums tracking-[0.08em] opacity-70">
                    {pad(i + 1)}
                  </span>
                  <span>{srv.tab}</span>
                  {on && (
                    <motion.span
                      layoutId={`${id}-indicator`}
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 z-10 h-[2px] bg-brand"
                      transition={t(0.38)}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Showcase — photograph left, information right */}
        <motion.div
          {...enter(0.36, 16)}
          className="mt-6 grid gap-y-7 md:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] md:gap-x-9 lg:h-[clamp(16rem,min(21vw,calc(100svh-22rem)),19rem)] lg:grid-cols-[minmax(0,57fr)_minmax(0,43fr)] lg:gap-x-12 xl:gap-x-16"
        >
          {/* Photograph — stationary frame, layered crossfade */}
          <div className="group relative aspect-[16/9] overflow-hidden bg-[#ece1d5] md:aspect-[4/3] lg:aspect-auto lg:h-full">
            {services.map((srv, i) => {
              const img = images[srv.image];
              const on = i === active;
              return (
                <motion.div
                  key={srv.key}
                  aria-hidden={!on}
                  className="absolute inset-0"
                  style={{ zIndex: order.indexOf(i) }}
                  initial={false}
                  animate={{ opacity: on || !settled ? 1 : 0 }}
                  transition={on ? t(0.48) : { duration: 0 }}
                >
                  <div className="absolute inset-0 transition-transform duration-[600ms] ease-premium group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                    <Image
                      src={img.src}
                      alt={on ? img.alt : ""}
                      fill
                      sizes="(min-width: 1440px) 760px, (min-width: 1024px) 55vw, 100vw"
                      className="object-cover"
                      style={{ objectPosition: srv.focus ?? "50% 50%" }}
                    />
                  </div>
                </motion.div>
              );
            })}
            <span className="absolute bottom-3 left-3 z-10 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
              Symbolbild
            </span>
          </div>

          {/* Information — all states share one grid cell, so the height never changes */}
          <div
            id={`${id}-panel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${active}`}
            tabIndex={0}
            className="grid content-center focus-visible:outline-offset-4"
          >
            {services.map((srv, i) => {
              const on = i === active;
              return (
                <div
                  key={srv.key}
                  aria-hidden={!on}
                  className={`col-start-1 row-start-1 max-w-[28rem] ${on ? "visible" : "invisible"}`}
                >
                  <motion.p
                    className="text-label font-semibold uppercase tabular-nums text-ink-soft"
                    initial={false}
                    animate={{ opacity: on ? 1 : 0 }}
                    transition={on ? t(0.3, 0.05) : t(0.12)}
                  >
                    {pad(i + 1)} / {total}
                  </motion.p>
                  {/* Masked fade-up headline */}
                  <span className="-mb-[0.1em] mt-4 block overflow-hidden pb-[0.1em] lg:mt-5">
                    <motion.h3
                      className="text-h3 font-medium text-ink"
                      initial={false}
                      animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                      transition={on ? t(0.42, 0.06) : t(0.12)}
                    >
                      {srv.headline}
                    </motion.h3>
                  </span>
                  <motion.p
                    className="mt-3 text-body text-ink-soft lg:mt-4"
                    initial={false}
                    animate={on ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                    transition={on ? t(0.45, 0.14) : t(0.12)}
                  >
                    {srv.summary}
                  </motion.p>
                  <motion.div
                    className="mt-5 lg:mt-7"
                    initial={false}
                    animate={{ opacity: on ? 1 : 0 }}
                    transition={on ? t(0.4, 0.22) : t(0.12)}
                  >
                    <Link
                      href={srv.cta.href}
                      tabIndex={on ? 0 : -1}
                      className="group/cta inline-flex items-center gap-2 py-1 text-[0.875rem] font-semibold text-ink"
                    >
                      <span className="link-underline pb-0.5">{srv.cta.label}</span>
                      <ArrowUpRight
                        aria-hidden
                        strokeWidth={1.6}
                        className="size-4 transition-transform duration-[250ms] ease-premium group-hover/cta:-translate-y-[3px] group-hover/cta:translate-x-[3px] motion-reduce:transition-none"
                      />
                    </Link>
                  </motion.div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
