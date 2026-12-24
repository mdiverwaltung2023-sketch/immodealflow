import type { Metadata } from "next";
import { LegalPage } from "@/components/ui/LegalPage";
import { company } from "@/content/site";

export const metadata: Metadata = {
  title: "Impressum",
  alternates: { canonical: "/impressum" },
};

/* Text wie im bisherigen Impressum; Bildnachweise nach docs/bildnachweise.md. */
export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {company.legalName}
        <br />
        {company.street}
        <br />
        {company.zip} {company.city}
        <br />
        {company.country}
      </p>
      <p>
        <strong>Vertreten durch</strong>
        <br />
        {company.managingDirector} (Geschäftsführer)
      </p>

      <h2>Kontakt</h2>
      <p>
        E-Mail: <a href={`mailto:${company.emailLegal}`}>{company.emailLegal}</a>
      </p>

      <h2>Registereintrag</h2>
      <p>{company.register}</p>

      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>{company.managingDirector} (Geschäftsführer), Anschrift wie oben</p>

      <h2>Hinweis zu Inhalten von Nutzern</h2>
      <p>
        Inserate, Exposés und Angebote auf Infinity Oikos werden von den jeweiligen Nutzern eingestellt; für deren
        Richtigkeit sind diese verantwortlich. KI-gestützte Auswertungen und Berechnungen sind Hilfsmittel und ersetzen
        keine Rechts-, Steuer- oder Finanzierungsberatung.
      </p>

      <h2>Haftung für Links</h2>
      <p>
        Diese Website enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Für die
        Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber verantwortlich. Bei Bekanntwerden
        von Rechtsverletzungen entfernen wir derartige Links umgehend.
      </p>

      <h2>Bildnachweise</h2>
      <p>
        Architekturfotografie: Symbolbilder von Unsplash (Unsplash License). Fotografinnen und Fotografen: Stephan Bechert, Nikita Pishchugin, Bohdan Stocek, Clay Banks, Grant, Gaofeng You, Beytullah Baş, Adrien Olichon, Annette Miller, heino eisner, Danny Greenberg, Carolina Nichitin, Nicolas Görmer, Michael Brown, Nils Söderman, Julia (beazy), Yana Marudova, Vanessa Zhu, Vincent Yap, Igor Pyrig, curaits, yann maignan, Danilo Rios, Lutz Stallknecht, Ivan Lopatin, Susanne Neumair, Daniel Joho, Marvin Meyer, Alef Morais, Alex Tyson, Dominic Chasse, juan verdaguer aguerrebehere, Oliver Schweizer, Sven Brandsma, Felix Borchardt, Jakub Żerdzicki, Lisa Anna.
      </p>
    </LegalPage>
  );
}
