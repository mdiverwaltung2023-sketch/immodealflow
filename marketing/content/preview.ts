/**
 * Beispieldaten für die Produktansichten der Startseite.
 * Frei erfunden und überall als Beispiel gekennzeichnet. Die Ansichten zeigen Funktionen,
 * die es in der App gibt: Bietlimit, Deal-Radar, Kalender.
 */
export const dealExample = {
  title: "Mehrfamilienhaus",
  place: "Krefeld",
  units: 6,
  area: 412, // m²
  rentPerSqm: 7.5, // € / m² kalt
  limit: 412_000, // €
  marketValue: 480_000, // € Verkehrswert
  bidMin: 320_000,
  bidMax: 500_000,
  bidStart: 385_000,
  score: 86,
} as const;

/** Jahreskaltmiete: 412 m² × 7,50 € × 12 = 37.080 € */
export const yearlyRent = dealExample.area * dealExample.rentPerSqm * 12;

/** Echte Ansichten der App, aufgenommen mit erfundenen Beispieldaten (public/app). */
export const appViews = [
  { id: "deal-radar", tab: "Deal-Radar", text: "Durchsucht Zwangsversteigerungen nach Ihren Suchfiltern und bewertet die Treffer mit KI.", alt: "Deal-Radar mit Suchfilter und drei bewerteten Objekten" },
  { id: "bieter-board", tab: "Bieter-Board", text: "Rechnet aus Miete, Zielrendite und Nebenkosten Ihr Bietlimit und den Geldbedarf bei Zuschlag.", alt: "Bieter-Board mit Bietlimit und Geldbedarf für eine Zwangsversteigerung" },
  { id: "kalender", tab: "Kalender", text: "Versteigerung, Besichtigung, Bank und Notar an einem Ort, auf Wunsch auch im Google-Kalender.", alt: "Monatskalender mit Versteigerungen, Besichtigungen und Notarterminen" },
  { id: "uebersicht", tab: "Übersicht", text: "Alle beobachteten Objekte mit Pipeline-Wert und Stand der Verhandlung auf einen Blick.", alt: "Dashboard mit Pipeline-Wert und Objekten in Beobachtung" },
] as const;
