import { Aktionen, Vorteile } from "@/components/Kacheln";

/** Vermieter-Sicht des Dashboards: Schnellzugriffe, Stärken, AGG-Hinweis. */
export function LandlordView() {
  return (
    <div className="space-y-4">
      <Aktionen
        punkte={[
          { href: "/rentals", titel: "Mietobjekte", text: "Übersicht und Bewerbungen" },
          { href: "/rentals/new", titel: "Neues Mietobjekt", text: "Wohnung inserieren" },
          { href: "/benachrichtigungen", titel: "Benachrichtigungen", text: "Neue Bewerbungen und Antworten" }
        ]}
      />
      <Vorteile
        titel="Bewerbungen, die du vergleichen kannst."
        punkte={[
          { titel: "Strukturiert", text: "Alle Angaben im gleichen Aufbau statt Mail-Chaos." },
          { titel: "Neutral vorbewertet", text: "Die KI prüft nur wirtschaftliche und organisatorische Kriterien." },
          { titel: "Unterlagen zentral", text: "Gehaltsnachweise und SCHUFA-Auskunft an einem Ort." },
          { titel: "Adresse geschützt", text: "Sichtbar erst, wenn du sie freigibst." }
        ]}
      />
      <p className="border-l-2 border-ink py-1 pl-4 text-[0.8125rem] leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">Faire Auswahl.</span> Oikos erfasst und bewertet keine sensiblen Merkmale: Herkunft, Religion,
        Geschlecht, sexuelle Orientierung, Alter, Behinderung, Familienstand.
      </p>
    </div>
  );
}
