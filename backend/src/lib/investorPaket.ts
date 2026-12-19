/**
 * Investor-Paket (Marco 19.12.2026): Oikos + Domos + Nous zum Festpreis.
 *
 * Bezahlt wird hier in Oikos (Stripe-Konto "Infinity Eidos", wie Domos und Nous).
 * Domos und Nous hoeren auf demselben Stripe-Konto mit und schalten ihre Programme
 * selbst frei, sobald ein Abo mit metadata.kind = "investor_paket" aktiv ist –
 * zugeordnet ueber die E-Mail-Adresse, die Oikos ins Abo schreibt (Clerk-Adresse
 * des Kaeufers). Es fliessen keine Nutzerdaten zwischen den Apps, nur "Paket aktiv
 * fuer diese E-Mail bis Datum X".
 *
 * Den Preis legt der erste Checkout selbst in Stripe an (lookup_key), damit niemand
 * im Dashboard klicken muss. Preis aendern: Railway-Variable INVESTOR_PAKET_PREIS_CENT
 * (Standard 3900 = 39 EUR brutto im Monat). Bei neuem Betrag wird ein neuer Preis
 * angelegt und der lookup_key umgehaengt; laufende Abos behalten ihren alten Preis.
 */
import type Stripe from "stripe";

export const PAKET_KIND = "investor_paket";
export const PAKET_LOOKUP_KEY = "oikos_investor_paket_m";

export function paketPreisCent(): number {
  const n = Number(process.env.INVESTOR_PAKET_PREIS_CENT ?? "3900");
  return Number.isFinite(n) && n >= 100 ? Math.round(n) : 3900;
}

export function paketPreisText(): string {
  const cent = paketPreisCent();
  const euro = cent / 100;
  return (Number.isInteger(euro) ? String(euro) : euro.toFixed(2).replace(".", ",")) + " €";
}

/** Aktive Stati, in denen das Paket gilt (past_due: Zahlung haengt, Stripe versucht es noch). */
export function paketAktivStatus(status: string | null | undefined): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

/** Preis-ID des Pakets; legt Produkt + Preis bei Bedarf an. */
export async function paketPreisId(stripe: Stripe): Promise<string> {
  const soll = paketPreisCent();
  const vorhanden = await stripe.prices.list({ lookup_keys: [PAKET_LOOKUP_KEY], active: true, limit: 1 });
  const p = vorhanden.data[0];
  if (p && p.unit_amount === soll && p.currency === "eur") return p.id;

  let produktId = typeof p?.product === "string" ? p.product : p?.product?.id;
  if (!produktId) {
    const produkt = await stripe.products.create({
      name: "Oikos · Investor-Paket",
      description: "Oikos + Domos (bis 10 Einheiten) + Nous Pro – Festpreis, monatlich kündbar",
      metadata: { app: "oikos", kind: PAKET_KIND }
    });
    produktId = produkt.id;
  }
  const neu = await stripe.prices.create({
    product: produktId,
    currency: "eur",
    unit_amount: soll,
    tax_behavior: "inclusive",
    recurring: { interval: "month" },
    lookup_key: PAKET_LOOKUP_KEY,
    transfer_lookup_key: true,
    metadata: { app: "oikos", kind: PAKET_KIND }
  });
  return neu.id;
}

/** Periodenende aus dem Abo (neuere API: am Item). */
export function paketPeriodenEnde(sub: Stripe.Subscription): Date | null {
  const item = sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined;
  const ende = (sub as unknown as { current_period_end?: number }).current_period_end ?? item?.current_period_end;
  return ende ? new Date(ende * 1000) : null;
}
