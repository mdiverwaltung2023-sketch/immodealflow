import type { Metadata } from "next";
import { VerkaufenHero } from "@/components/verkaufen/VerkaufenHero";
import { VerkaufenPaths, type SellingPath } from "@/components/verkaufen/VerkaufenPaths";
import { AdvisorForm } from "@/components/forms/AdvisorForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Process } from "@/components/home/Process";
import { Accordion, type FaqItem } from "@/components/ui/Accordion";
import { FinalCta } from "@/components/home/FinalCta";
import { FaqJsonLd } from "@/components/ui/FaqJsonLd";

export const metadata: Metadata = {
  title: "Verkaufen — selbst, hybrid oder mit Makler?",
  description:
    "Der KI-Verkaufsberater von Infinity Oikos: neutrale Empfehlung in 30 Sekunden, kostenlos und ohne Anmeldung. Selbst · Hybrid · Makler — nachvollziehbar bewertet.",
  alternates: { canonical: "/verkaufen" },
};

const facts = [
  { value: "3 Pfade", label: "Selbst · Hybrid · Makler — nachvollziehbar bewertet" },
  { value: "0 Sales-Pitch", label: "Wir empfehlen einen Makler nur, wenn er wirklich nötig ist" },
  { value: "~3,57 %", label: "Ø-Provision in Deutschland — Ersparnis-Schätzung pro Empfehlung" },
];

const paths: SellingPath[] = [
  {
    label: "Selbstvermarktung",
    heading: "Selbst verkaufen.",
    title: "Sie verkaufen selbst — die Plattform liefert das Werkzeug.",
    points: [
      "KI-Preisstrategie auf Basis von Mietspiegel und Marktdaten",
      "Exposé-Generator (Beschreibung, Zielgruppen-Tags)",
      "Käufer-Bonitäts-Check vor jeder Besichtigung",
      "Verhandlungs-Spickzettel mit Argumenten und Limits",
      "Premium-Sichtbarkeit als One-off (Featured-Listing)",
    ],
    cta: { label: "Investor Club ansehen", href: "/pricing" },
    image: "verkaufenPfadSelbst",
    imagePosition: "50% 62%",
    icon: "house",
  },
  {
    label: "Makler empfohlen",
    heading: "Mit einem Profi.",
    title: "Komplexer Fall. Ein erfahrener Profi macht den Unterschied.",
    points: [
      "Direkte Vermittlung an einen erfahrenen Makler",
      "Wir melden uns innerhalb von 24 Stunden",
      "Adresse und Eckdaten — keine Massenanfragen",
      "Wir empfehlen einen Makler nur, wenn die KI ihn wirklich rät",
    ],
    cta: { label: "Im Berater anfordern", href: "#berater" },
    image: "verkaufenPfadProfi",
    imagePosition: "50% 38%",
    icon: "handshake",
  },
];

const steps = [
  { title: "8 Eckdaten", text: "Objektart, Lage, Zustand, Belegung, Anlass, Zeitrahmen, Erfahrung, geschätzter Wert." },
  { title: "Transparente Bewertung", text: "Jeder Faktor liefert einen Score-Beitrag — sichtbar, nachvollziehbar, keine Black Box." },
  { title: "Eine klare Empfehlung", text: "Selbst, hybrid oder Makler — mit Pro- und Contra-Argumenten und dem nächsten konkreten Schritt." },
];

const promises = [
  "Bei Selbstvermarktung verdienen wir am Investor-Club-Abo (19 €/Monat) — keine Provision auf den Kaufpreis.",
  "Bei einer Makler-Empfehlung übernimmt ein erfahrener Makler aus unserem Haus die Vermarktung — die Provision wird transparent vor Auftragserteilung verhandelt.",
  "Wir empfehlen niemals einen Makler, wenn die Heuristik ihn nicht wirklich empfiehlt. Auch nicht „zur Sicherheit“.",
  "Ihre Daten bleiben bei uns — keine Weitergabe an Dritte, kein Spam, keine Massenkampagnen.",
];

