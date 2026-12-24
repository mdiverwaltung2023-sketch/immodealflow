/**
 * Wohnung finden — API contract, validation and request.
 *
 * ┌─ CONNECT HERE ─────────────────────────────────────────────────────────┐
 * │ Set NEXT_PUBLIC_RENTAL_SEARCH_ENDPOINT.                                │
 * │ POST RentalSearchRequest (JSON) → 200 RentalSearchResponse (JSON)      │
 * │ Without endpoint: labelled DESIGN PREVIEW (lib/tools/rentalDemo.ts),   │
 * │ or — with NEXT_PUBLIC_RENTAL_SEARCH_FALLBACK=redirect — the previous   │
 * │ behaviour: straight to the free registration (rentalSignUpUrl).        │
 * └────────────────────────────────────────────────────────────────────────┘
 */
import { signUpWithRedirect } from "@/lib/links";
import { postTool, withoutEndpoint } from "./client";
import type { ToolResult, Validation } from "./types";
import { inRange, isNonEmptyString, isNonNegNumber, isRecord, parseNumberDE, safeHref } from "./validation";

export const RENTAL_SEARCH_ENDPOINT = process.env.NEXT_PUBLIC_RENTAL_SEARCH_ENDPOINT ?? "";

/**
 * What happens on submit while NO endpoint is configured:
 *   "preview"  (default) — expand the labelled design preview (local prototype)
 *   "redirect" — previous behaviour: go straight to /sign-up with the filters
 *               (use this if production must require registration before any results)
 */
export const RENTAL_SEARCH_FALLBACK: "preview" | "redirect" =
  process.env.NEXT_PUBLIC_RENTAL_SEARCH_FALLBACK === "preview" ? "preview" : "redirect";

export const minRoomOptions = [
  { value: "", label: "Beliebig" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "2.5", label: "2,5" },
  { value: "3", label: "3" },
  { value: "4", label: "4+" },
] as const;

export type RentalSearchRequest = {
  city: string; // 2–80 chars
  maxColdRent: number | null; // € Kaltmiete, 100–20 000, null = no limit
  minRooms: number | null; // 1 | 2 | 2.5 | 3 | 4, null = any
  furnished: boolean; // true = only furnished
  petsAllowed: boolean; // true = only pets allowed
};

/** One listing. The platform anonymises addresses — never return street/house number. */
export type RentalListing = {
  id: string;
  title: string;
  city: string;
  district?: string;
  coldRent: number; // €/month
  rooms: number;
  livingArea: number; // m²
  availableFrom?: string; // ISO date YYYY-MM-DD
  furnished?: boolean;
  petsAllowed?: boolean;
  detailUrl?: string; // https URL or site-relative path; anything else is dropped
  photos?: RentalPhoto[]; // first photo is used as card image
};

/** Property photograph. `src` must be an https URL (served as-is, not through the image CDN). */
export type RentalPhoto = { src: string; alt?: string };

export type RentalSearchResponse = {
  listings: RentalListing[]; // first page, max. ~6 are shown
  total?: number; // total matches (for "X Treffer")
};

export type RentalField = "city" | "maxColdRent" | "minRooms";

export function validateRentalSearch(raw: Record<string, string>): Validation<RentalSearchRequest, RentalField> {
  const errors: Partial<Record<RentalField, string>> = {};
  const city = (raw.city ?? "").trim();
  const maxColdRent = parseNumberDE(raw.maxColdRent);
  const minRoomsRaw = raw.minRooms ?? "";

  if (city.length < 2 || city.length > 80) errors.city = "Bitte geben Sie eine Stadt an.";
  if (maxColdRent !== null && !inRange(maxColdRent, 100, 20_000))
    errors.maxColdRent = "Bitte eine Kaltmiete zwischen 100 und 20.000 € angeben — oder leer lassen.";
  if (!minRoomOptions.some((o) => o.value === minRoomsRaw)) errors.minRooms = "Bitte wählen Sie eine Zimmeranzahl.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      city,
      maxColdRent,
      minRooms: minRoomsRaw ? Number(minRoomsRaw) : null,
      furnished: raw.furnished === "on",
      petsAllowed: raw.petsAllowed === "on",
    },
  };
}

function parseListing(v: unknown): RentalListing | null {
  if (!isRecord(v)) return null;
  const { id, title, city, district, coldRent, rooms, livingArea, availableFrom, furnished, petsAllowed, detailUrl, photos } = v;
  if (!(isNonEmptyString(id) || typeof id === "number") || !isNonEmptyString(title) || !isNonEmptyString(city)) return null;
  if (!isNonNegNumber(coldRent) || !isNonNegNumber(rooms) || !isNonNegNumber(livingArea)) return null;
  return {
    id: String(id),
    title,
    city,
    district: isNonEmptyString(district) ? district : undefined,
    coldRent,
    rooms,
    livingArea,
    availableFrom: typeof availableFrom === "string" && /^\d{4}-\d{2}-\d{2}/.test(availableFrom) ? availableFrom : undefined,
    furnished: typeof furnished === "boolean" ? furnished : undefined,
    petsAllowed: typeof petsAllowed === "boolean" ? petsAllowed : undefined,
    detailUrl: safeHref(detailUrl),
    photos: parsePhotos(photos),
  };
}

function parsePhotos(v: unknown): RentalPhoto[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const list: RentalPhoto[] = [];
  for (const p of v.filter(isRecord)) {
    const src = safeHref(p.src);
    if (src?.startsWith("https://")) list.push({ src, alt: isNonEmptyString(p.alt) ? p.alt : undefined });
    if (list.length === 8) break;
  }
  return list.length ? list : undefined;
}

export function parseRentalSearchResponse(json: unknown): RentalSearchResponse | null {
  if (!isRecord(json) || !Array.isArray(json.listings)) return null;
  // Malformed entries are skipped rather than failing the whole result.
  const listings = json.listings.map(parseListing).filter((l): l is RentalListing => l !== null);
  return { listings, total: isNonNegNumber(json.total) ? json.total : undefined };
}

/** Sign-up link carrying the filters — identical parameters to RentalSearchForm (/mieten). */
export function rentalSignUpUrl(req: Pick<RentalSearchRequest, "city"> & Partial<RentalSearchRequest>) {
  return signUpWithRedirect("/rental-marketplace", {
    city: req.city,
    rentMax: req.maxColdRent ?? undefined,
    roomsMin: req.minRooms ?? undefined,
    furnished: req.furnished,
    petsAllowed: req.petsAllowed,
  });
}

export function fetchRentalSearch(
  req: RentalSearchRequest,
  signal?: AbortSignal,
): Promise<ToolResult<RentalSearchResponse>> {
  // No endpoint: "unconfigured" (or "sample" in demo mode). Either way the UI shows the
  // design preview from rentalDemo.ts — the result data is never built from the input.
  if (!RENTAL_SEARCH_ENDPOINT) return withoutEndpoint<RentalSearchResponse>({ listings: [] }, signal);
  return postTool({ endpoint: RENTAL_SEARCH_ENDPOINT, body: req, parse: parseRentalSearchResponse, signal });
}
