/** Small, dependency-free validation helpers shared by the Werkzeuge tools. */

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const isNonNegNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/**
 * Parses numbers as Germans type them: "1.400" → 1400, "2,5" → 2.5,
 * "1.400,50" → 1400.5, "450000" → 450000. Returns null for empty/invalid input.
 */
export function parseNumberDE(raw: string | undefined): number | null {
  const s = (raw ?? "").trim().replace(/[\s€]|m²/g, "");
  if (!s) return null;
  let normalised = s;
  if (s.includes(",")) normalised = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) normalised = s.replace(/\./g, "");
  const n = Number(normalised);
  return Number.isFinite(n) ? n : null;
}

export const inRange = (n: number | null, min: number, max: number): n is number => n !== null && n >= min && n <= max;

/** Only allow http(s) or site-relative links from API responses (blocks javascript: etc.). */
export function safeHref(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Reads a form into a plain string map (checkboxes: "on" when checked, absent otherwise). */
export function readForm(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  new FormData(form).forEach((v, k) => {
    out[k] = typeof v === "string" ? v.trim() : "";
  });
  return out;
}

export const currentYear = () => new Date().getFullYear();
