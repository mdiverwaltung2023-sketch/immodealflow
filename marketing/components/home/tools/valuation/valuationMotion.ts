/**
 * Animation logic for the valuation result (kept apart from the markup).
 * 500 ms, cubic-bezier(0.22, 1, 0.36, 1); reduced motion → no movement.
 */
import { ease } from "@/lib/motion";

export const VALUATION_DURATION = 0.5;

/** Height expansion of the panel (surrounding content moves with it). */
export const panelExpand = (reduce: boolean) => ({
  initial: { height: 0, opacity: 0, overflow: "hidden" },
  // overflow back to visible afterwards so focus rings are never clipped
  animate: { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } },
  exit: { height: 0, opacity: 0, overflow: "hidden" },
  transition: { duration: reduce ? 0 : VALUATION_DURATION, ease },
});

/** Parent that staggers the result elements. */
export const staggerParent = (reduce: boolean) => ({
  hidden: {},
  visible: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: reduce ? 0 : 0.12 } },
});

/** Each result element: fade + 12 px upward reveal. */
export const revealItem = (reduce: boolean) => ({
  hidden: { opacity: 0, y: reduce ? 0 : 12 },
  visible: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : VALUATION_DURATION, ease } },
});

/** Range line draws left → right; the marker follows. */
export const rangeLine = (reduce: boolean) => ({
  hidden: { scaleX: reduce ? 1 : 0 },
  visible: { scaleX: 1, transition: { duration: reduce ? 0 : 0.7, ease, delay: reduce ? 0 : 0.35 } },
});

export const rangeMarker = (reduce: boolean) => ({
  hidden: { opacity: 0, scale: reduce ? 1 : 0.4 },
  visible: { opacity: 1, scale: 1, transition: { duration: reduce ? 0 : 0.35, ease, delay: reduce ? 0 : 0.85 } },
});
