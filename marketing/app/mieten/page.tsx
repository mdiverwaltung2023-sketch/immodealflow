import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import { appLinks } from "@/content/site";
import { MietenHero } from "@/components/mieten/MietenHero";
import { ButtonLink } from "@/components/ui/Button";
import { RentalSearchForm } from "@/components/forms/RentalSearchForm";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { Process } from "@/components/home/Process";
import { Accordion, type FaqItem } from "@/components/ui/Accordion";
import { MietenClosingCta } from "@/components/mieten/MietenClosingCta";
import { FaqJsonLd } from "@/components/ui/FaqJsonLd";

export const metadata: Metadata = {
  title: "Faire Wohnungssuche für Mieter",
  description:
    "AGG-konforme Mietbörse: Vermieter sehen Ihre wirtschaftlichen Eckdaten — keinen Familienstand, keine Herkunft, keine Religion. Bewerben in einem Klick. Kostenlos.",
  alternates: { canonical: "/mieten" },
};

const classic = [
  "Zehnmal das gleiche Formular ausfüllen",
  "Nach Familienstand, Religion oder Herkunft gefragt werden",
  "Auf eine Antwort warten, die nie kommt",
  "Adresse erst nach Massen-Mail klar",
];
const ours = [
  "Mieter-Profil einmal pflegen — überall in einem Klick bewerben",
  "Nur Eckdaten, die der Vermieter wirklich braucht",
  "Status pro Bewerbung sichtbar — keine Blackbox",
  "Adresse anonym, bis Sie persönlich freigegeben werden",
];

const steps = [
  { title: "Profil anlegen", text: "Kostenlos. Beruf, Einkommen, Wunschkriterien — Sie entscheiden, was Sie teilen." },
  { title: "Mietbörse durchsuchen", text: "Filter nach Stadt, Miete, Zimmern, möbliert, Haustieren und Barrierefreiheit." },
  { title: "1-Klick-Bewerbung", text: "Ihr Profil wird übermittelt — kein Tippen, kein Hinterherlaufen." },
];

const profile = [
  { k: "Beruf", v: "Festanstellung · 4 Jahre" },
  { k: "Haushalt", v: "2 Personen, Nichtraucher" },
  { k: "Bonität", v: "SCHUFA-Auskunft vorhanden" },
  { k: "Wunsch", v: "Berlin · max. 1.400 € · 2,5 Zi." },
];

const faq: FaqItem[] = [
  {
    q: "Was bedeutet „AGG-konform“ konkret?",
    a: "Wir erheben keine Angaben zu Familienstand, Herkunft, Religion, Geschlecht, Alter oder Behinderung. Vermieter sehen nur wirtschaftliche und organisatorische Daten — genau das, was sie für die Vermietungsentscheidung tatsächlich brauchen.",
  },
  {
    q: "Wann sieht der Vermieter meine Adresse und meinen Namen?",
    a: "Erst, wenn er Ihre Bewerbung freigibt. Bis dahin sind Sie in Ihrem Profil anonym sichtbar. Sie behalten die Kontrolle.",
  },
  {
    q: "Kostet das wirklich nichts?",
    a: "Nichts. Für Mieter ist Infinity Oikos vollständig kostenlos. Wir monetarisieren ausschließlich die Investorenseite.",
  },
  {
    q: "Was, wenn ich noch keine Wunschwohnung kenne?",
    a: "Pflegen Sie Ihr Profil und stöbern Sie durch die Mietbörse. Sie können sich auch auf mehrere Wohnungen gleichzeitig bewerben — Ihr Profil reicht per 1-Klick durch.",
  },
];

