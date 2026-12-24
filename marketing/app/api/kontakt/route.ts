import { NextResponse, type NextRequest } from "next/server";

/**
 * Kontaktformular → Eidos (gleicher Weg wie www.infinityeidos.com): Anfrage wird dort Lead
 * plus Benachrichtigung. Aktiv, sobald CONTACT_WEBHOOK_URL und CONTACT_WEBHOOK_SECRET im
 * Hosting gesetzt sind. Ohne sie antwortet die Route 503 und das Formular öffnet das
 * Mailprogramm des Besuchers.
 */
const antwort = (ok: boolean, status: number) => NextResponse.json({ ok }, { status, headers: { "Cache-Control": "no-store" } });

const treffer = new Map<string, { n: number; ab: number }>();
function zuViele(ip: string) {
  const jetzt = Date.now();
  const e = treffer.get(ip);
  if (!e || jetzt - e.ab > 3_600_000) {
    if (treffer.size > 5_000) treffer.clear();
    treffer.set(ip, { n: 1, ab: jetzt });
    return false;
  }
  return ++e.n > 5;
}

export async function POST(req: NextRequest) {
  const url = process.env.CONTACT_WEBHOOK_URL;
  const secret = process.env.CONTACT_WEBHOOK_SECRET;
  if (!url?.startsWith("https://") || !secret) return antwort(false, 503);

  const origin = req.headers.get("origin");
  if (origin && URL.canParse(origin) && new URL(origin).host !== req.headers.get("host")) return antwort(false, 403);
  if (zuViele((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unbekannt")) return antwort(false, 429);

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const t = (k: string, max: number) => (typeof b?.[k] === "string" ? (b[k] as string).trim().slice(0, max) : "");
  if (t("website", 10)) return antwort(true, 200); // Honeypot
  const name = t("name", 120);
  const email = t("email", 200);
  const message = t("message", 3500);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || !b?.privacy) return antwort(false, 422);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Webhook-Secret": secret },
      body: JSON.stringify({
        source: "infinityoikos.com/kontakt",
        category: "other",
        name,
        email,
        company: "Anfrage über Oikos",
        message: `[Infinity Oikos · ${t("topicLabel", 80) || "Anfrage"}]${t("phone", 60) ? ` Telefon: ${t("phone", 60)}` : ""}\n\n${message}`,
        locale: "de",
        submittedAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(9_000),
    });
    return antwort(res.ok, res.ok ? 200 : 502);
  } catch {
    return antwort(false, 502);
  }
}
