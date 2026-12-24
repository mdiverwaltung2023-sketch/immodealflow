import { PlatformBento } from "@/components/home/IntroParts";
import { IntroLead } from "@/components/home/IntroLead";

/**
 * 01 — Die Plattform
 * Compact editorial split screen (IntroLead): typography left, one photograph
 * right — then the statistics row (unchanged).
 * The former secondary paragraph is kept in content/home.ts › platformIntroArchive.
 * Figures in the statistics row must be verified before publication (content/site.ts).
 */
export function Intro() {
  return (
    // Top: the hero above ends with 17px of its own space → together one section gap.
    // Bottom: the next section (02) has no top padding → full gap here.
    <section className="section pb-[var(--section-gap)] pt-[calc(var(--section-gap)-17px)]" aria-labelledby="intro-title">
      <div className="container-site">
        <IntroLead />

        {/* Statistics — Architectural Bento Grid (figures: verify before publication, see content/site.ts) */}
        <div className="mt-[var(--heading-gap)]">
          <PlatformBento />
        </div>
      </div>
    </section>
  );
}
