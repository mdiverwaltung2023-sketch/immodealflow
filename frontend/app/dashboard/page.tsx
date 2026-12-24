import Link from "next/link";
import { z } from "zod";
import {
  PropertyListItemSchema,
  ListingSchema,
  MarketplaceListingSchema,
  RatingSummarySchema,
  SaleProcessListItemSchema,
  InquiryReceivedSchema
} from "@/lib/api";
import { Pfeil } from "@/components/Kacheln";
import { apiGet, requireOnboardedUser } from "@/lib/api-server";
import { ClaimLegacyBanner } from "./ClaimLegacyBanner";
import { DashboardSwitcher } from "./DashboardSwitcher";

const PropertiesSchema = z.array(PropertyListItemSchema);
const MyListingsSchema = z.array(ListingSchema);
const MarketplaceListingWithRatingSchema = MarketplaceListingSchema.extend({
  sellerRating: RatingSummarySchema.optional()
});
const MarketplaceSchema = z.array(MarketplaceListingWithRatingSchema);
const SaleProcessesSchema = z.array(SaleProcessListItemSchema);
const InquiriesReceivedSchema = z.array(InquiryReceivedSchema);

export default async function DashboardPage() {
  const me = await requireOnboardedUser();

  // Alle Datenquellen parallel — jede mit eigenem Fallback, damit ein
  // 404 oder Fehler nicht die ganze Seite kippt. Verkäufer-Daten
  // (saleProcesses, pendingInquiries) fragen wir IMMER ab, weil die
  // Switcher-Component erst Client-side entscheidet, welche View kommt
  // (Hydration-Flicker vermeiden).
  const [
    properties,
    myListings,
    marketplace,
    saleProcesses,
    pendingInquiries
  ] = await Promise.all([
    apiGet("/properties", PropertiesSchema).catch(() => []),
    apiGet("/me/listings", MyListingsSchema).catch(() => []),
    apiGet("/marketplace", MarketplaceSchema).catch(() => []),
    apiGet("/me/sale-processes?active=true", SaleProcessesSchema).catch(() => []),
    apiGet("/me/inquiries-received?status=PENDING", InquiriesReceivedSchema).catch(() => [])
  ]);

  return (
    <div className="space-y-10">
      <ClaimLegacyBanner count={me.legacyCount ?? 0} />

      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
        <div>
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
            {new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Berlin" }).format(new Date())}
          </p>
          <h1 className="mt-4 text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] font-medium leading-[0.98] tracking-[-0.045em] text-ink">
            Willkommen zurück{me.name ? `, ${me.name.split(" ")[0]}` : ""}.
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/marketplace" className="inline-flex h-11 items-center border border-line-strong px-5 text-sm font-semibold text-ink transition-colors hover:border-ink">
            Marktplatz
          </Link>
          <Link href="/listings/new" className="group inline-flex h-11 items-center gap-2.5 bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark">
            Inserat anlegen
            <Pfeil className="h-4 w-4 transition-transform duration-300 ease-premium group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </header>

      <DashboardSwitcher
        role={me.role}
        properties={properties}
        myListings={myListings}
        marketplace={marketplace}
        saleProcesses={saleProcesses}
        pendingInquiries={pendingInquiries}
      />
    </div>
  );
}
