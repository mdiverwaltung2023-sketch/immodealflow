/**
 * Verkaufsberater: verbindet das Formular mit der vorhandenen Oikos-Logik.
 *  1. Transparente Heuristik (salesAdvisor.ts, unverändert aus der App), sofort im Browser.
 *  2. KI-Bericht über api.infinityoikos.com/sales-advisor/refine (max. 5 pro Stunde und IP).
 * Fällt die KI aus, bleibt die Heuristik stehen; es wird nie etwas erfunden.
 */
import { API_URL } from "@/content/site";
import { formatEUR } from "@/lib/format";
import type { AdvisorRequest, AdvisorResponse } from "./advisor";
import { analyzeSalesStrategy, type AdvisorInput, type AdvisorOutput } from "./salesAdvisor";

const MAP = {
  objektart: { etw: "ETW", efh: "EFH", mfh: "MFH", gewerbe: "GEWERBE", grundstueck: "GRUNDSTUECK" },
  lage: { top: "TOP", gut: "GUT", mittel: "MITTEL", schwach: "SCHWACH" },
  zustand: { neu: "NEU", gepflegt: "GEPFLEGT", saniert: "SANIERUNGSBEDARF", abriss: "ABRISS" },
  belegung: { leer: "LEERSTAND", selbst: "EIGEN", vermietet: "VERMIETET" },
  anlass: { freiwillig: "FREIWILLIG", erbschaft: "ERBSCHAFT", trennung: "SCHEIDUNG", druck: "FINANZIELL", umzug: "AUSWANDERUNG" },
  zeitrahmen: { kein: "KEIN", "12": "12M", "6": "6M", "3": "3M" },
  erfahrung: { keine: "KEINE", etwas: "ETWAS", viel: "VIEL" },
} as const;

/** Liegen beide Wege höchstens so weit auseinander, ist ein Mittelweg die ehrliche Antwort. */
const HYBRID_ABSTAND = 10;

export function toEngineInput(r: AdvisorRequest): AdvisorInput {
  return {
    assetType: MAP.objektart[r.objektart],
    city: r.stadt,
    locationQuality: MAP.lage[r.lage],
    area: Number(r.flaeche),
    yearBuilt: Number(r.baujahr),
    condition: MAP.zustand[r.zustand],
    occupancy: MAP.belegung[r.belegung],
    saleReason: MAP.anlass[r.anlass],
    timePressure: MAP.zeitrahmen[r.zeitrahmen],
    experience: MAP.erfahrung[r.erfahrung],
    estimatedValue: r.wert ? Math.round(Number(r.wert)) : undefined,
  };
}

type Refined = {
  reportSelbst: string;
  reportMakler: string;
  riskFlags: string[];
  specificTips: string[];
  adjustedRecommendation: "SELBST" | "MAKLER" | "";
  adjustmentReason: string;
};

async function refine(input: AdvisorInput, out: AdvisorOutput, signal?: AbortSignal): Promise<Refined | null> {
  try {
    const res = await fetch(`${API_URL}/sales-advisor/refine`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        heuristicScores: { selbst: out.scores.SELBST, makler: out.scores.MAKLER },
        heuristicRecommendation: out.recommendation,
      }),
      signal: AbortSignal.any([AbortSignal.timeout(14_000), ...(signal ? [signal] : [])]),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as Partial<Refined>;
    return typeof j.reportSelbst === "string" && typeof j.reportMakler === "string"
      ? {
          reportSelbst: j.reportSelbst,
          reportMakler: j.reportMakler,
          riskFlags: Array.isArray(j.riskFlags) ? j.riskFlags : [],
          specificTips: Array.isArray(j.specificTips) ? j.specificTips : [],
          adjustedRecommendation: j.adjustedRecommendation ?? "",
          adjustmentReason: j.adjustmentReason ?? "",
        }
      : null;
  } catch {
    return null;
  }
}

const LOKAL = {
  selbst: "Ihre Angaben sprechen dafür, den Verkauf selbst in die Hand zu nehmen.",
  makler: "Ihre Angaben sprechen dafür, sich beim Verkauf professionell begleiten zu lassen.",
  hybrid: "Beide Wege liegen dicht beieinander. Verkaufen Sie selbst und holen Sie sich für einzelne Schritte gezielt fachliche Hilfe.",
} as const;

export async function advise(req: AdvisorRequest, signal?: AbortSignal): Promise<AdvisorResponse> {
  const input = toEngineInput(req);
  const out = analyzeSalesStrategy(input);
  const ai = await refine(input, out, signal);

  const knapp = Math.abs(out.scores.SELBST - out.scores.MAKLER) <= HYBRID_ABSTAND;
  const angepasst = !!ai?.adjustedRecommendation && ai.adjustedRecommendation !== out.recommendation;
  const weg = angepasst ? ai!.adjustedRecommendation : out.recommendation;
  const path = !angepasst && knapp ? "hybrid" : weg === "SELBST" ? "selbst" : "makler";

  const bericht = ai ? (path === "hybrid" ? LOKAL.hybrid : path === "selbst" ? ai.reportSelbst : ai.reportMakler) : LOKAL[path];
  const details = [
    { label: "Bewertung Selbstverkauf", value: `${out.scores.SELBST} von 100` },
    { label: "Bewertung Maklerverkauf", value: `${out.scores.MAKLER} von 100` },
    { label: "Übliche Dauer selbst / mit Makler", value: `${out.estimatedTimeToSale.selbst} / ${out.estimatedTimeToSale.makler}`.replaceAll("Mon", "Monate") },
    ...(path === "selbst" && out.expectedCommissionSavings
      ? [{ label: "Mögliche Provisionsersparnis (3,57 %)", value: `rund ${formatEUR(out.expectedCommissionSavings)}` }]
      : []),
  ];

  // Pro und Contra der Heuristik gelten für deren eigene Empfehlung; bei abweichendem Weg zeigen wir sie nicht.
  const passt = path !== "hybrid" && !angepasst;
  return {
    path,
    summary: bericht,
    reasons: angepasst && ai!.adjustmentReason ? [ai!.adjustmentReason] : [],
    pros: passt ? out.positiveFactors.map((f) => f.label) : undefined,
    cons: ai?.riskFlags.length ? ai.riskFlags : passt ? out.negativeFactors.map((f) => f.label) : undefined,
    nextSteps: ai?.specificTips.length ? ai.specificTips : undefined,
    details,
    scores: { selbst: out.scores.SELBST, makler: out.scores.MAKLER },
  };
}

/** Anfrage auf persönliche Begleitung: landet in Oikos unter Admin → Makler-Leads. */
export async function sendLead(
  req: AdvisorRequest,
  advice: AdvisorResponse,
  person: { firstName: string; lastName: string; email: string; phone: string; street: string; postalCode: string; city: string; ownerNote?: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const res = await fetch(`${API_URL}/sales-advisor/lead`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...toEngineInput(req),
        ...person,
        scoreSelbst: advice.scores?.selbst ?? 0,
        scoreMakler: advice.scores?.makler ?? 0,
        aiReportSummary: advice.summary?.slice(0, 4000),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return { ok: true };
    if (res.status === 429) return { ok: false, message: "Zu viele Anfragen. Bitte versuchen Sie es später erneut." };
    return { ok: false, message: "Die Anfrage konnte nicht gesendet werden. Bitte prüfen Sie Ihre Angaben." };
  } catch {
    return { ok: false, message: "Keine Verbindung. Bitte versuchen Sie es erneut." };
  }
}
