"use client";

/**
 * Homepage "01 — Die Plattform" › introduction only (editorial split screen).
 * Text (≈45 %) left, one architectural photograph (≈55 %) right.
 * Scoped to this section — shared components and the statistics bento grid
 * (IntroParts.tsx › PlatformBento) stay untouched.
 *
 * Hydration: server and client render identical initial markup; reduced motion
 * only zeroes durations after hydration (MotionConfig reducedMotion="user"
 * additionally suppresses transforms site-wide).
 */
import Image from "next/image";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Fragment, useRef } from "react";
import { images } from "@/content/images";
import { ease } from "@/lib/motion";

const LINES = ["Immobilien.", "Menschen.", "Möglichkeiten."];
const VIEWPORT = { once: true, margin: "0px 0px -12% 0px" } as const;

/* Timeline (seconds, relative to the text column entering the viewport). */
const T = {
  label: 0,
  headline: 0.1,
  lineStagger: 0.12,
  lineDuration: 0.76,
  divider: 0.5,
  copy: 0.66,
  copyStagger: 0.08,
  image: 0.12,
} as const;

export function IntroLead() {
  const textRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLElement>(null);
  const textIn = useInView(textRef, VIEWPORT);
  const imageIn = useInView(imageRef, VIEWPORT);
  const reduce = useReducedMotion();

  const tr = (duration: number, delay: number) => ({
    duration: reduce ? 0 : duration,
    delay: reduce ? 0 : delay,
    ease,
  });
  const fadeUp = (i: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: textIn ? { opacity: 1, y: 0 } : undefined,
    transition: tr(0.55, T.copy + i * T.copyStagger),
  });

  const img = images.platformInterior;

  return (
    <div className="grid grid-cols-1 gap-y-10 md:grid-cols-[minmax(0,50fr)_minmax(0,50fr)] md:items-center md:gap-x-10 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:gap-x-16 xl:gap-x-24">
      {/* Left — typography */}
      <div ref={textRef} className="max-w-[34rem]">
        <motion.p
          className="eyebrow mb-[var(--label-gap)] flex items-center gap-3"
          initial={{ opacity: 0, y: 8 }}
          animate={textIn ? { opacity: 1, y: 0 } : undefined}
          transition={tr(0.4, T.label)}
        >
          <span className="tabular-nums">01</span>
          <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          <span>Die Plattform</span>
        </motion.p>

        {/* Masked line-by-line reveal; stationary once complete. */}
        <h2
          id="intro-title"
          aria-label={LINES.join(" ")}
          className="text-section font-medium text-balance"
        >
          {LINES.map((line, i) => (
            <Fragment key={line}>
                {i > 0 ? " " : null}
                <span aria-hidden className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em] align-top">
              <motion.span
                className="block whitespace-nowrap"
                initial={{ y: "105%" }}
                animate={textIn ? { y: "0%" } : undefined}
                transition={tr(T.lineDuration, T.headline + i * T.lineStagger)}
              >
                {line}
              </motion.span>
            </span>
            </Fragment>
          ))}
        </h2>

        <motion.span
          aria-hidden
          className="mt-7 block h-px w-14 origin-left bg-brand lg:mt-9"
          initial={{ scaleX: 0 }}
          animate={textIn ? { scaleX: 1 } : undefined}
          transition={tr(0.5, T.divider)}
        />

        <motion.p
          {...fadeUp(0)}
          className="mt-7 text-[clamp(1.125rem,1.05rem+0.3vw,1.25rem)] font-medium leading-[1.35] tracking-[-0.015em] lg:mt-9"
        >
          Eine Plattform. Neue Perspektiven.
        </motion.p>
        <motion.p
          {...fadeUp(1)}
          className="mt-4 max-w-[30rem] text-[clamp(1rem,0.96rem+0.15vw,1.125rem)] leading-[1.65] text-ink-soft"
        >
          Infinity Oikos verbindet Investoren, Verkäufer, Vermieter und Mieter — mit transparenten Daten statt
          Bauchgefühl.
        </motion.p>
        <motion.p
          {...fadeUp(2)}
          className="mt-6 text-[0.8125rem] font-medium tracking-[0.02em] text-ink lg:mt-8 lg:text-sm"
        >
          KI-gestützt. Transparent. Vernetzt.
        </motion.p>
      </div>

      {/* Right — one architectural photograph */}
      <figure ref={imageRef} className="min-w-0">
        <motion.div
          className="group relative aspect-[5/6] overflow-hidden bg-stone md:aspect-[4/5] lg:aspect-auto lg:h-[clamp(30rem,38vw,35rem)]"
          initial={{ clipPath: "inset(100% 0% 0% 0%)", opacity: 0 }}
          animate={imageIn ? { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 } : undefined}
          transition={{
            clipPath: tr(0.9, T.image),
            opacity: tr(reduce ? 0.4 : 0.7, T.image),
          }}
        >
          {/* Entrance settle 1.04 → 1.00 */}
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.04 }}
            animate={imageIn ? { scale: 1 } : undefined}
            transition={tr(0.9, T.image)}
          >
            {/* Hover 1.00 → 1.03, contained by the frame's overflow-hidden */}
            <div className="ease-premium absolute inset-0 transition-transform duration-[600ms] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 1440px) 720px, (min-width: 1024px) 52vw, (min-width: 768px) 46vw, 100vw"
                className="object-cover object-[50%_68%]"
              />
            </div>
          </motion.div>
        </motion.div>
        <motion.figcaption
          className="mt-3 flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-soft"
          initial={{ opacity: 0 }}
          animate={imageIn ? { opacity: 1 } : undefined}
          transition={tr(0.5, T.image + 0.6)}
        >
          <span aria-hidden className="h-px w-5 bg-current opacity-50" />
          Symbolbild · Wohnen mit Perspektive
        </motion.figcaption>
      </figure>
    </div>
  );
}
