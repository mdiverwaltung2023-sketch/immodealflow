/**
 * Merkt sich über Registrierung und Onboarding hinweg, wohin der Besucher wollte
 * (z. B. Wohnungssuche mit Filtern oder Investor Club von der Website).
 */
const KEY = "oikos_ziel";

/** Nur Pfade der eigenen App, nie fremde Adressen. */
export function sicheresZiel(z: string | null | undefined): string | null {
  return z && /^\/(?![/\\])/.test(z) && !/^\/(sign-in|sign-up|onboarding)\b/.test(z) ? z : null;
}

export function merkeZiel(z: string | null) {
  const ok = sicheresZiel(z);
  if (!ok) return;
  try { window.sessionStorage.setItem(KEY, ok); } catch { /* gesperrt */ }
}

export function holeZiel(): string | null {
  try {
    const z = sicheresZiel(window.sessionStorage.getItem(KEY));
    window.sessionStorage.removeItem(KEY);
    return z;
  } catch {
    return null;
  }
}
