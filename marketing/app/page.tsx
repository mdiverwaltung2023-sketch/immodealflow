import { HomeHero } from "@/components/home/HomeHero";
import { AppTour } from "@/components/home/AppTour";
import { Intro } from "@/components/home/Intro";
import { DiscoveryTabs } from "@/components/home/DiscoveryTabs";
import { Audiences } from "@/components/home/Audiences";
import { ServiceShowcase } from "@/components/home/ServiceShowcase";
import { Philosophy } from "@/components/home/Philosophy";
import { AreasGallery } from "@/components/home/AreasGallery";
import { ProcessTimeline } from "@/components/home/ProcessTimeline";
import { MembershipSelector } from "@/components/home/MembershipSelector";
import { HomeClosingCta } from "@/components/home/HomeClosingCta";
import { Reveal } from "@/components/ui/Reveal";
import { FaqShowcase } from "@/components/home/FaqShowcase";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { homeFaq, steps } from "@/content/home";
import { FaqJsonLd } from "@/components/ui/FaqJsonLd";

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <AppTour />
      <Intro />

      {/* 02 — Werkzeuge */}
      {/* Gap to "03 — Für wen" is set here alone (Audiences has pt-0): 56 / 72 / 96px */}
      <section className="section pt-0 pb-14 md:pb-[4.5rem] min-[75rem]:pb-24" aria-labelledby="tools-title">
        <div className="container-site">
          <SectionHeading
            id="tools-title"
            index="02"
            eyebrow="Werkzeuge"
            title={["Was zahlt der Markt?"]}
            intro="Schätzen, suchen, entscheiden: drei Einstiege in die Plattform — kostenlos."
          />
          <Reveal className="mt-[var(--heading-gap)]">
            <DiscoveryTabs />
          </Reveal>
        </div>
      </section>

      <Audiences />
      <ServiceShowcase />
      <Philosophy />
      <AreasGallery />
      {/* 07 — Ablauf (homepage-only connected timeline; shared <Process> unchanged on /verkaufen) */}
      <ProcessTimeline steps={steps} intro="Drei Schritte vom Konto zum Deal — transparent für beide Seiten." />

      {/* 08 — Investor Club (homepage-only compact selector; /pricing keeps <PlanCards>) */}
      {/* Gap to "09 — Fragen" = this pb + FAQ pt: 52 / 68 / 84px (mobile / tablet / desktop) */}
      <section
        className="section bg-stone"
        aria-labelledby="club-title"
      >
        <div className="container-site">
          <MembershipSelector />
        </div>
      </section>

      {/* 09 — FAQ (homepage-only Q&A showcase; shared <Accordion> unchanged on other pages) */}
      {/* Top padding keeps the approved 08 → 09 gap. Bottom padding alone sets the gap to the
          closing banner (HomeClosingCta has no top padding): 56 / 72 / 96px, like 02 → 03. */}
      <section className="pt-[var(--section-y)] pb-[var(--section-gap)]" aria-labelledby="faq-title">
        <FaqShowcase items={homeFaq} />
      </section>

      <HomeClosingCta />
      <FaqJsonLd items={homeFaq} />
    </>
  );
}
