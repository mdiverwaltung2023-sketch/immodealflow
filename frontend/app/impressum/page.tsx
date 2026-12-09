import { ANBIETER, AnbieterBlock, RechtsSeite } from "@/components/RechtsSeite";

export const metadata = { title: "Impressum · Infinity Oikos" };

export default function ImpressumPage() {
  return (
    <RechtsSeite titel="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      <AnbieterBlock />
      <p><strong>Vertreten durch</strong><br />{ANBIETER.vertreten}</p>

      <h2>Kontakt</h2>
      <p>E-Mail: <a href={`mailto:${ANBIETER.email}`}>{ANBIETER.email}</a></p>

      <h2>Registereintrag</h2>
      <p>{ANBIETER.register}</p>

      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>{ANBIETER.vertreten}, Anschrift wie oben</p>

      <h2>Hinweis zu Inhalten von Nutzern</h2>
      <p>Inserate, Exposés und Angebote auf Infinity Oikos werden von den jeweiligen Nutzern eingestellt; für deren Richtigkeit sind diese verantwortlich. KI-gestützte Auswertungen und Berechnungen sind Hilfsmittel und ersetzen keine Rechts-, Steuer- oder Finanzierungsberatung.</p>

      <h2>Haftung für Links</h2>
      <p>Diese Website enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverletzungen entfernen wir derartige Links umgehend.</p>
    </RechtsSeite>
  );
}
