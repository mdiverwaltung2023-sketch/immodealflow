"use client";

import Link from "next/link";
import {
  LISTING_STATUS_LABELS,
  type ListingT,
  type SaleProcessListItemT,
  type InquiryReceivedT,
  type SaleStageT
} from "@/lib/api";
import { Aktionen, HauptKennzahl, Kennzahl } from "@/components/Kacheln";
import { BuyerAccessDashboardCard } from "@/components/BuyerAccessDashboardCard";

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  }).format(n);
}

/** Die elf Prozess-Stufen, für den Überblick zu fünf Abschnitten zusammengefasst. */
const STUFEN: { label: string; stages: SaleStageT[] }[] = [
  { label: "Anfrage", stages: ["ANFRAGE_AKZEPTIERT"] },
  { label: "Besichtigung", stages: ["BESICHTIGUNG"] },
  { label: "Verhandlung", stages: ["VERHANDLUNG", "RESERVIERUNG_LOI"] },
  { label: "Notar", stages: ["NOTARENTWURF", "NOTARTERMIN", "BEURKUNDET"] },
  { label: "Übergabe", stages: ["AUFLASSUNGSVORMERKUNG", "KAUFPREISZAHLUNG", "UEBERGABE", "EIGENTUMSUMSCHREIBUNG"] }
];

/**
 * Verkäufer-Sicht des Dashboards (Phase J5):
 * Aktive Inserate, offene PENDING-Anfragen, laufende Verkaufsprozesse
 * pro Stage, Quick-Actions auf "Inserat anlegen", "Anfragen", "Verkäufe".
 * Investor-spezifische Items (Pipeline-Wert, ZVG-Tile, Verhandlung-Counts
 * von Watchlist) sind ausgeblendet.
 */
export function SellerView({
  myListings,
  saleProcesses,
  pendingInquiries
}: {
  myListings: ListingT[];
  saleProcesses: SaleProcessListItemT[];
  pendingInquiries: InquiryReceivedT[];
}) {
  const activeListings = myListings.filter((l) => l.status === "ACTIVE");
  const draftListings = myListings.filter((l) => l.status === "DRAFT");
  const inNegotiation = myListings.filter((l) => l.status === "IN_NEGOTIATION");
  const sold = myListings.filter((l) => l.status === "SOLD");

  const activeProcesses = saleProcesses.filter(
    (p) => p.currentStage !== "ABGESCHLOSSEN" && p.currentStage !== "ABGEBROCHEN"
  );

  // Wert der aktiven Verkaufs-Pipeline (vereinbarter Preis, sonst Listing-Preis)
  const pipelineValue = activeProcesses.reduce(
    (s, p) => s + (p.agreedPrice ?? p.listing.askingPrice ?? 0),
    0
  );

  // Stage-Verteilung
  const stageCounts: Partial<Record<SaleStageT, number>> = {};
  activeProcesses.forEach((p) => {
    stageCounts[p.currentStage] = (stageCounts[p.currentStage] ?? 0) + 1;
  });

  // Letzte 6 eigene Inserate als Tiles
  const tileListings = [...myListings]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 6);

  return (
    <div className="space-y-12">
      <div className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <HauptKennzahl
            label="Laufende Verkäufe"
            wert={pipelineValue > 0 ? eur(pipelineValue) : "0 €"}
            hinweis={activeProcesses.length === 1 ? "1 Verkauf in Abwicklung" : `${activeProcesses.length} Verkäufe in Abwicklung`}
            stufen={STUFEN.map((s) => ({
              label: s.label,
              anzahl: s.stages.reduce((n, x) => n + (stageCounts[x] ?? 0), 0)
            }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Kennzahl dunkel href="#anfragen" label="Offene Anfragen" wert={pendingInquiries.length.toString()} hinweis="warten auf deine Antwort" />
            <Kennzahl href="/listings" label="Aktive Inserate" wert={activeListings.length.toString()} hinweis={`${draftListings.length} Entwurf · ${inNegotiation.length} in Verhandlung · ${sold.length} verkauft`} />
          </div>
        </div>
        <Aktionen
          punkte={[
            { href: "/listings/new", titel: "Neues Inserat", text: "Immobilie anbieten" },
            { href: "/sales", titel: "Verkaufsabwicklung", text: "Vom Angebot bis zum Notar" },
            { href: "/offmarket", titel: "Off-Market", text: "Diskret an Investoren" },
            { href: "/freigaben", titel: "Freigaben", text: "Unterlagen für Interessenten" }
          ]}
        />
      </div>

      {/* Offene Anfragen */}
      <div id="anfragen" className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div className="text-2xl text-ink">
            Offene Anfragen ({pendingInquiries.length})
          </div>
          <Link
            href="/listings"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Inserate öffnen →
          </Link>
        </div>
        {pendingInquiries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5 text-center text-sm text-zinc-500">
            Aktuell keine unbeantworteten Anfragen.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
            {pendingInquiries.slice(0, 6).map((inq) => (
              <li key={inq.id} className="px-4 py-3">
                <Link
                  href={`/listings/${inq.listingId}/inquiries`}
                  className="block hover:text-indigo-700"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-sm font-medium text-zinc-900">
                      {inq.listing.title}{" "}
                      <span className="text-xs text-zinc-500">
                        · {inq.listing.city}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400">
                      {new Date(inq.createdAt).toLocaleDateString("de-DE")}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-zinc-600 line-clamp-2">
                    {inq.message}
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    von {inq.investor.name ?? "Investor"}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Eigene Inserate als Mini-Tiles */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div className="text-2xl text-ink">Meine Inserate</div>
          <Link
            href="/listings"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Alle ansehen →
          </Link>
        </div>
        {tileListings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5 text-center text-sm text-zinc-500">
            Noch keine Inserate.{" "}
            <Link
              href="/listings/new"
              className="font-medium text-indigo-600 hover:text-indigo-700"
            >
              Erstes Inserat anlegen
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {tileListings.map((l) => (
              <Link
                key={l.id}
                href={`/listings/${l.id}/edit`}
                className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-zinc-300"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-sm font-semibold text-zinc-900 line-clamp-1">
                    {l.title}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      l.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700"
                        : l.status === "DRAFT"
                          ? "bg-zinc-100 text-zinc-700"
                          : l.status === "IN_NEGOTIATION"
                            ? "bg-amber-50 text-amber-800"
                            : l.status === "SOLD"
                              ? "bg-indigo-100 text-indigo-800"
                              : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {LISTING_STATUS_LABELS[l.status]}
                  </span>
                </div>
                <div className="mt-1 text-xs text-zinc-500">{l.city}</div>
                <div className="mt-2 text-base font-bold tabular-nums text-zinc-900">
                  {eur(l.askingPrice)}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Phase M4 — Aktive Dokumenten-Freigaben */}
      <BuyerAccessDashboardCard />
    </div>
  );
}
