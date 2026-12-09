import { ANBIETER, AnbieterBlock, RechtsSeite } from "@/components/RechtsSeite";

export const metadata = { title: "Datenschutzerklärung · Infinity Oikos" };

export default function DatenschutzPage() {
  return (
    <RechtsSeite titel="Datenschutzerklärung" stand="Dezember 2026">
      <h2>1. Verantwortlicher</h2>
      <AnbieterBlock />
      <p>E-Mail: <a href={`mailto:${ANBIETER.email}`}>{ANBIETER.email}</a></p>

      <h2>2. Geltungsbereich</h2>
      <p>Diese Datenschutzerklärung gilt für die Website und die Anwendung Infinity Oikos unter infinityoikos.com einschließlich der Schnittstelle api.infinityoikos.com.</p>

      <h2>3. Hosting und Server-Logfiles</h2>
      <p>Die Oberfläche wird bei Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, USA) betrieben, die Server-Anwendung und die Datenbank bei Railway Corporation (USA). Hochgeladene Bilder und Dokumente speichern wir bei Vercel (Vercel Blob). Beim Aufruf werden technisch notwendige Daten verarbeitet, insbesondere IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Referrer sowie Browser- und Betriebssysteminformationen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse liegt im sicheren und stabilen Betrieb.</p>
      <p>Soweit Daten in Länder außerhalb der EU übermittelt werden, geschieht dies auf Grundlage geeigneter Garantien nach Art. 44 ff. DSGVO, insbesondere des EU-U.S. Data Privacy Framework (soweit der Anbieter zertifiziert ist) oder der EU-Standardvertragsklauseln.</p>

      <h2>4. Registrierung und Anmeldung</h2>
      <p>Für Konto, Registrierung und Anmeldung nutzen wir Clerk, Inc. (USA) als Auftragsverarbeiter. Verarbeitet werden insbesondere E-Mail-Adresse, Name, gegebenenfalls Profilbild sowie Anmeldezeitpunkte. Clerk setzt dafür technisch notwendige Cookies (§ 25 Abs. 2 TDDDG). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.</p>

      <h2>5. Nutzung der Anwendung</h2>
      <p>Wir verarbeiten die Daten, die Sie in Infinity Oikos eingeben oder hochladen, etwa Objekte und Deals, Analysen, Investorenprofil, Inserate, Exposés, Dokumente, Termine, Anfragen und Nachrichten an andere Nutzer, um die jeweilige Funktion bereitzustellen (Art. 6 Abs. 1 lit. b DSGVO). Angaben, die Sie für andere Nutzer sichtbar machen (z. B. Inserate oder ein freigegebenes Investorenprofil), sind für diese im vorgesehenen Umfang einsehbar.</p>

      <h2>6. KI-Funktionen</h2>
      <p>Für KI-gestützte Funktionen (z. B. Deal-Analyse, Exposé-Auswertung, Angebots- und Marktvergleich) übermitteln wir die dafür nötigen Inhalte an Anthropic PBC (USA) und OpenAI, L.L.C. (USA). Diese verarbeiten die Inhalte nach ihren API-Bedingungen nicht zum Training ihrer Modelle. Bitte geben Sie in Freitexten keine unnötigen personenbezogenen Daten Dritter ein. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO.</p>

      <h2>7. Zahlungen</h2>
      <p>Kostenpflichtige Tarife wickeln wir über Stripe Payments Europe, Ltd. (1 Grand Canal Street Lower, Dublin 2, Irland) ab. Zahlungsdaten gibt Stripe nicht an uns weiter; wir erhalten nur die für die Abrechnung nötigen Angaben. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b und c DSGVO.</p>

      <h2>8. Objektbilder und öffentliche Daten</h2>
      <p>Zur Darstellung von Objekten ruft unser Server mit der Objektadresse Straßenansichten von Google Maps Platform (Google Ireland Limited) sowie Ortsfotos von Wikimedia Commons ab. Dabei werden keine Daten über Sie übermittelt. Termine von Zwangsversteigerungen beziehen wir aus dem öffentlichen ZVG-Portal der Justiz.</p>
      <p>Wenn Sie im Deal-Radar Ihren eigenen immoMetrica-Zugang verbinden, speichern wir Ihren API-Token verschlüsselt und rufen damit ausschließlich die Angebote Ihrer immoMetrica-Suchen ab, deren Name mit „Oikos“ beginnt (Anbieter: ImmoMetrica, Vertragspartner ist allein Ihr eigenes immoMetrica-Konto). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO. Über „Trennen“ löschen Sie Token und geholte Angebote jederzeit.</p>

      <h2>9. Google Kalender (optional)</h2>
      <p>Wenn Sie im Kalender von Infinity Oikos „Mit Google verbinden“ wählen, melden Sie sich bei Google an und erlauben uns, in Ihrem Google-Konto einen eigenen Kalender „Infinity Oikos“ anzulegen und darin Termine zu erstellen, zu ändern und zu löschen (Berechtigung „calendar.app.created“). Auf Ihre übrigen Kalender und deren Termine greifen wir nicht zu. Wir speichern dazu Ihre Google-E-Mail-Adresse, die Kennung des angelegten Kalenders und ein Zugriffstoken, das verschlüsselt abgelegt wird. Übertragen werden ausschließlich Ihre Oikos-Termine (z. B. Versteigerungstermine Ihrer Deals, Notar- und Besichtigungstermine).</p>
      <p>Die Nutzung und Übertragung von Informationen, die Infinity Oikos von Google-APIs erhält, an andere Anwendungen erfolgt gemäß der <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, einschließlich der Anforderungen zur eingeschränkten Nutzung (Limited Use). Wir verwenden diese Daten nur für die Kalenderfunktion, nicht für Werbung, und verkaufen oder übermitteln sie nicht an Dritte.</p>
      <p>Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Sie können die Verbindung jederzeit in Oikos unter Kalender → „Trennen“ oder in Ihrem Google-Konto unter „Drittanbieter-Apps und -Dienste“ widerrufen. Beim Trennen löschen wir das gespeicherte Token sofort; der Kalender „Infinity Oikos“ bleibt in Ihrem Google-Konto, bis Sie ihn dort löschen.</p>

      <h2>10. Cookies und lokaler Speicher</h2>
      <p>Wir setzen nur technisch notwendige Cookies (Anmeldung) und speichern Ansichtseinstellungen im lokalen Speicher Ihres Browsers (§ 25 Abs. 2 TDDDG). Analyse- oder Werbe-Cookies verwenden wir in der Anwendung nicht.</p>

      <h2>11. Speicherdauer</h2>
      <p>Wir speichern personenbezogene Daten, solange Ihr Konto besteht oder es für den jeweiligen Zweck erforderlich ist. Nach Löschung des Kontos löschen wir die Daten, soweit keine gesetzlichen Aufbewahrungspflichten (z. B. für Rechnungen) entgegenstehen.</p>

      <h2>12. Ihre Rechte</h2>
      <p>Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO (Art. 21). Eine Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3 DSGVO). Zudem können Sie sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), etwa bei der Landesbeauftragten für Datenschutz und Informationsfreiheit Nordrhein-Westfalen.</p>

      <h2>13. Verschlüsselung</h2>
      <p>Website und Anwendung nutzen durchgehend TLS-Verschlüsselung („https://“).</p>
    </RechtsSeite>
  );
}