export default function MietenPage() {
  return (
    <>
      {/* Compact Mieten-only hero (copy + archived long lead: content/mieten.ts) */}
      <MietenHero>
        <ButtonLink href={appLinks.signUp}>Kostenlos registrieren</ButtonLink>
        <ButtonLink href={appLinks.signIn} variant="secondary" arrow={false}>Anmelden</ButtonLink>
      </MietenHero>

      <section className="section bg-stone lg:pt-[calc(var(--section-gap)-2.5rem)]" aria-labelledby="suche-title">
        <div className="container-site">
          <Reveal className="border border-line bg-paper p-6 md:p-10">
            <p className="eyebrow">Wohnung finden</p>
            <h2 id="suche-title" className="mt-2 text-h3 font-medium">Wo möchten Sie wohnen?</h2>
            <p className="mb-8 mt-3 max-w-2xl text-ink-soft">Filter setzen — nach der kostenlosen Registrierung zeigen wir Ihnen direkt die passenden Wohnungen.</p>
            <RentalSearchForm compact />
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="vergleich-title">
        <div className="container-site">
          <SectionHeading id="vergleich-title" index="01" eyebrow="Der Unterschied" title={["Wohnungssuche,", "wie sie sein sollte."]} />
          <RevealGroup className="mt-[var(--heading-gap)] grid gap-6 md:grid-cols-2" step={0.14}>
            <RevealItem as="article" className="border border-line p-7 md:p-10">
              <h3 className="eyebrow">Klassische Portale</h3>
              <ul className="mt-8 space-y-4">
                {classic.map((c) => (
                  <li key={c} className="flex gap-3 text-ink-soft">
                    <Minus aria-hidden className="mt-1 size-4 shrink-0" strokeWidth={1.6} />
                    {c}
                  </li>
                ))}
              </ul>
            </RevealItem>
            <RevealItem as="article" className="bg-ink p-7 text-paper md:p-10">
              <h3 className="eyebrow !text-night-soft">Infinity Oikos</h3>
              <ul className="mt-8 space-y-4">
                {ours.map((c) => (
                  <li key={c} className="flex gap-3">
                    <Check aria-hidden className="mt-1 size-4 shrink-0" strokeWidth={1.6} />
                    {c}
                  </li>
                ))}
              </ul>
            </RevealItem>
          </RevealGroup>
        </div>
      </section>

      <Process steps={steps} index="02" eyebrow="Ablauf" title={["In drei Schritten", "zur Wohnung."]} id="mieter-ablauf" />

      <section className="section bg-stone" aria-labelledby="profil-title">
        <div className="container-site grid grid-cols-12 gap-x-6 gap-y-[var(--heading-gap)] lg:items-center">
          <div className="col-span-12 lg:col-span-5">
            <SectionHeading stacked id="profil-title" index="03" eyebrow="Mieter-Profil" title={["Einmal pflegen.", "Überall bewerben."]} />
            <Reveal delay={0.1}>
              <p className="mt-8 max-w-md text-ink-soft">
                Beruf, Einkommen, Haushaltsgröße, Wunschkriterien — alles an einem Ort. Vermieter sehen sofort, wer Sie
                wirtschaftlich sind. AGG-konform: keine sensiblen Merkmale.
              </p>
              <ButtonLink href={appLinks.signUp} className="mt-8">Profil kostenlos anlegen</ButtonLink>
            </Reveal>
          </div>
          <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7" delay={0.15}>
            <figure className="border border-line bg-paper p-6 md:p-10">
              <div className="flex items-center justify-between border-b border-line pb-5">
                <p className="text-[1.0625rem] font-semibold">Mieter-Profil</p>
                <span className="rounded-xs border border-line px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">Beispiel</span>
              </div>
              <dl className="divide-y divide-line">
                {profile.map((p) => (
                  <div key={p.k} className="grid grid-cols-3 gap-4 py-4">
                    <dt className="text-ink-soft">{p.k}</dt>
                    <dd className="col-span-2 font-medium">{p.v}</dd>
                  </div>
                ))}
              </dl>
              <figcaption className="mt-4 text-[0.8125rem] text-ink-soft">Beispielhafte Darstellung — keine echten Personendaten.</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="mfaq-title">
        <div className="container-site grid grid-cols-12 gap-x-6 gap-y-[var(--heading-gap)]">
          <div className="col-span-12 lg:col-span-4">
            <SectionHeading stacked id="mfaq-title" index="04" eyebrow="Fragen" title={["Häufige Fragen."]} />
          </div>
          <Reveal className="col-span-12 lg:col-span-7 lg:col-start-6">
            <Accordion items={faq} />
          </Reveal>
        </div>
      </section>

      {/* Closing CTA — /mieten-only monochrome editorial banner (shared <FinalCta> unchanged on /verkaufen) */}
      <MietenClosingCta
        title={["Bereit, fair", "gefunden zu werden?"]}
        text="Profil anlegen, Mietbörse durchsuchen, in einem Klick bewerben."
        primary={{ label: "Kostenlos starten", href: appLinks.signUp }}
        secondary={{ label: "Anmelden", href: appLinks.signIn }}
        image="mietenClosingFacade"
        imagePosition="50% 48%"
      />
      <FaqJsonLd items={faq} />
    </>
  );
}
