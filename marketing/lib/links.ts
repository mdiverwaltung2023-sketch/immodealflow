/**
 * Links von der Website (www) in die App (app.infinityoikos.com).
 * Eingaben der Besucher wandern als Ziel mit durch die Registrierung.
 */
import { appLinks } from "@/content/site";

type Params = Record<string, string | number | boolean | undefined>;

/** Registrierung in der App; danach geht es mit den Eingaben auf `path` weiter. */
export function signUpWithRedirect(path: string, params: Params = {}) {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== false) query.set(k, v === true ? "1" : String(v));
  }
  const ziel = `${path}${query.size ? `?${query}` : ""}`;
  return `${appLinks.signUp}?${new URLSearchParams({ redirect_url: ziel })}`;
}
