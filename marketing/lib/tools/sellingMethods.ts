/**
 * Verkaufsberater: neutrale, allgemeine Beschreibung der drei Verkaufswege
 * (keine Zusagen zu Kosten, Dauer oder Ergebnis).
 */
import type { ImageKey } from "@/content/images";
import type { AdvisorPath } from "./advisor";

export type SellingMethod = {
  path: AdvisorPath;
  index: string;
  title: string;
  image: ImageKey;
  pros: string[];
  cons: string[];
};

export const SELLING_METHODS: readonly SellingMethod[] = [
  {
    path: "selbst", index: "01", title: "Selbst verkaufen", image: "advisorSelf",
    pros: ["Volle Kontrolle über den Verkaufsprozess.", "Keine Maklerprovision bei vollständigem Eigenverkauf."],
    cons: ["Höherer eigener Zeitaufwand.", "Eigenständige Organisation des Verkaufsprozesses."],
  },
  {
    path: "hybrid", index: "02", title: "Hybrid verkaufen", image: "advisorHybrid",
    pros: ["Flexible professionelle Unterstützung.", "Mehr Eigenständigkeit beim Verkauf."],
    cons: ["Teilweise Eigenleistung erforderlich.", "Zusätzlicher Koordinationsaufwand."],
  },
  {
    path: "makler", index: "03", title: "Mit Makler verkaufen", image: "advisorAgent",
    pros: ["Professionelle Begleitung.", "Weniger organisatorischer Eigenaufwand."],
    cons: ["Mögliche Maklerprovision.", "Weniger direkte Kontrolle über einzelne Prozesse."],
  },
];

/** Headline per recommended path. */
export const PATH_HEADLINE: Record<AdvisorPath, string> = {
  selbst: "Selbst verkaufen.",
  hybrid: "Hybrid verkaufen.",
  makler: "Mit Makler verkaufen.",
};
