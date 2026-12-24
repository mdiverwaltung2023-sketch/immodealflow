/**
 * Schnell-Schätzung — API contract, validation and request.
 *
 * ┌─ CONNECT HERE ─────────────────────────────────────────────────────────┐
 * │ Set NEXT_PUBLIC_ESTIMATE_ENDPOINT (same variable as lib/integrations). │
 * │ POST EstimateRequest (JSON) → 200 EstimateResponse (JSON)              │
 * │ fetchEstimate() at the bottom of this file is the single entry point.  │
 * └────────────────────────────────────────────────────────────────────────┘
 */
import { computeQuickEstimate } from "./quickEstimate";
import { postTool } from "./client";
import type { ToolResult, Validation } from "./types";
import { currentYear, inRange, isNonEmptyString, isNonNegNumber, isRecord, parseNumberDE } from "./validation";

export const ESTIMATE_ENDPOINT = process.env.NEXT_PUBLIC_ESTIMATE_ENDPOINT ?? "";

export const estimateAssetTypes = [
  { value: "mehrfamilienhaus", label: "Mehrfamilienhaus" },
  { value: "eigentumswohnung", label: "Eigentumswohnung" },
  { value: "gewerbe", label: "Gewerbe" },
] as const;

export type EstimateAssetType = (typeof estimateAssetTypes)[number]["value"];

/** Request body. Identical to `EstimateInput` in lib/integrations.ts. */
export type EstimateRequest = {
  city: string; // 2–80 chars
  assetType: EstimateAssetType;
  livingArea: number; // m², 15–50 000
  yearBuilt: number; // 1800 – current year + 3
};

/** Optional supporting information line from the API, e.g. { label: "Datenstand", value: "11/2026" }. */
export type EstimateDetail = { label: string; value: string };

/**
 * Response body (raw API JSON). Backward compatible with the original
 * contract `{ low, high, perSqm? }` from lib/integrations.ts.
 */
export type EstimateResponse = {
  low: number; // lower valuation estimate, ≥ 0
  high: number; // upper valuation estimate, ≥ low
  value?: number; // estimated market value (central value), low ≤ value ≤ high
  currency?: string; // ISO 4217, default "EUR"
  perSqm?: number; // price per m², optional
  details?: EstimateDetail[]; // optional supporting valuation information (max. 6 shown)
  note?: string; // optional short disclaimer/method note from the backend
};

/** Normalised valuation used by the result component (currency always set). */
export type Valuation = {
  value: number | null;
  low: number;
  high: number;
  currency: string;
  perSqm?: number;
  details: EstimateDetail[];
  note?: string;
};

export type EstimateField = keyof EstimateRequest;

export function validateEstimate(raw: Record<string, string>): Validation<EstimateRequest, EstimateField> {
  const errors: Partial<Record<EstimateField, string>> = {};
  const city = (raw.city ?? "").trim();
  const assetType = raw.assetType as EstimateAssetType;
  const livingArea = parseNumberDE(raw.livingArea);
  const yearBuilt = parseNumberDE(raw.yearBuilt);
  const maxYear = currentYear() + 3;

  if (city.length < 2 || city.length > 80) errors.city = "Bitte geben Sie eine Stadt an.";
  if (!estimateAssetTypes.some((o) => o.value === assetType)) errors.assetType = "Bitte wählen Sie einen Asset-Typ.";
  if (!inRange(livingArea, 15, 50_000)) errors.livingArea = "Bitte eine Fläche zwischen 15 und 50.000 m² angeben.";
  if (!inRange(yearBuilt, 1800, maxYear) || !Number.isInteger(yearBuilt))
    errors.yearBuilt = `Bitte ein Baujahr zwischen 1800 und ${maxYear} angeben.`;

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { city, assetType, livingArea: livingArea!, yearBuilt: yearBuilt! } };
}

export function parseEstimateResponse(json: unknown): Valuation | null {
  if (!isRecord(json)) return null;
  const { low, high, value, currency, perSqm, details, note } = json;
  if (!isNonNegNumber(low) || !isNonNegNumber(high) || high < low) return null;
  if (value !== undefined && value !== null && (!isNonNegNumber(value) || value < low || value > high)) return null;
  if (perSqm !== undefined && perSqm !== null && !isNonNegNumber(perSqm)) return null;
  return {
    value: isNonNegNumber(value) ? value : null,
    low,
    high,
    currency: typeof currency === "string" && /^[A-Z]{3}$/.test(currency) ? currency : "EUR",
    perSqm: isNonNegNumber(perSqm) ? perSqm : undefined,
    details: Array.isArray(details)
      ? details
          .filter((d): d is EstimateDetail => isRecord(d) && isNonEmptyString(d.label) && isNonEmptyString(d.value))
          .slice(0, 6)
      : [],
    note: isNonEmptyString(note) && note.length <= 300 ? note : undefined,
  };
}

const ENGINE_TYPE = { mehrfamilienhaus: "MFH", eigentumswohnung: "ETW", gewerbe: "GEWERBE" } as const;

/** Runde Beträge: eine grobe Orientierung soll keine Scheingenauigkeit zeigen. */
const runden = (n: number) => {
  const stufe = n >= 1_000_000 ? 10_000 : n >= 100_000 ? 5_000 : 1_000;
  return Math.round(n / stufe) * stufe;
};

/**
 * Ohne eigenen Endpoint rechnet dieselbe Logik wie im bisherigen Rechner der Startseite
 * (quickEstimate.ts: Stadt-, Objekt- und Baujahr-Faktoren), direkt im Browser.
 */
export async function fetchEstimate(req: EstimateRequest, signal?: AbortSignal): Promise<ToolResult<Valuation>> {
  if (ESTIMATE_ENDPOINT) return postTool({ endpoint: ESTIMATE_ENDPOINT, body: req, parse: parseEstimateResponse, signal });
  const e = computeQuickEstimate({ city: req.city, assetType: ENGINE_TYPE[req.assetType], area: req.livingArea, yearBuilt: req.yearBuilt });
  return {
    status: "ok",
    data: {
      value: runden(e.marketValue),
      low: runden(e.marketValueLow),
      high: runden(e.marketValueHigh),
      currency: "EUR",
      perSqm: Math.round(e.marketValue / req.livingArea),
      details: [
        { label: "Erzielbare Kaltmiete", value: `${e.formatted.rentPerQm} · ${e.formatted.monthlyRent} im Monat` },
        { label: "Kaufpreis zu Jahresmiete", value: `${e.rentMultiplier.toFixed(1).replace(".", ",")}-fach` },
        { label: "Bruttorendite", value: `${e.grossYield.toFixed(1).replace(".", ",")} %` },
      ],
      note: e.cityRecognized
        ? "Gerechnet mit gerundeten Durchschnittspreisen der Stadt, Objektart und Baujahr. Lage und Zustand sind nicht berücksichtigt."
        : `Für ${req.city} liegen uns noch keine eigenen Stadtwerte vor. Gerechnet mit einem allgemeinen Durchschnitt, die Abweichung kann deutlich sein.`,
    },
  };
}
