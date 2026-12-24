/**
 * Verkaufsberater — API contract, validation and request.
 *
 * ┌─ CONNECT HERE ─────────────────────────────────────────────────────────┐
 * │ Set NEXT_PUBLIC_ADVISOR_ENDPOINT (same variable as lib/integrations,   │
 * │ also used by the /verkaufen page form).                                │
 * │ POST AdvisorRequest (JSON) → 200 AdvisorResponse (JSON)                │
 * └────────────────────────────────────────────────────────────────────────┘
 *
 * Field names and option values mirror components/forms/AdvisorForm.tsx
 * (/verkaufen) exactly, and values are sent as strings like that form does,
 * so ONE endpoint serves both forms.
 */
import { advise } from "./advisorEngine";
import { postTool } from "./client";
import type { ToolResult, Validation } from "./types";
import { currentYear, inRange, isNonEmptyString, isRecord, parseNumberDE } from "./validation";

export const ADVISOR_ENDPOINT = process.env.NEXT_PUBLIC_ADVISOR_ENDPOINT ?? "";

type Opt = { value: string; label: string };
export const advisorSelects = {
  objektart: { label: "Objektart", options: [
    { value: "etw", label: "Eigentumswohnung" }, { value: "efh", label: "Einfamilienhaus" },
    { value: "mfh", label: "Mehrfamilienhaus" }, { value: "gewerbe", label: "Gewerbe" }, { value: "grundstueck", label: "Grundstück" } ] },
  lage: { label: "Lage-Qualität", options: [
    { value: "top", label: "Top-Lage (1A, City)" }, { value: "gut", label: "Gute Lage (Stadt, gefragt)" },
    { value: "mittel", label: "Mittlere Lage (Speckgürtel)" }, { value: "schwach", label: "Strukturschwache Lage" } ] },
  zustand: { label: "Zustand", options: [
    { value: "neu", label: "Neu / kernsaniert" }, { value: "gepflegt", label: "Gepflegt, gut erhalten" },
    { value: "saniert", label: "Sanierungsbedürftig" }, { value: "abriss", label: "Abriss / Substanz problematisch" } ] },
  belegung: { label: "Belegung", options: [
    { value: "leer", label: "Leerstehend" }, { value: "selbst", label: "Selbst genutzt" }, { value: "vermietet", label: "Vermietet" } ] },
  anlass: { label: "Verkaufsanlass", options: [
    { value: "freiwillig", label: "Freiwillig / Optimierung" }, { value: "erbschaft", label: "Erbschaft" },
    { value: "trennung", label: "Trennung / Scheidung" }, { value: "druck", label: "Finanzieller Druck" }, { value: "umzug", label: "Umzug / Auswanderung" } ] },
  zeitrahmen: { label: "Zeitrahmen", options: [
    { value: "kein", label: "Kein Zeitdruck" }, { value: "12", label: "12 Monate" }, { value: "6", label: "6 Monate" }, { value: "3", label: "3 Monate (eilig)" } ] },
  erfahrung: { label: "Eigene Verkaufserfahrung", options: [
    { value: "keine", label: "Keine Erfahrung" }, { value: "etwas", label: "Etwas Erfahrung" }, { value: "viel", label: "Viel Erfahrung (Profi)" } ] },
} as const satisfies Record<string, { label: string; options: readonly Opt[] }>;

export type AdvisorSelectName = keyof typeof advisorSelects;
export type AdvisorField = AdvisorSelectName | "stadt" | "flaeche" | "baujahr" | "wert";

/** Request body — all values are strings (compatible with the /verkaufen form). */
export type AdvisorRequest = {
  [K in AdvisorSelectName]: (typeof advisorSelects)[K]["options"][number]["value"];
} & {
  stadt: string; // 2–80 chars
  flaeche: string; // m², numeric string, 10–100 000
  baujahr: string; // numeric string, 1800 – current year + 3
  wert?: string; // optional, € numeric string ≥ 1 000
};

export type AdvisorPath = "selbst" | "hybrid" | "makler";
export const advisorPathLabel: Record<AdvisorPath, string> = {
  selbst: "Selbstvermarktung",
  hybrid: "Hybrid",
  makler: "Makler empfohlen",
};

