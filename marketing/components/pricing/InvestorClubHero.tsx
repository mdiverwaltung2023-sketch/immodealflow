"use client";

import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { appLinks, pricing } from "@/content/site";
import { images } from "@/content/images";
import { investorClubHero as copy } from "@/content/pricing";
import { ease } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/Button";
import { RevealHeadline } from "@/components/ui/Reveal";

/**
 * Compact, light Investor Club hero for /pricing only. The shared <PageHero>
 * (still used by /verkaufen) and the /mieten hero are unchanged.
 * Plays once on page load; content stays stationary afterwards.
 */

const photo = images.investorClubHero;
const objectPosition = "50% 58%";

const fadeUp = (y: number, duration: number, delay: number): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});

export function InvestorClubHero() {
  const reduce = useReducedMotion();

  return (
    <section
      className="pb-7 pt-[calc(var(--header-h)+1.5rem)] md:pb-8"
      aria-labelledby="page-title"
    >
      <motion.div className="container-site" initial="hidden" animate="visible">
        {/* A — main hero: text left (~47%), photograph right (~53%) */}
        <div className="grid gap-8 md:grid-cols-[minmax(0,47fr)_minmax(0,53fr)] md:gap-10 lg:gap-14">
          <div className="flex flex-col justify-center">
            <motion.p variants={fadeUp(8, 0.38, 0.05)} className="eyebrow mb-4 flex items-center gap-3">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {copy.eyebrow}
            </motion.p>

            <RevealHeadline
              as="h1"
              id="page-title"
              lines={copy.title}
              trigger="mount"
              delay={0.1}
              stagger={0.11}
              lineDuration={0.65}
              className="text-[clamp(2.125rem,1.15rem+2.65vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.045em]"
            />

            <motion.p variants={fadeUp(10, 0.42, 0.34)} className="mt-4 max-w-md text-[clamp(1rem,0.96rem+0.18vw,1.125rem)] leading-[1.55] text-ink-soft">
              {copy.text}
            </motion.p>

            {/* Price — from the existing pricing configuration (content/site.ts) */}
            <motion.div variants={fadeUp(8, 0.4, 0.44)} className="mt-5">
              <p className="flex items-baseline gap-2">
                <span className="text-[clamp(2.125rem,1.9rem+0.7vw,2.5rem)] font-medium leading-none tracking-[-0.04em]">
                  {pricing.monthly.price}
                </span>
                <span className="text-[0.875rem] text-ink-soft">{pricing.monthly.period}</span>
              </p>
              <p className="mt-1.5 text-[0.8125rem] text-ink-soft">{copy.cancellation}</p>
            </motion.div>

            <div className="mt-6 flex flex-wrap gap-3">
              <motion.div variants={fadeUp(8, 0.4, 0.52)}>
                <ButtonLink href={appLinks.signUp}>{copy.primary}</ButtonLink>
              </motion.div>
              <motion.div variants={fadeUp(8, 0.4, 0.59)}>
                <ButtonLink href="#vergleich" variant="secondary" arrow={false}>
                  {copy.secondary}
                </ButtonLink>
              </motion.div>
            </div>
          </div>

          {/* Photograph — masked reveal + 1.04 → 1; hover 1 → 1.03 on pointer devices (photo only) */}
          <motion.div
            className="group relative aspect-[4/3] overflow-hidden bg-stone md:aspect-auto md:min-h-[18rem] motion-reduce:![clip-path:none]"
            variants={{
              // Same initial state on server and client. Reduced motion: CSS removes the mask, so the
              // photo is visible immediately (also before hydration).
              hidden: { clipPath: "inset(0% 0% 100% 0%)" },
              visible: {
                clipPath: "inset(0% 0% 0% 0%)",
                transition: reduce ? { duration: 0 } : { duration: 0.8, ease, delay: 0.15 },
              },
            }}
          >
            <motion.div
              // Reduced motion: CSS cancels the entrance scale. The variant itself is identical on
              // server and client (no useReducedMotion in render values → no hydration mismatch).
              className="absolute inset-0 motion-reduce:![transform:none]"
              variants={{
                hidden: { scale: 1.04 },
                visible: { scale: 1, transition: { duration: 0.85, ease, delay: 0.15 } },
              }}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                priority
                sizes="(min-width: 1440px) 660px, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-[600ms] ease-premium [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03] motion-reduce:!scale-100"
                style={{ objectPosition }}
              />
            </motion.div>
            <span className="absolute bottom-3 right-3 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
              Symbolbild
            </span>
          </motion.div>
        </div>

        {/* B — benefits row */}
        <div className="mt-7">
          <motion.div
            aria-hidden
            className="h-px origin-left bg-line"
            variants={{ hidden: { scaleX: 0 }, visible: { scaleX: 1, transition: { duration: 0.5, ease, delay: 0.55 } } }}
          />
          <ul className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {copy.benefits.map((b, i) => (
              <motion.li
                key={b.value}
                variants={fadeUp(8, 0.42, 0.65 + i * 0.09)}
                className="flex items-baseline justify-between gap-4 py-3 sm:block sm:px-6 sm:py-0 sm:pt-4 sm:first:pl-0 lg:px-8"
              >
                <span className="block text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] font-medium leading-[1.2] tracking-[-0.02em]">{b.value}</span>
                <span className="block text-[0.8125rem] text-ink-soft sm:mt-1">{b.label}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </section>
  );
}
