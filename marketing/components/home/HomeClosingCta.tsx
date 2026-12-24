"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { appLinks } from "@/content/site";
import { images } from "@/content/images";
import { closingCta } from "@/content/home";
import { ease, viewportOnce } from "@/lib/motion";

/**
 * Homepage-only cinematic closing banner. The shared <FinalCta> (used on
 * /pricing, /verkaufen, /mieten) is unchanged.
 *
 * Height is content-driven (padding + content, no fixed/min height and no vh),
 * so nothing can clip; the photo fills the banner absolutely with object-cover.
 */

const photo = images.closingBanner;
/** Crop anchor for the panoramic cover crop (adjust here if the photo changes). */
const objectPosition = "50% 70%";

// Entrance timeline (s). Plays once when the banner enters the viewport.
const t = { label: 0.28, title: 0.34, text: 0.56, buttons: 0.66, note: 0.86 };

const fadeUp = (y: number, d: number, delay: number): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration: d, ease, delay } },
});
const line = (i: number): Variants => ({
  hidden: { y: "105%" },
  visible: { y: "0%", transition: { duration: 0.7, ease, delay: t.title + i * 0.1 } },
});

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

export function HomeClosingCta() {
  return (
    // Gap 09 → this section is set by the FAQ's bottom padding alone (no top padding here).
    // Bottom padding = banner → footer edge: 56 / 72 / 96px.
    <section className="pb-14 md:pb-[4.5rem] min-[75rem]:pb-24" aria-labelledby="cta-title">
      <div className="container-site">
        <motion.div
          className="on-dark group/banner relative isolate overflow-hidden bg-ink text-paper"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          {/* Photograph: masked reveal + 1.04 → 1 (entrance), 1 → 1.03 on pointer hover (photo only) */}
          <motion.div
            className="absolute inset-0 -z-10"
            variants={{
              hidden: { clipPath: "inset(12% 0% 12% 0%)", opacity: 0.001, scale: 1.04 },
              visible: { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, scale: 1, transition: { duration: 0.85, ease } },
            }}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 1440px) 1296px, (min-width: 1200px) calc(100vw - 144px), (min-width: 768px) calc(100vw - 72px), calc(100vw - 40px)"
              className="object-cover transition-transform duration-700 ease-premium [@media(hover:hover)_and_(pointer:fine)]:group-hover/banner:scale-[1.03] motion-reduce:!scale-100"
              style={{ objectPosition }}
            />
          </motion.div>

          {/* Stationary cinematic overlay: soft vertical grade + darker centre behind the text.
              Neutral black at moderate opacity keeps the photo's warmth. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(ellipse 60% 80% at 50% 52%, rgba(12,12,12,0.5) 0%, rgba(12,12,12,0.26) 62%, rgba(12,12,12,0) 100%)," +
                "linear-gradient(180deg, rgba(12,12,12,0.36) 0%, rgba(12,12,12,0.32) 45%, rgba(12,12,12,0.55) 100%)",
            }}
          />

          {/* Content — centred */}
          <div className="relative flex flex-col items-center px-6 py-14 text-center md:px-10 md:py-16 min-[75rem]:py-[4.25rem]">
            <motion.p variants={fadeUp(8, 0.4, t.label)} className="eyebrow !text-white/75 !tracking-[0.16em]">
              {closingCta.label}
            </motion.p>

            <h2
              id="cta-title"
              aria-label={closingCta.title.join(" ")}
              className="mt-4 text-section font-medium text-balance"
            >
              {closingCta.title.map((part, i) => (
                <span key={part} aria-hidden className="inline-block overflow-hidden pb-[0.1em] -mb-[0.1em] align-top">
                  <motion.span className="inline-block" variants={line(i)}>
                    {part}
                  </motion.span>
                  {i < closingCta.title.length - 1 ? " " : null}
                </span>
              ))}
            </h2>

            <motion.p variants={fadeUp(10, 0.48, t.text)} className="mt-3.5 text-[clamp(1rem,0.95rem+0.25vw,1.125rem)] leading-[1.5] text-white/85">
              {closingCta.text}
            </motion.p>

            <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 min-[480px]:w-auto min-[480px]:flex-row min-[480px]:items-center">
              <motion.div variants={fadeUp(8, 0.42, t.buttons)} className="flex">
                <Link href={appLinks.signUp} className={`${btnBase} w-full bg-paper text-ink hover:bg-stone`}>
                  {closingCta.primary}
                  <Arrow />
                </Link>
              </motion.div>
              <motion.div variants={fadeUp(8, 0.42, t.buttons + 0.07)} className="flex">
                <Link
                  href="/kontakt"
                  className={`${btnBase} w-full border border-white/45 bg-transparent text-paper hover:border-paper hover:bg-paper hover:text-ink`}
                >
                  {closingCta.secondary}
                  <Arrow />
                </Link>
              </motion.div>
            </div>

            <motion.p
              variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.5, ease, delay: t.note } } }}
              className="mt-4 text-[0.8125rem] text-white/80"
            >
              {closingCta.note}
            </motion.p>
          </div>

          <span className="absolute right-3 top-3 rounded-xs bg-paper/85 md:bottom-3 md:top-auto px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
            Symbolbild
          </span>
        </motion.div>
      </div>
    </section>
  );
}