const faq: FaqItem[] = [
  {
    q: "Wie kann eine KI das wirklich beurteilen?",
    a: "Allein kann sie es nicht. Deshalb nutzt unser Tool eine transparente Heuristik aus acht Faktoren — jeder mit nachvollziehbarem Score-Beitrag. Im Investor Club ergänzt die KI die Empfehlung mit Mikromarkt-Daten und Vergleichs-Deals.",
  },
  {
    q: "Wie viel kann ich durch Eigenvermarktung sparen?",
    a: "Bei Ø 3,57 % Maklerprovision in Deutschland sind das bei einem Objekt für 500.000 € rund 17.850 € — geteilt zwischen Käufer und Verkäufer (typisch ca. 9.000 € pro Seite).",
  },
  {
    q: "Was kostet die Empfehlung?",
    a: "Die Empfehlung selbst ist kostenlos und braucht keine Anmeldung. Erst wenn Sie den nächsten Schritt gehen wollen (volle KI-Analyse im Investor Club oder Makler-Vermittlung), entstehen Kosten, und die nennen wir vorher.",
  },
  {
    q: "Wie verhindern Sie, dass immer „Makler“ empfohlen wird?",
    a: "Die Heuristik ist deterministisch — keine versteckten Gewichte. Bei einer gepflegten Eigentumswohnung in guter Lage mit erfahrenem Eigentümer lautet die Empfehlung fast immer „Selbst“. Genau so soll es sein.",
  },
];

export default function VerkaufenPage() {
  return (
    <>
      {/* Compact editorial panoramic hero — /verkaufen only (shared PageHero unchanged) */}
      <VerkaufenHero />

      <section id="berater" className="section bg-stone pt-[calc(var(--section-gap)-1.5rem)]" aria-label="KI-Verkaufsberater">
        <div className="container-site">
          <Reveal>
            <AdvisorForm />
          </Reveal>
          <dl className="mt-12 grid border-t border-line md:grid-cols-3">
            {facts.map((f, i) => (
              <div key={f.value} className={`flex flex-col gap-2 border-b border-line py-8 md:border-b-0 ${i > 0 ? "md:border-l md:pl-8" : ""} ${i < 2 ? "md:pr-8" : ""}`}>
                <dt className="order-2 max-w-xs text-ink-soft">{f.label}</dt>
                <dd className="order-1 text-[clamp(2rem,1.6rem+1.4vw,3rem)] font-medium leading-none tracking-[-0.04em]">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 01 — Pfade: compact architectural bento (components/verkaufen/VerkaufenPaths) */}
      <section className="section" aria-labelledby="pfade-title">
        <div className="container-site">
          <VerkaufenPaths paths={paths} />
        </div>
      </section>

      <Process steps={steps} index="02" eyebrow="Methode" title={["So funktioniert", "die Empfehlung."]} id="methode" />

      <section className="on-dark section bg-night text-paper" aria-labelledby="versprechen-title">
        <div className="container-site grid grid-cols-12 gap-x-6 gap-y-[var(--heading-gap)]">
          <div className="col-span-12 lg:col-span-5">
            <SectionHeading stacked id="versprechen-title" index="03" eyebrow="Unsere Versprechen" tone="dark" title={["Wir verdienen nur,", "wenn der Pfad", "zu Ihnen passt."]} />
          </div>
          <RevealGroup as="ol" className="col-span-12 border-t border-white/15 lg:col-span-6 lg:col-start-7 lg:self-end">
            {promises.map((p, i) => (
              <RevealItem as="li" key={p} className="flex gap-5 border-b border-white/15 py-6">
                <span className="w-6 shrink-0 pt-0.5 text-label tabular-nums text-night-soft">{String(i + 1).padStart(2, "0")}</span>
                <p>{p}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      <section className="section" aria-labelledby="vfaq-title">
        <div className="container-site grid grid-cols-12 gap-x-6 gap-y-[var(--heading-gap)]">
          <div className="col-span-12 lg:col-span-4">
            <SectionHeading stacked id="vfaq-title" index="04" eyebrow="Fragen" title={["Was Eigentümer", "fragen."]} />
          </div>
          <Reveal className="col-span-12 lg:col-span-7 lg:col-start-6">
            <Accordion items={faq} />
          </Reveal>
        </div>
      </section>

      <FinalCta
        title={["Bereit für", "ehrliche Antworten?"]}
        text="Kostenlos, ohne Anmeldung. Nach der Empfehlung entscheiden Sie — wir verkaufen Ihnen nichts, was Sie nicht brauchen."
        primary={{ label: "Empfehlung starten", href: "#berater" }}
        secondary={{ label: "Zur Startseite", href: "/" }}
        imageA="pergolaHouse"
        imageB="bauhausBW"
      />
      <FaqJsonLd items={faq} />
    </>
  );
}
