import type { Metadata } from "next";
import { DatenschutzToc, type TocItem } from "@/components/datenschutz/DatenschutzToc";
import { company } from "@/content/site";

export const metadata: Metadata = {
  title: "Datenschutzerklärung",
  alternates: { canonical: "/datenschutz" },
};

/* Content taken verbatim from https://www.infinityoikos.com/datenschutz (Stand: Dezember 2026).
   Fotos kommen über die eigene Domain (next/image), Schrift Manrope ist selbst gehostet. */
/** Numbered sections — exact original titles, numbering and order. The section headings below
    render these same strings, so the table of contents always matches the document.
    "cookies" is the existing anchor used by the footer (/datenschutz#cookies). */
const toc: TocItem[] = [
  { id: "verantwortlicher", title: "1. Verantwortlicher" },
  { id: "geltungsbereich", title: "2. Geltungsbereich" },
  { id: "hosting", title: "3. Hosting und Server-Logfiles" },
  { id: "registrierung", title: "4. Registrierung und Anmeldung" },
  { id: "nutzung", title: "5. Nutzung der Anwendung" },
  { id: "ki-funktionen", title: "6. KI-Funktionen" },
  { id: "zahlungen", title: "7. Zahlungen" },
  { id: "objektbilder", title: "8. Objektbilder und öffentliche Daten" },
  { id: "google-kalender", title: "9. Google Kalender (optional)" },
  { id: "cookies", title: "10. Cookies und lokaler Speicher" },
  { id: "verkaufsanfragen", title: "11. Verkaufsanfragen von Eigentümern" },
  { id: "speicherdauer", title: "12. Speicherdauer" },
  { id: "rechte", title: "13. Ihre Rechte" },
  { id: "verschluesselung", title: "14. Verschlüsselung" },
];

