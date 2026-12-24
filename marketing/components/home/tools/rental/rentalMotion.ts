/**
 * Animation logic for the rental result — same language as the
 * Schnell-Schätzung panel (500 ms, cubic-bezier(0.22, 1, 0.36, 1)).
 */
import { ease } from "@/lib/motion";
export { panelExpand, revealItem, staggerParent } from "../valuation/valuationMotion";

/** Cards enter one after another, ~100 ms apart. */
export const cardGrid = (reduce: boolean) => ({
  hidden: {},
  visible: { transition: { staggerChildren: reduce ? 0 : 0.1, delayChildren: reduce ? 0 : 0.05 } },
});

export const cardItem = (reduce: boolean) => ({
  hidden: { opacity: 0, y: reduce ? 0 : 12 },
  visible: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.5, ease } },
});
