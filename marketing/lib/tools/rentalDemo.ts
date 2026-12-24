/**
 * DESIGN-PREVIEW DATA for the "Wohnung finden" result.
 *
 * Three fictional example flats — NOT available for rent, NOT matched to the
 * user's search, no addresses, landlords or availability dates. Shown only
 * while no rental search API is configured, always labelled "BEISPIELOBJEKT"
 * with the notice below. Remove once NEXT_PUBLIC_RENTAL_SEARCH_ENDPOINT is live.
 */
import type { ImageKey } from "@/content/images";

export type DemoListing = {
  id: string;
  title: string;
  coldRent: number; // example €/month
  livingArea: number; // m²
  rooms: number;
  image: ImageKey; // licensed editorial photo from content/images.ts
};

export const DEMO_LISTINGS: readonly DemoListing[] = [
  { id: "beispiel-01", title: "Modernes Wohnen", coldRent: 1_150, livingArea: 78, rooms: 3, image: "rentalDemoModern" },
  { id: "beispiel-02", title: "Charmanter Altbau", coldRent: 980, livingArea: 65, rooms: 2, image: "rentalDemoAltbau" },
  { id: "beispiel-03", title: "Zeitloses Wohnen", coldRent: 1_290, livingArea: 92, rooms: 4, image: "rentalDemoContemporary" },
];

export const RENTAL_DEMO_NOTICE =
  "Die dargestellten Wohnungen sind illustrative Beispiele und keine tatsächlich verfügbaren Mietobjekte.";
