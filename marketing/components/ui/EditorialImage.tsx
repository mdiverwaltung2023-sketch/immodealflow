"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform, type MotionStyle } from "motion/react";
import { useRef } from "react";
import { images, type ImageKey } from "@/content/images";
import { duration, ease, viewportOnce } from "@/lib/motion";

type Props = {
  image: ImageKey;
  sizes: string;
  className?: string;
  /** Aspect ratio utility, e.g. "aspect-[4/5]" */
  ratio?: string;
  /** Clip-path reveal when entering the viewport */
  reveal?: "up" | "left" | "none";
  /** Subtle vertical parallax in % of image height (0 = off) */
  parallax?: number;
  priority?: boolean;
  /** Small "Symbolbild" label for editorial images */
  label?: boolean;
  zoomOnHover?: boolean;
};

const clipFrom = {
  up: "inset(100% 0% 0% 0%)",
  left: "inset(0% 100% 0% 0%)",
  none: "inset(0% 0% 0% 0%)",
};

/** Architectural photo with masked reveal, optional parallax and hover zoom. */
export function EditorialImage({
  image,
  sizes,
  className = "",
  ratio = "aspect-[4/3]",
  reveal = "up",
  parallax = 0,
  priority = false,
  label = false,
  zoomOnHover = false,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const img = images[image];
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  // Render values never depend on the reduced-motion setting (unknown on the server), so the
  // server HTML and the first client render match. Reduced motion is applied in CSS below.
  const y = useTransform(scrollYProgress, [0, 1], [`-${parallax}%`, `${parallax}%`]);
  const parallaxScale = 1 + (parallax * 2.4) / 100;
  const useParallax = parallax > 0;
  const useReveal = reveal !== "none";

  return (
    <motion.div
      ref={ref}
      // Reduced motion: no mask, so the photo is visible immediately (also before hydration).
      className={`relative overflow-hidden bg-stone ${ratio} ${useReveal ? "motion-reduce:![clip-path:none]" : ""} ${className}`}
      initial={useReveal ? { clipPath: clipFrom[reveal] } : false}
      whileInView={useReveal ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
      viewport={viewportOnce}
      transition={{ duration: reduce ? 0 : duration.hero, ease }}
    >
      <motion.div
        // Reduced motion: CSS drops the parallax offset but keeps the same scale as before.
        className={`absolute inset-0 ${useParallax ? "motion-reduce:![transform:scale(var(--parallax-scale))]" : ""}`}
        style={useParallax ? ({ y, scale: parallaxScale, "--parallax-scale": parallaxScale } as MotionStyle) : undefined}
      >
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover ${
            zoomOnHover
              ? "transition-transform duration-[900ms] ease-premium group-hover:scale-[1.045]"
              : ""
          }`}
        />
      </motion.div>
      {label && (
        <span className="absolute bottom-3 right-3 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
          Symbolbild
        </span>
      )}
    </motion.div>
  );
}