/** Optional supporting information line, e.g. { label: "Datenbasis", value: "…" }. */
export type AdvisorDetail = { label: string; value: string };

/**
 * Response body. `path` + `reasons` is the existing contract (lib/integrations,
 * also read by the /verkaufen form). Everything else is OPTIONAL and only used
 * by the homepage result (components/home/tools/advisor/AdvisorResult.tsx).
 */
export type AdvisorResponse = {
  path: AdvisorPath; // recommended selling method
  reasons: string[]; // existing contract: short reasons
  summary?: string; // recommendation explanation (1–3 sentences)
  pros?: string[]; // advantages for this property
  cons?: string[]; // considerations for this property
  nextSteps?: string[]; // suggested next steps (ordered)
  nextStep?: string; // single next step (earlier draft field, still accepted)
  details?: AdvisorDetail[]; // optional supporting information
  scores?: { selbst: number; makler: number }; // Heuristik, wird mit einer Anfrage übermittelt
};

export function validateAdvisor(raw: Record<string, string>): Validation<AdvisorRequest, AdvisorField> {
  const errors: Partial<Record<AdvisorField, string>> = {};
  const stadt = (raw.stadt ?? "").trim();
  const flaeche = parseNumberDE(raw.flaeche);
  const baujahr = parseNumberDE(raw.baujahr);
  const wert = parseNumberDE(raw.wert);
  const maxYear = currentYear() + 3;

  for (const name of Object.keys(advisorSelects) as AdvisorSelectName[]) {
    if (!advisorSelects[name].options.some((o) => o.value === raw[name])) errors[name] = "Bitte auswählen.";
  }
  if (stadt.length < 2 || stadt.length > 80) errors.stadt = "Bitte geben Sie eine Stadt an.";
  if (!inRange(flaeche, 10, 100_000)) errors.flaeche = "Bitte eine Fläche zwischen 10 und 100.000 m² angeben.";
  if (!inRange(baujahr, 1800, maxYear) || !Number.isInteger(baujahr))
    errors.baujahr = `Bitte ein Baujahr zwischen 1800 und ${maxYear} angeben.`;
  if (raw.wert && !inRange(wert, 1_000, 1_000_000_000)) errors.wert = "Bitte einen Betrag ab 1.000 € angeben — oder leer lassen.";

  if (Object.keys(errors).length) return { ok: false, errors };
  const data = {
    objektart: raw.objektart, lage: raw.lage, zustand: raw.zustand, belegung: raw.belegung,
    anlass: raw.anlass, zeitrahmen: raw.zeitrahmen, erfahrung: raw.erfahrung,
    stadt, flaeche: String(flaeche), baujahr: String(baujahr),
    ...(wert !== null ? { wert: String(wert) } : {}),
  } as AdvisorRequest;
  return { ok: true, data };
}

const stringList = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter(isNonEmptyString).slice(0, 8) : undefined;

export function parseAdvisorResponse(json: unknown): AdvisorResponse | null {
  if (!isRecord(json)) return null;
  const { path, reasons, summary, pros, cons, nextSteps, nextStep, details } = json;
  if (path !== "selbst" && path !== "hybrid" && path !== "makler") return null;
  const steps = stringList(nextSteps) ?? (isNonEmptyString(nextStep) ? [nextStep] : undefined);
  return {
    path,
    reasons: stringList(reasons) ?? [],
    summary: isNonEmptyString(summary) && summary.length <= 600 ? summary : undefined,
    pros: stringList(pros),
    cons: stringList(cons),
    nextSteps: steps,
    details: Array.isArray(details)
      ? details
          .filter((d): d is AdvisorDetail => isRecord(d) && isNonEmptyString(d.label) && isNonEmptyString(d.value))
          .slice(0, 6)
      : undefined,
  };
}

/** Eigener Endpoint, falls gesetzt; sonst Heuristik der App plus KI-Bericht (advisorEngine.ts). */
export async function fetchAdvice(req: AdvisorRequest, signal?: AbortSignal): Promise<ToolResult<AdvisorResponse>> {
  if (ADVISOR_ENDPOINT) return postTool({ endpoint: ADVISOR_ENDPOINT, body: req, parse: parseAdvisorResponse, signal });
  return { status: "ok", data: await advise(req, signal) };
}
