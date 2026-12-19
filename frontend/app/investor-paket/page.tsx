import Link from "next/link";
import { z } from "zod";
import { auth } from "@clerk/nextjs/server";
import { apiGet } from "@/lib/api-server";
import { PaketStart, PaketVerwalten } from "./PaketStart";

/**
 * Investor-Paket (19.12.2026): Oikos + Domos + Nous zum Festpreis.
 * Oeffentlich erreichbar – hierher fuehrt der QR-Code des Eidos-Briefs an neue
 * Immobiliengesellschaften. Bezahlt wird nur angemeldet.
 */
const PaketSchema = z.object({
  aktiv: z.boolean(),
  status: z.string().nullable(),
  gueltigBis: z.string().nullable(),
  email: z.string(),
  preis: z.string(),
  stripeReady: z.boolean()
});

type Search = { paket?: string; t?: string };

const PREIS_FALLBACK = "39 €";

const PUNKTE: { titel: string; app: string; text: string; link: string }[] = [
  {
    titel: "Finden",
    app: "Oikos",
    text: "Alle anstehenden Zwangsversteigerungen in NRW mit Verkehrswert, Termin und Bekanntmachung. Objekte merken, durchrechnen, Termin im Kalender.",
    link: "https://www.infinityoikos.com"
  },
  {
    titel: "Vermieten",
    app: "Domos",
    text: "Objekte, Mieter und Verträge, Mieteingänge zuordnen, fehlende Mieten erkennen, Nebenkostenabrechnung. Bis 10 Einheiten.",
    link: "https://app.infinitydomos.com"
  },
  {
    titel: "Buchen",
    app: "Nous Pro",
    text: "Beleg fotografieren – die KI liest aus, schlägt das Konto vor und legt ab. DATEV-Export für den Steuerberater inklusive.",
    link: "https://app.infinitynous.com"
  }
];

export default async function InvestorPaketPage({ searchParams }: { searchParams?: Search }) {
  const { userId } = await auth();
  const status = userId ? await apiGet("/me/paket", PaketSchema).catch(() => null) : null;
  const preis = status?.preis ?? PREIS_FALLBACK;
  const erfolg = searchParams?.paket === "erfolg";
  const abgebrochen = searchParams?.paket === "abgebrochen";
  // Brief-Token aus der Eidos-Kampagne: bleibt ueber Anmeldung/Registrierung erhalten und geht mit in die Buchung.
  const t = /^[A-Za-z0-9_-]{8,64}$/.test(searchParams?.t ?? "") ? (searchParams?.t as string) : "";
  const zurueck = encodeURIComponent(t ? `/investor-paket?t=${t}` : "/investor-paket");

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
      {erfolg ? (
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
          <div className="font-semibold">Danke – Ihr Investor-Paket ist gebucht.</div>
          <div className="mt-1 text-sm">
            Die Freischaltung dauert ein paar Sekunden. Melden Sie sich bei Domos und Nous mit derselben
            E-Mail-Adresse an wie hier{status?.email ? ` (${status.email})` : ""} – dann ist alles freigeschaltet.
          </div>
        </div>
      ) : null}
      {abgebrochen ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Zahlung abgebrochen – es wurde nichts gebucht.
        </div>
      ) : null}

      <div className="space-y-3 text-center">
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">Investor-Paket</div>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Finden, vermieten, buchen – ein Paket.</h1>
        <p className="mx-auto max-w-xl text-zinc-600">
          Drei Programme für Ihre Immobiliengesellschaft zum Festpreis von{" "}
          <span className="font-semibold text-zinc-900">{preis} im Monat</span>. Keine Zusatzkosten, monatlich kündbar.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {PUNKTE.map((p, i) => (
          <div key={p.app} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {i + 1} · {p.titel}
            </div>
            <div className="mt-1 text-lg font-semibold text-zinc-900">{p.app}</div>
            <p className="mt-2 text-sm text-zinc-600">{p.text}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6">
        {status?.aktiv ? (
          <div className="space-y-4 text-sm text-zinc-800">
            <div className="text-base font-semibold text-emerald-700">Ihr Investor-Paket ist aktiv.</div>
            <p>
              Domos und Nous sind für <span className="font-semibold">{status.email}</span> freigeschaltet. Melden Sie sich
              dort mit genau dieser E-Mail-Adresse an.
            </p>
            <div className="flex flex-wrap gap-3">
              {PUNKTE.slice(1).map((p) => (
                <a key={p.app} href={p.link} className="rounded-xl border border-zinc-300 bg-white px-4 py-2 font-semibold hover:bg-zinc-50">
                  {p.app} öffnen
                </a>
              ))}
              <Link href="/auctions" className="rounded-xl border border-zinc-300 bg-white px-4 py-2 font-semibold hover:bg-zinc-50">
                Versteigerungen ansehen
              </Link>
            </div>
            <PaketVerwalten />
          </div>
        ) : userId ? (
          <div className="space-y-3">
            <PaketStart label={`Investor-Paket für ${preis} im Monat buchen`} t={t || undefined} />
            <p className="text-center text-xs text-zinc-500">
              Sichere Zahlung über Stripe. Domos und Nous werden für {status?.email || "Ihre E-Mail-Adresse"} freigeschaltet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <Link
              href={`/sign-up?redirect_url=${zurueck}`}
              className="block w-full rounded-xl bg-indigo-600 px-5 py-3 text-center text-base font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Zugang anlegen und Paket buchen
            </Link>
            <p className="text-center text-sm text-zinc-600">
              Schon ein Konto?{" "}
              <Link href={`/sign-in?redirect_url=${zurueck}`} className="font-semibold text-indigo-700 underline">
                Anmelden
              </Link>
              {" · "}
              Erst ansehen?{" "}
              <Link href="/sign-up?redirect_url=/auctions" className="font-semibold text-indigo-700 underline">
                Versteigerungen kostenlos
              </Link>
            </p>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-zinc-500">
        Festpreis {preis} im Monat inkl. MwSt., monatlich kündbar. Domos bis 10 Einheiten, Nous Pro.
      </p>
    </div>
  );
}
