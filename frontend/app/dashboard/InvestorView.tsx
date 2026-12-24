"use client";

import Link from "next/link";
import { Abschnitt, Aktionen, HauptKennzahl, Kennzahl, Leer, MehrLink } from "@/components/Kacheln";
import { ListingCard } from "@/components/ListingCard";
import type {
  DealStatus,
  ListingStatusT,
  MarketplaceListingT,
  PropertyListItemT,
  RatingSummaryT,
  ListingT
} from "@/lib/api";

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(n);
}

/**
 * Investor-Sicht des Dashboards:
 * Pipeline-Wert (eigene Watchlist), eigene Listings KPIs, Quick-Actions
 * inkl. ZVG-Import, Mini-Counts NEGOTIATING/LOI/NOTAR/CLOSED, Marketplace-Tiles.
 */
export function InvestorView({
  properties,
  myListings,
  marketplace
}: {
  properties: PropertyListItemT[];
  myListings: ListingT[];
  marketplace: (MarketplaceListingT & { sellerRating?: RatingSummaryT | null })[];
}) {
  const pipelineValue = properties.reduce((s, p) => s + (p.price ?? 0), 0);
  const activeListings = myListings.filter((l) => l.status === "ACTIVE").length;
  const inNegotiation = myListings.filter((l) => l.status === "IN_NEGOTIATION").length;

  const dealStatusCounts: Record<DealStatus, number> = {
    WATCHING: 0, INQUIRED: 0, NEGOTIATING: 0, LOI: 0, NOTAR: 0, CLOSED: 0, REJECTED: 0
  };
  properties.forEach((p) => { dealStatusCounts[p.status]++; });

  const listingStatusCounts: Record<ListingStatusT, number> = {
    DRAFT: 0, ACTIVE: 0, IN_NEGOTIATION: 0, SOLD: 0, ARCHIVED: 0
  };
  myListings.forEach((l) => { listingStatusCounts[l.status]++; });

  const tiles = marketplace.slice(0, 6);

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <HauptKennzahl
            label="Pipeline-Wert"
            wert={pipelineValue > 0 ? eur(pipelineValue) : "0 €"}
            hinweis={properties.length === 1 ? "1 Objekt in Beobachtung" : `${properties.length} Objekte in Beobachtung`}
            stufen={[
              { label: "Beobachtet", anzahl: dealStatusCounts.WATCHING },
              { label: "Angefragt", anzahl: dealStatusCounts.INQUIRED },
              { label: "Verhandlung", anzahl: dealStatusCounts.NEGOTIATING },
              { label: "LOI", anzahl: dealStatusCounts.LOI },
              { label: "Notar", anzahl: dealStatusCounts.NOTAR },
              { label: "Gekauft", anzahl: dealStatusCounts.CLOSED }
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Kennzahl dunkel href="/marketplace" label="Marktplatz" wert={marketplace.length.toString()} hinweis={marketplace.length === 1 ? "Inserat online" : "Inserate online"} />
            <Kennzahl href="/listings" label="Eigene Inserate" wert={activeListings.toString()} hinweis={`aktiv · ${listingStatusCounts.DRAFT} Entwurf · ${inNegotiation} in Verhandlung · ${listingStatusCounts.SOLD} verkauft`} />
          </div>
        </div>
        <Aktionen
          punkte={[
            { href: "/deal-radar", titel: "Deal-Radar", text: "Angebote bewerten lassen" },
            { href: "/auctions", titel: "Versteigerungen", text: "Termine, täglich abgeglichen" },
            { href: "/new", titel: "Objekt beobachten", text: "Selbst anlegen oder per Bookmarklet" },
            { href: "/inquiries", titel: "Meine Anfragen", text: "Antworten der Verkäufer" }
          ]}
        />
      </div>

      <section className="space-y-6">
        <Abschnitt nr="01" name="Marktplatz" titel="Aktuelle Inserate" rechts={tiles.length ? <MehrLink href="/marketplace">Alle ansehen</MehrLink> : null} />
        {tiles.length === 0 ? (
          <Leer>
            Noch keine aktiven Inserate.{" "}
            <Link href="/listings/new" className="font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">Das erste anlegen</Link>
          </Leer>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {tiles.map((l) => <ListingCard key={l.id} listing={l} compact />)}
          </div>
        )}
      </section>
    </div>
  );
}
