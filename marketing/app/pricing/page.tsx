import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { InvestorClubHero } from "@/components/pricing/InvestorClubHero";
import { InvestorClubPlans } from "@/components/pricing/InvestorClubPlans";
import { InvestorClubComparison } from "@/components/pricing/InvestorClubComparison";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { Accordion, type FaqItem } from "@/components/ui/Accordion";
import { InvestorClubClosingCta } from "@/components/pricing/InvestorClubClosingCta";
import { FaqJsonLd } from "@/components/ui/FaqJsonLd";

export const metadata: Metadata = {
  title: "Investor Club & Tarife",
  description:
    "Investor Club für 19 € im Monat oder 190 € im Jahr: Off-Market-Zugang, KI-Bietlimit, Investor-Club-Badge. Verkäufer, Vermieter und Mieter nutzen Infinity Oikos kostenlos.",
  alternates: { canonical: "/pricing" },
};

const rows: { feature: string; free: boolean | string; club: boolean | string }[] = [
  { feature: "Konto & Profil anlegen", free: true, club: true },
  { feature: "Schnell-Schätzung (Marktorientierung)", free: true, club: true },
  { feature: "Inserate für Verkäufer & Vermieter", free: "Unbegrenzt", club: "Unbegrenzt" },
  { feature: "Anonymisierte Adressen, Freigabe durch Sie", free: true, club: true },
  { feature: "Mietbörse & 1-Klick-Bewerbung für Mieter", free: true, club: true },
  { feature: "KI-Verkaufsberater (Selbst · Hybrid · Makler)", free: true, club: true },
  { feature: "Zugang zu Off-Market-Inseraten", free: false, club: true },
  { feature: "KI-Bietlimit pro Objekt", free: false, club: true },
  { feature: "Volle KI-Analyse: Mietspiegel, Lage, Energiestatus, Off-Market-Vergleiche", free: false, club: true },
  { feature: "Investor-Club-Badge im Investorenprofil", free: false, club: true },
  { feature: "Verkaufs-Tools: Preisstrategie, Exposé-Generator, Bonitäts-Check, Verhandlungs-Spickzettel", free: false, club: true },
];

const faq: FaqItem[] = [
  {
    q: "Gibt es eine Mindestlaufzeit?",
    a: "Nein. Der Investor Club ist monatlich zum Periodenende kündbar — über das Stripe-Kundenportal in zwei Klicks.",
  },
  {
    q: "Warum ist die Plattform für Verkäufer, Vermieter und Mieter kostenlos?",
    a: "Wir monetarisieren ausschließlich die Investorenseite. Mehr Inventar macht die Plattform für Käufer wertvoller — alle gewinnen.",
  },
  {
    q: "Wie wird bezahlt?",
    a: "Kostenpflichtige Tarife wickeln wir über Stripe Payments Europe ab. Zahlungsdaten gibt Stripe nicht an uns weiter.",
  },
  {
    q: "Ersetzt die KI-Analyse eine Beratung?",
    a: "Nein. KI-gestützte Auswertungen und Berechnungen sind Hilfsmittel und ersetzen keine Rechts-, Steuer- oder Finanzierungsberatung.",
  },
];

function Cell({ v }: { v: boolean | string }) {
  if (typeof v === "string") return <span className="font-medium">{v}</span>;
  return v ? (
    <>
      <Check aria-hidden className="size-4" strokeWidth={1.8} />
      <span className="sr-only">enthalten</span>
    </>
  ) : (
    <>
      <Minus aria-hidden className="size-4 text-ink-mute" strokeWidth={1.6} />
      <span className="sr-only">nicht enthalten</span>
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <InvestorClubHero />

      {/* 01 — Tarife: compact selector, same design as the homepage membership section.
          Top padding + hero bottom padding (28 / 32px) = 56 / 72 / 96px.
          Bottom padding is kept small: the following section supplies its own top padding. */}
      <section
        className="bg-stone pt-7 pb-10 md:pt-10 md:pb-10 min-[75rem]:pt-16 min-[75rem]:pb-12"
        aria-labelledby="plaene-title"
      >
        <div className="container-site">
          <InvestorClubPlans />
        </div>
      </section>

      {/* 02 — Vergleich: compact editorial comparison (same rows as before).
          Top padding + Tarife bottom padding (40 / 40 / 48px) = 56 / 72 / 96px.
          Bottom padding is kept small: the following FAQ section supplies its own top padding. */}
      <section id="vergleich" className="pt-4 pb-[var(--section-y)] md:pt-8 min-[75rem]:pt-12" aria-labelledby="vergleich-title">
        <div className="container-site">
          <InvestorClubComparison rows={rows} />
        </div>
      </section>

      <section className="section bg-stone" aria-labelledby="pfaq-title">
        <div className="container-site grid grid-cols-12 gap-x-6 gap-y-[var(--heading-gap)]">
          <div className="col-span-12 lg:col-span-4">
            <SectionHeading stacked id="pfaq-title" index="03" eyebrow="Fragen" title={["Häufige Fragen."]} />
          </div>
          <Reveal className="col-span-12 lg:col-span-7 lg:col-start-6">
            <Accordion items={faq} />
          </Reveal>
        </div>
      </section>

      {/* Closing banner — /pricing-only cinematic banner (shared <FinalCta> unchanged on other pages) */}
      <InvestorClubClosingCta />
      <FaqJsonLd items={faq} />
    </>
  );
}
