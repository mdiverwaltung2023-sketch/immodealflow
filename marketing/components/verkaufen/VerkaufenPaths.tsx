"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowUpRight, Check, Handshake, House } from "lucide-react";
import { RevealHeadline } from "@/components/ui/Reveal";
import { images, type ImageKey } from "@/content/images";
import { ease, viewportOnce } from "@/lib/motion";

/**
 * /verkaufen "01 — Pfade": two equal architectural cards + one shared, collapsible
 * benefits overview. All copy (labels, sentences, benefit lists, CTAs) comes from the
 * `paths` data in app/verkaufen/page.tsx; only the short card headlines and icons are
 * presentation.
 */
export type SellingPath = {
  label: string;
  /** Short card headline (presentation) */
  heading: string;
  /** Original supporting sentence */
  title: string;
  points: string[];
  cta: { label: string; href: string };
  image: ImageKey;
  /** CSS object-position for the panoramic crop */
  imagePosition: string;
  icon: "house" | "handshake";
};

const icons = { house: House, handshake: Handshake };

/* ── Entrance (plays once; ≈1.05s in total) ──
   Render values never depend on the reduced-motion setting: the hidden state is
   overridden in CSS (motion-reduce:…), so server HTML and first client render match
   and content is visible immediately with reduced motion. */
const rm = "motion-reduce:!opacity-100 motion-reduce:![transform:none]";
const fadeUp = (delay: number, y = 10, duration = 0.45): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});
const photoReveal = (delay: number): Variants => ({
  hidden: { clipPath: "inset(0% 100% 0% 0%)" },
  visible: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.55, ease, delay } },
});

export function VerkaufenPaths({ paths }: { paths: SellingPath[] }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const uid = useId();
  const panelId = `${uid}-benefits`;

  return (
    <motion.div initial="hidden" whileInView="visible" viewport={viewportOnce}>
      <header>
        <motion.p variants={fadeUp(0, 8, 0.4)} className={`eyebrow mb-[var(--label-gap)] flex items-center gap-3 ${rm}`}>
          <span className="tabular-nums">01</span>
          <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          <span>Pfade</span>
        </motion.p>
        <RevealHeadline
          id="pfade-title"
          lines={["Zwei Pfade. Eine ehrliche Empfehlung."]}
          delay={0.08}
          lineDuration={0.5}
          className="text-section font-medium text-balance"
        />
      </header>

      {/* Two equal cards. From md the cards share their rows (subgrid), so icons,
          headlines, sentences, photo frames and CTAs line up even if a sentence wraps. */}
      <div className="mt-[var(--heading-gap)] grid gap-4 md:grid-cols-2 md:grid-rows-[repeat(5,auto)] md:gap-x-5 md:gap-y-0 lg:gap-x-6">
        {paths.map((p, i) => {
          const Icon = icons[p.icon];
          const img = images[p.image];
          return (
            <motion.article
              key={p.label}
              variants={fadeUp(0.24 + i * 0.11)}
              aria-labelledby={`${uid}-h${i}`}
              className={`group/card flex flex-col bg-stone p-5 transition-[background-color] duration-500 ease-premium hover:bg-[color-mix(in_oklab,var(--color-stone),var(--color-line)_45%)] md:row-span-5 md:grid md:grid-rows-subgrid md:p-6 ${rm}`}
            >
              <div className="flex items-center justify-between gap-4">
                <Icon aria-hidden strokeWidth={1.4} className="size-[1.375rem] shrink-0 text-ink" />
                <p className="eyebrow">{p.label}</p>
              </div>
              <div className="mt-3">
                <h3 id={`${uid}-h${i}`} className="text-[clamp(1.375rem,1.25rem+0.45vw,1.625rem)] font-medium leading-[1.15] tracking-[-0.025em]">
                  {p.heading}
                </h3>
                <p className="mt-1 text-[0.9375rem] leading-[1.5] text-ink-soft text-pretty">{p.title}</p>
              </div>
              <motion.div
                variants={photoReveal(0.36 + i * 0.11)}
                className="relative mt-4 aspect-[2/1] overflow-hidden bg-line motion-reduce:![clip-path:none] md:aspect-auto md:h-[clamp(7.5rem,8.4vw,8.75rem)]"
              >
                <div className="absolute inset-0 transition-[scale] duration-[650ms] ease-premium motion-reduce:!scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/card:scale-[1.03]">
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1440px) 640px, (min-width: 768px) 45vw, 100vw"
                    className="object-cover"
                    style={{ objectPosition: p.imagePosition }}
                  />
                </div>
                <span className="absolute bottom-2.5 right-2.5 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
                  Symbolbild
                </span>
              </motion.div>
              <div className="mt-auto pt-4 md:mt-0">
                <Link
                  href={p.cta.href}
                  className="group/cta inline-flex items-center gap-2 text-[0.875rem] font-semibold tracking-[-0.005em] text-ink"
                >
                  <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-[400ms] ease-premium group-hover/card:bg-[length:100%_1px] group-focus-visible/cta:bg-[length:100%_1px]">
                    {p.cta.label}
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    strokeWidth={1.6}
                    className="size-4 transition-[translate] duration-[400ms] ease-premium motion-reduce:!translate-none group-hover/card:translate-x-[2px] group-hover/card:-translate-y-[2px]"
                  />
                </Link>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Shared benefits overview — closed by default */}
      <motion.div variants={fadeUp(0.6, 8, 0.4)} className={`mt-4 border-y border-line md:mt-5 ${rm}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
          className="group flex min-h-11 w-full items-center justify-between gap-4 py-2.5 text-left"
        >
          <span className="text-[0.9375rem] font-medium tracking-[-0.01em]">Alle Leistungen im Überblick</span>
          {/* Plus → minus: the vertical bar folds away */}
          <span aria-hidden className="relative grid size-7 shrink-0 place-items-center text-ink-soft transition-colors duration-[220ms] ease-premium group-hover:text-ink">
            <span className="absolute h-px w-3 bg-current" />
            <span
              className={`absolute h-3 w-px bg-current transition-transform duration-300 ease-premium motion-reduce:transition-none ${
                open ? "scale-y-0" : "scale-y-100"
              }`}
            />
          </span>
        </button>

        <motion.div
          id={panelId}
          role="region"
          aria-label="Alle Leistungen im Überblick"
          inert={!open}
          initial={false}
          animate={{ height: open ? "auto" : 0 }}
          transition={{ duration: reduce ? 0 : 0.48, ease }}
          className="overflow-hidden"
        >
          <div className="grid gap-x-4 gap-y-6 pb-6 pt-2 md:grid-cols-2 md:gap-x-5 lg:gap-x-6">
            {paths.map((p, i) => (
              <motion.div
                key={p.label}
                initial={false}
                animate={open ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
                transition={
                  reduce ? { duration: 0 } : open ? { duration: 0.32, ease, delay: 0.1 + i * 0.08 } : { duration: 0.16, ease }
                }
              >
                <p className="eyebrow mb-3">{p.label}</p>
                <ul className="space-y-2.5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-[0.9375rem] leading-[1.45]">
                      <Check aria-hidden className="mt-[0.3em] size-3.5 shrink-0 text-ink" strokeWidth={1.8} />
                      <span className="text-pretty">{pt}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
