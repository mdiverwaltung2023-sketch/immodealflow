import { SectionHeading } from "@/components/ui/SectionHeading";
import { AudiencePanels } from "@/components/home/audiences/AudiencePanels";

/** "03 — Für wen": Eine Plattform, drei klare Wege — cinematic hover-expanding panels. */
export function Audiences() {
  // pt-0: the gap above is set by the preceding "02 — Werkzeuge" section (app/page.tsx).
  return (
    <section className="section pt-0" aria-labelledby="wege-title">
      <div className="container-site">
        <SectionHeading
          id="wege-title"
          index="03"
          eyebrow="Für wen"
          title={["Eine Plattform,", "drei klare Wege."]}
          intro="Ob Sie investieren, verkaufen, vermieten oder eine Wohnung suchen — jede Seite des Marktplatzes hat ihre eigenen Werkzeuge."
        />
        <div className="mt-[var(--heading-gap)]">
          <AudiencePanels />
        </div>
      </div>
    </section>
  );
}
