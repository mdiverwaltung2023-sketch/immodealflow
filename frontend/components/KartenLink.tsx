// Kleiner Link "Karte" hinter einer Adresse: oeffnet Google Maps mit der Adresse in neuem Tab.
// Ohne API-Schluessel, ohne Kosten (oeffentliche Such-URL von Google Maps).

export function kartenUrl(adresse: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`;
}

export function KartenLink({ adresse, className = "" }: { adresse: string | null | undefined; className?: string }) {
  if (!adresse || !/\d{5}|[A-Za-zÄÖÜäöüß]{3}/.test(adresse)) return null;
  return (
    <a
      href={kartenUrl(adresse)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      title="Lage auf der Karte ansehen (Google Maps)"
      className={`inline-flex shrink-0 items-center gap-0.5 text-indigo-600 hover:underline ${className}`}
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      Karte
    </a>
  );
}
