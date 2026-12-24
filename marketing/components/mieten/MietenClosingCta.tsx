"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { motion, type Variants } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { RevealHeadline } from "@/components/ui/Reveal";
import { images, type ImageKey } from "@/content/images";
import { ease, viewportOnce } from "@/lib/motion";

/**
 * /mieten-only closing CTA: compact monochrome editorial banner (Option 07).
 * Upper area: headline + description (left) and two stacked CTAs (right).
 * Lower area: one narrow panoramic photograph, shown in grayscale in this section only
 * (the source image and the shared image library are not altered).
 * The shared <FinalCta> (still used by /verkaufen) is unchanged.
 */

type Cta = { label: string; href: string };

/* Entrance (plays once, ≈1.3s). Render values never depend on the reduced-motion
   setting; the hidden states are overridden in CSS (motion-reduce:…), so server and
   client markup match and everything is visible immediately with reduced motion. */
const rm = "motion-reduce:!opacity-100 motion-reduce:![transform:none]";
const fadeUp = (delay: number, y = 10, duration = 0.45): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});
const drawLine: Variants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: 0.5, ease, delay: 0.48 } },
};
const photoReveal: Variants = {
  hidden: { clipPath: "inset(0% 100% 0% 0%)" },
  visible: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.7, ease, delay: 0.58 } },
};

const btn =
  "group/btn flex h-12 w-full items-center justify-between gap-4 rounded-xs px-5 text-[0.875rem] font-semibold tracking-[-0.005em] transition-[background-color,color,border-color] duration-[350ms] ease-premium";

function Arrow() {
  return (
    <ArrowUpRight
      aria-hidden
      strokeWidth={1.6}
      className="size-4 shrink-0 transition-transform duration-[300ms] ease-premium group-hover/btn:translate-x-[3px] group-hover/btn:-translate-y-[3px] motion-reduce:!transform-none"
    />
  );
}

/** Same link semantics as the shared ButtonLink: external URLs → <a>, internal → <Link>. */
function CtaLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return /^(https?:|mailto:)/.test(href) ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function MietenClosingCta({
  title,
  text,
  primary,
  secondary,
  image,
  imagePosition = "50% 48%",
}: {
  title: string[];
  text: string;
  primary: Cta;
  secondary: Cta;
  image: ImageKey;
  imagePosition?: string;
}) {
  const photo = images[image];
  return (
    // .section top padding (--section-y) + full gap to the footer, as before (56 / 72 / 96px).
    <section className="section pb-[var(--section-gap)]" aria-labelledby="cta-title">
      <div className="container-site">
        <motion.div
          className="on-dark bg-night px-5 py-6 text-paper md:p-7 min-[75rem]:p-8"
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          {/* Upper area: text ≈ 68% · CTAs ≈ 32% */}
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] md:items-center md:gap-10 min-[75rem]:grid-cols-[minmax(0,68fr)_minmax(0,32fr)] min-[75rem]:gap-12">
            <div>
              <RevealHeadline
                id="cta-title"
                lines={title}
                flow
                delay={0.05}
                stagger={0.08}
                lineDuration={0.55}
                className="text-section font-medium text-balance"
              />
              <motion.p
                variants={fadeUp(0.22)}
                className={`mt-4 max-w-[32rem] text-[0.9375rem] leading-[1.6] text-night-soft text-pretty md:text-base min-[75rem]:mt-[1.125rem] ${rm}`}
              >
                {text}
              </motion.p>
            </div>

            <div className="flex w-full flex-col gap-2.5 md:justify-self-end min-[75rem]:max-w-[22rem]">
              <motion.div variants={fadeUp(0.32, 8, 0.42)} className={rm}>
                <CtaLink href={primary.href} className={`${btn} bg-paper text-ink hover:bg-stone`}>
                  {primary.label}
                  <Arrow />
                </CtaLink>
              </motion.div>
              <motion.div variants={fadeUp(0.4, 8, 0.42)} className={rm}>
                <CtaLink
                  href={secondary.href}
                  className={`${btn} border border-white/30 bg-transparent text-paper hover:border-paper hover:bg-paper hover:text-ink`}
                >
                  {secondary.label}
                  <Arrow />
                </CtaLink>
              </motion.div>
            </div>
          </div>

          {/* Divider draws left → right */}
          <motion.div
            aria-hidden
            variants={drawLine}
            className="mt-6 h-px origin-left bg-white/15 motion-reduce:![transform:none]"
          />

          {/* Panoramic photograph — grayscale in this section only */}
          <motion.div
            variants={photoReveal}
            className="group/photo relative mt-5 aspect-[2.2/1] overflow-hidden bg-white/5 motion-reduce:![clip-path:none] md:mt-6 md:aspect-auto md:h-[6.5rem] min-[75rem]:h-[8.5rem]"
          >
            <div className="absolute inset-0 transition-[scale] duration-[650ms] ease-premium motion-reduce:!scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/photo:scale-[1.03]">
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1440px) 1232px, (min-width: 1200px) calc(100vw - 208px), (min-width: 768px) calc(100vw - 128px), calc(100vw - 80px)"
                className="object-cover grayscale contrast-[1.05]"
                style={{ objectPosition: imagePosition }}
              />
            </div>
            <span className="absolute bottom-2.5 right-2.5 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
              Symbolbild
            </span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
