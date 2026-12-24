import { Aktionen, Vorteile } from "@/components/Kacheln";

/** Mieter-Sicht des Dashboards: Mietbörse, eigene Bewerbungen, Profil. */
export function TenantView() {
  return (
    <div className="space-y-4">
      <Aktionen
        punkte={[
          { href: "/rental-marketplace", titel: "Mietbörse", text: "Verfügbare Wohnungen durchsuchen" },
          { href: "/me/applications-sent", titel: "Meine Bewerbungen", text: "Stand deiner Anfragen" },
          { href: "/profile", titel: "Mein Profil", text: "Einmal pflegen, überall bewerben" }
        ]}
      />
      <Vorteile
        titel="Bewirb dich, ohne dich zu erklären."
        punkte={[
          { titel: "Ein Formular", text: "Alle wichtigen Angaben stehen in deinem Profil." },
          { titel: "Sofort im Bild", text: "Vermieter sehen Beruf, Haushalt und Bonität auf einen Blick." },
          { titel: "Fair", text: "Keine Fragen nach sensiblen Merkmalen." },
          { titel: "Adresse auf Freigabe", text: "Du erfährst sie, sobald der Vermieter zusagt." }
        ]}
      />
    </div>
  );
}
