/**
 * Motion values for "03 — Für wen" (scoped to this section).
 * Width changes are CSS flex-basis transitions (780 ms) so they stay
 * interruptible; content reveals use Motion variants.
 */
import { ease } from "@/lib/motion";

/** Hover-intent delay before a panel opens (prevents flicker on fast sweeps). */
export const HOVER_INTENT_MS = 90;

/** Desktop flex-basis shares — 68 % open, 16 % collapsed each (gaps: 2 × 0.5 rem). */
export const OPEN_BASIS = "calc((100% - 1rem) * 0.68)";
export const CLOSED_BASIS = "calc((100% - 1rem) * 0.16)";
/** Width of the open content box, from the row's container width (no reflow while animating). */
export const OPEN_CONTENT_WIDTH = "calc((100cqw - 1rem) * 0.68)";

/** One-time scroll entrance of the whole composition. */
export const entranceGroup = { hidden: {}, visible: { transition: { staggerChildren: 0.09 } } };
export const entranceItem = (reduce: boolean) => ({
  hidden: { opacity: 0, y: reduce ? 0 : 24 },
  visible: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.7, ease } },
});

/**
 * Open-panel content, choreographed as one continuous transition:
 *   outgoing — everything fades out in 180 ms (no movement) before the panel gets narrow;
 *   incoming — once ~70 % of the width is there (≈180 ms into the 780 ms expansion) the
 *   full-bleed photo fades in (380 ms), then label → headline → sentence → link fade up
 *   (420 ms each, 60 ms apart).
 */
const OUT = 0.18;

export const contentGroup = (reduce: boolean) => ({
  closed: { transition: { staggerChildren: 0 } },
  open: { transition: { staggerChildren: reduce ? 0 : 0.06, delayChildren: reduce ? 0 : 0.18 } },
});

export const fadeUp = (reduce: boolean) => ({
  // Fade only on the way out; the 12 px offset is reset after the fade, invisibly.
  closed: { opacity: 0, y: reduce ? 0 : 12, transition: { opacity: { duration: reduce ? 0 : OUT, ease: "easeOut" as const }, y: { duration: 0, delay: reduce ? 0 : OUT } } },
  open: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.42, ease } },
});

export const photoMask = (reduce: boolean) => ({
  closed: {
    opacity: 0,
    clipPath: reduce ? "inset(0% 0% 0% 0%)" : "inset(0% 100% 0% 0%)",
    transition: { opacity: { duration: reduce ? 0 : OUT, ease: "easeOut" as const }, clipPath: { duration: 0, delay: reduce ? 0 : OUT } },
  },
  open: {
    opacity: 1,
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { opacity: { duration: reduce ? 0 : 0.38, ease }, clipPath: { duration: reduce ? 0 : 0.5, ease } },
  },
});

export const photoScale = (reduce: boolean) => ({
  closed: { scale: reduce ? 1 : 1.03, transition: { duration: 0, delay: reduce ? 0 : OUT } },
  open: { scale: 1, transition: { duration: reduce ? 0 : 0.7, ease } },
});
