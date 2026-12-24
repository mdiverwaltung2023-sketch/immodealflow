"use client";

import Image from "next/image";
import { motion, type Variants } from "motion/react";
import { images } from "@/content/images";
import { verkaufenHero as copy } from "@/content/verkaufen";
import { ease } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/Button";
import { RevealHeadline } from "@/components/ui/Reveal";

/**
 * Compact editorial panoramic hero for /verkaufen only. The shared <PageHero> and the
 * Investor Club / Mieten heroes are unchanged.
 *
 * A — label + headline (left ≈60 %) · description + "30 Sek." (right ≈40 %)
 * B — one panoramic photo across the content width (height capped, viewport-aware)
 * C — the existing two CTAs (same <ButtonLink>s and targets as before) + strategy note
 *
 * Plays once on page load; everything is stationary afterwards.
 */

const photo = images.verkaufenHero;

const fadeUp = (y: number, duration: number, delay: number): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});
const fadeIn = (duration: number, delay: number): Variants => ({
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration, ease, delay } },
});

// Entrance timeline (s)
const t = { label: 0.05, title: 0.1, lead: 0.3, time: 0.4, photo: 0.18, buttons: 0.5, strategies: 0.66 };

const photoV: Variants = {
  hidden: { clipPath: "inset(14% 0% 14% 0%)", scale: 1.04, opacity: 0.001 },
  visible: { clipPath: "inset(0% 0% 0% 0%)", scale: 1, opacity: 1, transition: { duration: 0.8, ease, delay: t.photo } },
};
/** Reduced motion: CSS shows the photograph immediately (no mask, scale or fade). Done in CSS,
    not with useReducedMotion, so server and client render the same markup (no hydration mismatch). */
const photoReduce = "motion-reduce:!opacity-100 motion-reduce:![clip-path:none] motion-reduce:![transform:none]";

export function VerkaufenHero() {

  return (
    <section
      className="pb-6 pt-[calc(var(--header-h)+1.25rem)]"
      aria-labelledby="page-title"
    >
      <motion.div className="container-site" initial="hidden" animate="visible">
        {/* A — editorial heading area */}
        <div className="grid gap-y-4 lg:grid-cols-[minmax(0,60fr)_minmax(0,40fr)] lg:items-end lg:gap-x-12 xl:gap-x-16">
          <div>
            <motion.p variants={fadeUp(7, 0.32, t.label)} className="eyebrow mb-3 flex items-center gap-3">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {copy.eyebrow}
            </motion.p>
            <RevealHeadline
              as="h1"
              id="page-title"
              lines={copy.title}
              trigger="mount"
              delay={t.title}
              stagger={0.09}
              lineDuration={0.6}
              className="text-[clamp(2.125rem,1.3rem+1.9vw,3rem)] font-medium leading-[1.06] tracking-[-0.035em]"
            />
          </div>

          <div className="lg:pb-1">
            <motion.p
              variants={fadeUp(7, 0.4, t.lead)}
              className="text-[clamp(1rem,0.96rem+0.15vw,1.125rem)] leading-[1.5] text-ink-soft text-pretty"
            >
              {copy.lead}
            </motion.p>
            <motion.p
              variants={fadeUp(6, 0.4, t.time)}
              className="mt-3 flex items-baseline gap-3 border-t border-line pt-3"
            >
              <span className="text-[clamp(1.75rem,1.5rem+0.6vw,2.125rem)] font-medium leading-none tracking-[-0.04em] tabular-nums">
                {copy.time.value}
              </span>
              <span className="text-[0.8125rem] font-medium text-ink-soft">{copy.time.label}</span>
            </motion.p>
          </div>
        </div>

        {/* B — panoramic photograph. Height is capped and follows the viewport height,
            so wide screens never get a tall photo; the frame itself never changes size. */}
        <div
          data-hero-photo
          className="group/photo relative mt-5 h-[clamp(11.5rem,44vw,15rem)] overflow-hidden bg-stone md:h-[clamp(11rem,26vw,14rem)] lg:mt-5 lg:h-[clamp(12rem,calc(100svh-29rem),14rem)]"
        >
          <motion.div className={`absolute inset-0 ${photoReduce}`} variants={photoV}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              priority
              sizes="(min-width: 1440px) 1296px, (min-width: 1200px) calc(100vw - 144px), (min-width: 768px) calc(100vw - 72px), calc(100vw - 40px)"
              className="object-cover object-[34%_62%] transition-transform duration-700 ease-premium md:object-[42%_58%] lg:object-[44%_56%] [@media(hover:hover)_and_(pointer:fine)]:group-hover/photo:scale-[1.03] motion-reduce:!scale-100"
            />
          </motion.div>
          <span className="absolute bottom-3 right-3 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
            Symbolbild
          </span>
        </div>

        {/* C — CTA row: existing buttons and destinations, strategy note on the right */}
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 min-[480px]:flex-row">
            <motion.div variants={fadeUp(6, 0.38, t.buttons)} className="flex">
              <ButtonLink href={copy.primary.href} className="w-full">
                {copy.primary.label}
              </ButtonLink>
            </motion.div>
            <motion.div variants={fadeUp(6, 0.38, t.buttons + 0.07)} className="flex">
              <ButtonLink href={copy.secondary.href} variant="secondary" arrow={false} className="w-full">
                {copy.secondary.label}
              </ButtonLink>
            </motion.div>
          </div>
          <motion.p variants={fadeIn(0.35, t.strategies)} className="text-[0.8125rem] font-medium text-ink-soft">
            {copy.strategies}
          </motion.p>
        </div>
      </motion.div>
    </section>
  );
}