export default function DatenschutzPage() {
  return (
    <article className="pb-[var(--section-gap)] pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+4rem)]">
      <div className="container-site">
        <header>
          <p className="eyebrow mb-[var(--label-gap)]">Rechtliches</p>
          {/* One line where it fits; otherwise the only permitted break is after "Datenschutz". */}
          <h1 className="text-section font-medium">
            Datenschutz<wbr />erklärung
          </h1>
        </header>

        <div className="mt-[var(--heading-gap)] grid gap-y-8 border-t border-line lg:grid-cols-[minmax(0,26fr)_minmax(0,74fr)] lg:gap-x-12 lg:pt-[var(--heading-gap)]">
          <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:max-h-[calc(100dvh-var(--header-h)-3rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain print:static print:max-h-none">
            <DatenschutzToc items={toc} />
          </aside>

          <div className="ds-legal min-w-0 max-w-[44rem]">
        <section aria-labelledby="verantwortlicher">
          <h2 id="verantwortlicher">{toc[0].title}</h2>
        <p>
          {company.legalName}
          <br />
          {company.street}
          <br />
          {company.zip} {company.city}
          <br />
          {company.country}
          <br />
          E-Mail: <a href={`mailto:${company.emailLegal}`}>{company.emailLegal}</a>
        </p>
        </section>
        <section aria-labelledby="geltungsbereich">
          <h2 id="geltungsbereich">{toc[1].title}</h2>
        <p>
          Diese Datenschutzerklärung gilt für die Website und die Anwendung Infinity Oikos unter infinityoikos.com
          einschließlich der Schnittstelle api.infinityoikos.com.
        </p>
        </section>
        <section aria-labelledby="hosting">
          <h2 id="hosting">{toc[2].title}</h2>
        <p>
          Die Oberfläche wird bei Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, USA) betrieben, die
          Server-Anwendung und die Datenbank bei Railway Corporation (USA). Hochgeladene Bilder und Dokumente speichern
          wir bei Vercel (Vercel Blob). Beim Aufruf werden technisch notwendige Daten verarbeitet, insbesondere
          IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Referrer sowie Browser- und Betriebssysteminformationen.
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse liegt im sicheren und stabilen
          Betrieb.
        </p>
        <p>
          Soweit Daten in Länder außerhalb der EU übermittelt werden, geschieht dies auf Grundlage geeigneter Garantien
          nach Art. 44 ff. DSGVO, insbesondere des EU-U.S. Data Privacy Framework (soweit der Anbieter zertifiziert ist)
          oder der EU-Standardvertragsklauseln.
        </p>
        </section>
        <section aria-labelledby="registrierung">
          <h2 id="registrierung">{toc[3].title}</h2>
        <p>
          Für Konto, Registrierung und Anmeldung nutzen wir Clerk, Inc. (USA) als Auftragsverarbeiter. Verarbeitet werden
          insbesondere E-Mail-Adresse, Name, gegebenenfalls Profilbild sowie Anmeldezeitpunkte. Clerk setzt dafür
          technisch notwendige Cookies (§ 25 Abs. 2 TDDDG). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
        </p>
        </section>
        <section aria-labelledby="nutzung">
          <h2 id="nutzung">{toc[4].title}</h2>
        <p>
          Wir verarbeiten die Daten, die Sie in Infinity Oikos eingeben oder hochladen, etwa Objekte und Deals, Analysen,
          Investorenprofil, Inserate, Exposés, Dokumente, Termine, Anfragen und Nachrichten an andere Nutzer, um die
          jeweilige Funktion bereitzustellen (Art. 6 Abs. 1 lit. b DSGVO). Angaben, die Sie für andere Nutzer sichtbar
          machen (z. B. Inserate oder ein freigegebenes Investorenprofil), sind für diese im vorgesehenen Umfang
          einsehbar.
        </p>
        </section>
        <section aria-labelledby="ki-funktionen">
          <h2 id="ki-funktionen">{toc[5].title}</h2>
        <p>
          Für KI-gestützte Funktionen (z. B. Deal-Analyse, Exposé-Auswertung, Angebots- und Marktvergleich) übermitteln
          wir die dafür nötigen Inhalte an Anthropic PBC (USA) und OpenAI, L.L.C. (USA). Diese verarbeiten die Inhalte
          nach ihren API-Bedingungen nicht zum Training ihrer Modelle. Bitte geben Sie in Freitexten keine unnötigen
          personenbezogenen Daten Dritter ein. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.
        </p>
        </section>
        <section aria-labelledby="zahlungen">
          <h2 id="zahlungen">{toc[6].title}</h2>
        <p>
          Kostenpflichtige Tarife wickeln wir über Stripe Payments Europe, Ltd. (1 Grand Canal Street Lower, Dublin 2,
          Irland) ab. Zahlungsdaten gibt Stripe nicht an uns weiter; wir erhalten nur die für die Abrechnung nötigen
          Angaben. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b und c DSGVO.
        </p>
        </section>
        <section aria-labelledby="objektbilder">
          <h2 id="objektbilder">{toc[7].title}</h2>
        <p>
          Zur Darstellung von Objekten ruft unser Server mit der Objektadresse Straßenansichten von Google Maps Platform
          (Google Ireland Limited) sowie Ortsfotos von Wikimedia Commons ab. Dabei werden keine Daten über Sie
          übermittelt. Termine von Zwangsversteigerungen beziehen wir aus dem öffentlichen ZVG-Portal der Justiz.
        </p>
        <p>
          Wenn Sie im Deal-Radar Ihren eigenen immoMetrica-Zugang verbinden, speichern wir Ihren API-Token verschlüsselt
          und rufen damit ausschließlich die Angebote Ihrer immoMetrica-Suchen ab, deren Name mit „Oikos“ beginnt
          (Anbieter: ImmoMetrica, Vertragspartner ist allein Ihr eigenes immoMetrica-Konto). Rechtsgrundlage ist Art. 6
          Abs. 1 lit. b DSGVO. Über „Trennen“ löschen Sie Token und geholte Angebote jederzeit.
        </p>
        </section>
        <section aria-labelledby="google-kalender">
          <h2 id="google-kalender">{toc[8].title}</h2>
        <p>
          Wenn Sie im Kalender von Infinity Oikos „Mit Google verbinden“ wählen, melden Sie sich bei Google an und
          erlauben uns, in Ihrem Google-Konto einen eigenen Kalender „Infinity Oikos“ anzulegen und darin Termine zu
          erstellen, zu ändern und zu löschen (Berechtigung „calendar.app.created“). Auf Ihre übrigen Kalender und deren
          Termine greifen wir nicht zu. Wir speichern dazu Ihre Google-E-Mail-Adresse, die Kennung des angelegten
          Kalenders und ein Zugriffstoken, das verschlüsselt abgelegt wird. Übertragen werden ausschließlich Ihre
          Oikos-Termine (z. B. Versteigerungstermine Ihrer Deals, Notar- und Besichtigungstermine).
        </p>
        <p>
          Die Nutzung und Übertragung von Informationen, die Infinity Oikos von Google-APIs erhält, an andere Anwendungen
          erfolgt gemäß der{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener noreferrer">
            Google API Services User Data Policy
          </a>
          , einschließlich der Anforderungen zur eingeschränkten Nutzung (Limited Use). Wir verwenden diese Daten nur für
          die Kalenderfunktion, nicht für Werbung, und verkaufen oder übermitteln sie nicht an Dritte.
        </p>
        <p>
          Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Sie können die Verbindung jederzeit in Oikos
          unter Kalender → „Trennen“ oder in Ihrem Google-Konto unter „Drittanbieter-Apps und -Dienste“ widerrufen. Beim
          Trennen löschen wir das gespeicherte Token sofort; der Kalender „Infinity Oikos“ bleibt in Ihrem Google-Konto,
          bis Sie ihn dort löschen.
        </p>
        </section>
        <section aria-labelledby="cookies">
          <h2 id="cookies">{toc[9].title}</h2>
        <p>
          Wir setzen nur technisch notwendige Cookies (Anmeldung) und speichern Ansichtseinstellungen im lokalen Speicher
          Ihres Browsers (§ 25 Abs. 2 TDDDG). Analyse- oder Werbe-Cookies verwenden wir in der Anwendung nicht.
        </p>
        <p>
          Bei den kostenlosen Rechnern unter /werkzeuge und /geerbtes-haus-verkaufen wird in Ihrem Browser gerechnet. Wenn Sie zur Anmeldung wechseln,
          speichert Ihr Browser die Eingaben und den Hinweis, dass die Auswertung freigeschaltet ist, damit Sie danach
          weitermachen können (§ 25 Abs. 2 Nr. 2 TDDDG). Wir zählen dort Besuche, benutzte Rechner, Klicks und neue Konten
          als Tagessummen, ohne Cookies und ohne Nutzerprofile. Dabei wird Ihre IP-Adresse kurz an unseren Server beim
          Dienstleister Railway übertragen, um eigene Zugriffe auszuschließen; sie wird für die Zählung nicht gespeichert.
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO, unser Interesse an der Verbesserung der Seiten.
        </p>
        </section>
        <section aria-labelledby="verkaufsanfragen">
          <h2 id="verkaufsanfragen">{toc[10].title}</h2>
        <p>
          Wenn Sie uns über „Geerbtes Haus verkaufen“ oder den Verkaufsberater eine Anfrage senden, verarbeiten wir Ihre
          Kontaktdaten, die Angaben zur Immobilie und, wenn Sie das ankreuzen, Ihre Eingaben aus dem Rechner, um Ihre Anfrage zu prüfen und zu beantworten (Art. 6 Abs. 1 lit. b
          DSGVO). Die Anfrage erhalten wir per E-Mail; dafür nutzen wir Railway Corporation (USA) für den Server, Brevo
          GmbH (Berlin) für den Versand und Google Ireland Limited (Gmail) für unser Postfach.
        </p>
        <p>
          An Kaufinteressenten oder Makler geben wir Ihre Angaben nur weiter, wenn Sie dem im Einzelfall vorher zugestimmt
          haben (Art. 6 Abs. 1 lit. a DSGVO). Anfragen über „Geerbtes Haus verkaufen“ löschen wir spätestens nach zwölf
          Monaten, sofern daraus kein Geschäft entsteht. Vorher können Sie sie jederzeit über den Link in unserer
          Eingangsmail löschen. Besuche der Seite zählen wir als Tagessummen, ohne Cookies und ohne Nutzerprofile.
        </p>
        </section>
        <section aria-labelledby="speicherdauer">
          <h2 id="speicherdauer">{toc[11].title}</h2>
        <p>
          Wir speichern personenbezogene Daten, solange Ihr Konto besteht oder es für den jeweiligen Zweck erforderlich
          ist. Nach Löschung des Kontos löschen wir die Daten, soweit keine gesetzlichen Aufbewahrungspflichten (z. B. für
          Rechnungen) entgegenstehen.
        </p>
        </section>
        <section aria-labelledby="rechte">
          <h2 id="rechte">{toc[12].title}</h2>
        <p>
          Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der
          Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage von
          Art. 6 Abs. 1 lit. f DSGVO (Art. 21). Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft
          widerrufen (Art. 7 Abs. 3 DSGVO). Zudem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art.
          77 DSGVO), etwa bei der Landesbeauftragten für Datenschutz und Informationsfreiheit Nordrhein-Westfalen.
        </p>
        </section>
        <section aria-labelledby="verschluesselung">
          <h2 id="verschluesselung">{toc[13].title}</h2>
        <p>Website und Anwendung nutzen durchgehend TLS-Verschlüsselung („https://“).</p>
        <p>Stand: Dezember 2026</p>
        </section>
          </div>
        </div>
      </div>
      <style>{`
        .ds-legal > section + section { margin-top: 2.25rem; padding-top: 2.25rem; border-top: 1px solid var(--color-line); }
        .ds-legal h2 { font-size: clamp(1.125rem, 1.05rem + 0.35vw, 1.375rem); font-weight: 600; line-height: 1.3; letter-spacing: -0.015em; margin-bottom: 1rem; }
        .ds-legal p { font-size: 0.9375rem; line-height: 1.7; color: var(--color-ink-soft); margin-bottom: 0.9375rem; }
        .ds-legal section > :last-child { margin-bottom: 0; }
        .ds-legal strong { color: var(--color-ink); font-weight: 600; }
        .ds-legal a { color: var(--color-ink); text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
        @media (min-width: 768px) { .ds-legal p { font-size: 1rem; } .ds-legal h2 { margin-bottom: 1.125rem; } .ds-legal > section + section { margin-top: 2.5rem; padding-top: 2.5rem; } }
      `}</style>
    </article>
  );
}
