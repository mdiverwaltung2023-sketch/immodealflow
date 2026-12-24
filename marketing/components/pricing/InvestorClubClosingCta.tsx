"use client";

import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { appLinks } from "@/content/site";
import { images } from "@/content/images";
import { investorClubClosing as copy } from "@/content/pricing";
import { ease, viewportOnce } from "@/lib/motion";

/**
 * /pricing-only cinematic closing banner — same design as the approved homepage
 * banner (components/home/HomeClosingCta.tsx, unchanged), with its own photo and copy.
 * The shared <FinalCta> (still used by /verkaufen and /mieten) is unchanged.
 *
 * Height is content-driven (padding + content, no fixed/min height and no vh), so
 * nothing can clip; the photo fills the banner absolutely with object-cover.
 */

const photo = images.investorClubClosing;
/** Crop anchor for the panoramic cover crop (adjust here if the photo changes). */
const objectPosition = "50% 56%";

// Entrance timeline (s). Plays once when the banner enters the viewport.
const t = { label: 0.26, title: 0.32, text: 0.54, note: 0.64, buttons: 0.7 };

const fadeUp = (y: number, d: number, delay: number): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration: d, ease, delay } },
});
const line = (i: number): Variants => ({
  hidden: { y: "105%" },
  visible: { y: "0%", transition: { duration: 0.65, ease, delay: t.title + i * 0.08 } },
});

const photoVariants: Variants = {
  hidden: { clipPath: "inset(12% 0% 12% 0%)", opacity: 0.001, scale: 1.04 },
  visible: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, scale: 1, transition: { duration: 0.85, ease } },
};
/** Reduced motion: CSS shows the photograph immediately (no mask, scale or fade). Done in CSS,
    not with useReducedMotion, so server and client render the same markup (no hydration mismatch). */
const photoReduce = "motion-reduce:!opacity-100 motion-reduce:![clip-path:none] motion-reduce:![transform:none]";

const btnBase =
  "group inline-flex h-12 items-center justify-center gap-2.5 whitespace-nowrap rounded-xs px-5 text-[0.875rem] font-semibold tracking-[-0.005em] transition-[background-color,color,border-color] duration-[280ms] ease-premium";

function Arrow() {
  return (
    <ArrowUpRight
      aria-hidden
      strokeWidth={1.6}
      className="size-4 transition-transform duration-[280ms] ease-premium group-hover:translate-x-[3px] group-hover:-translate-y-[3px] motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
    />
  );
}

export function InvestorClubClosingCta() {
  return (
    // No top padding: the FAQ section above already supplies more than 96 / 72 / 56px.
    // Bottom padding = banner → footer edge: 56 / 72 / 96px (as on the homepage).
    <section className="pb-[var(--section-gap)] pt-[var(--section-y)]" aria-labelledby="cta-title">
      <div className="container-site">
        <motion.div
          data-banner
          className="on-dark group/banner relative isolate overflow-hidden bg-ink text-paper"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          {/* Photograph: masked reveal + 1.04 → 1 (entrance), 1 → 1.03 on pointer hover (photo only) */}
          <motion.div className={`absolute inset-0 -z-10 ${photoReduce}`} variants={photoVariants}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1440px) 1296px, (min-width: 1200px) calc(100vw - 144px), (min-width: 768px) calc(100vw - 72px), calc(100vw - 40px)"
              className="object-cover transition-transform duration-700 ease-premium [@media(hover:hover)_and_(pointer:fine)]:group-hover/banner:scale-[1.03] motion-reduce:!scale-100"
              style={{ objectPosition }}
            />
          </motion.div>

          {/* Stationary overlay: darker top (bright backlit sky) and centre behind the text,
              neutral black at moderate opacity so the warm timber stays visible. Tuned on the
              actual photo: every text line keeps ≥ 4.5:1 against white, even at the sun flare. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(ellipse 58% 78% at 50% 50%, rgba(12,12,12,0.48) 0%, rgba(12,12,12,0.22) 62%, rgba(12,12,12,0) 100%)," +
                "linear-gradient(180deg, rgba(12,12,12,0.56) 0%, rgba(12,12,12,0.36) 45%, rgba(12,12,12,0.5) 100%)",
            }}
          />

          {/* Mobile only: the taller crop shows more bright sky, so a light extra veil keeps
              every text line ≥ 4.5:1 on small screens. */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[rgba(12,12,12,0.12)] md:hidden" />

          {/* Content — centred */}
          <div className="relative flex flex-col items-center px-6 py-12 text-center md:px-10 md:py-14 min-[75rem]:py-16">
            <motion.p variants={fadeUp(7, 0.38, t.label)} className="eyebrow !text-white/85 !tracking-[0.16em]">
              {copy.label}
            </motion.p>

            <h2
              id="cta-title"
              aria-label={copy.title.join(" ")}
              className="mt-3.5 text-section font-medium text-balance"
            >
              {/* The space sits between the masks (not inside them), so it survives on one line */}
              {copy.title.map((part, i) => (
                <Fragment key={part}>
                  {i > 0 ? " " : null}
                  <span aria-hidden className="inline-block overflow-hidden pb-[0.1em] -mb-[0.1em] align-top">
                    <motion.span className="inline-block" variants={line(i)}>
                      {part}
                    </motion.span>
                  </span>
                </Fragment>
              ))}
            </h2>

            <motion.p variants={fadeUp(7, 0.42, t.text)} className="mt-3 text-[clamp(0.9375rem,0.9rem+0.2vw,1.0625rem)] leading-[1.5] text-white/[0.96]">
              {copy.text}
            </motion.p>
            <motion.p
              variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.38, ease, delay: t.note } } }}
              className="mt-1 text-[0.8125rem] leading-[1.5] text-white/[0.88]"
            >
              {copy.note}
            </motion.p>

            <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 min-[480px]:w-auto min-[480px]:flex-row min-[480px]:items-center">
              <motion.div variants={fadeUp(6, 0.38, t.buttons)} className="flex">
                <Link href={appLinks.signUp} className={`${btnBase} w-full bg-paper text-ink hover:bg-stone`}>
                  {copy.primary}
                  <Arrow />
                </Link>
              </motion.div>
              <motion.div variants={fadeUp(6, 0.38, t.buttons + 0.075)} className="flex">
                <Link
                  href="/kontakt"
                  className={`${btnBase} w-full border border-white/45 bg-transparent text-paper hover:border-paper hover:bg-paper hover:text-ink`}
                >
                  {copy.secondary}
                  <Arrow />
                </Link>
              </motion.div>
            </div>
          </div>

          <span className="absolute right-3 top-3 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm md:bottom-3 md:top-auto">
            Symbolbild
          </span>
        </motion.div>
      </div>
    </section>
  );
}
