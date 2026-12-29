import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { BrandLogo } from "@/components/BrandLogo";
import { Gesuch } from "./Gesuch";
import type { BriefAntwort } from "./typen";

/**
 * Seite hinter dem QR-Code des Briefs an Immobilienkaeufer (29.12.2026).
 * Offen sind nur fuenf Termine, darunter die drei aus dem Brief. Den ganzen Katalog gibt es nach der
 * kostenlosen Registrierung. Darunter das Gesuch, das Makler sehen duerfen (auch ohne Konto).
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Zwangsversteigerungen in NRW | Oikos", robots: { index: false, follow: false } };

const API = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.infinityoikos.com").replace(/\/+$/, "");

async function laden(t: string): Promise<BriefAntwort | null> {
  try {
    const res = await fetch(`${API}/brief/${encodeURIComponent(t || "-")}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as BriefAntwort) : null;
  } catch {
    return null;
  }
}

/** Nur, was im kostenlosen Konto wirklich enthalten ist. Off-Market, Marktplatz und Co-Investment erst nennen, wenn dort Objekte stehen. */
const NUTZEN = [
  ["Adressen und Unterlagen", "Zu jedem Termin die Bekanntmachung des Gerichts und, wenn veröffentlicht, das Gutachten."],
  ["Ihr Bietlimit", "Miete, Sanierung und Wunschrendite eingeben. Oikos rechnet aus, bis zu welchem Gebot sich das Haus lohnt und wie viel Geld Sie wann brauchen."],
  ["Suche mit KI", "Der Deal-Radar durchsucht den Katalog nach Ihren Vorgaben und bewertet die besten Treffer."],
  ["Verkaufen oder halten", "Beide Wege im Vergleich, mit Cashflow und Steuer, privat oder als GmbH."],
  ["Finanzierungsmappe und Kalender", "Unterlagen für die Bank zum Ausdrucken, und jeder beobachtete Termin steht in Ihrem Kalender."]
];

const eur = (n: number) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", day: "numeric", month: "long", year: "numeric" });

export default async function BriefPage({ searchParams }: { searchParams?: { t?: string } }) {
  const t = /^[A-Za-z0-9_-]{8,64}$/.test(searchParams?.t ?? "") ? (searchParams?.t as string) : "";
  const [{ userId }, daten] = await Promise.all([auth(), laden(t)]);
  const v = daten?.versteigerungen;
  const brief = daten?.brief ?? null;
  const ziel = brief ? `/brief/weiter?t=${t}` : "/auctions";
  const nah = !!brief && !!v?.nah;

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        <a href="https://www.infinityoikos.com" className="inline-block"><BrandLogo /></a>

        <header className="mt-10">
          <p className="eyebrow">Zwangsversteigerungen</p>
          <h1 className="mt-4 text-[clamp(2.1rem,1.4rem+3vw,3.4rem)] font-medium leading-[1.04] tracking-[-0.035em] text-ink">
            {nah ? "Diese Häuser kommen in Ihrer Nähe unter den Hammer" : "Diese Häuser kommen in NRW unter den Hammer"}
          </h1>
        </header>

        {v && v.termine.length ? (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {v.termine.map((x, i) => (
              <li key={i} className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                <div>
                  <h2 className="text-lg text-ink">{x.objektart}</h2>
                  <p className="mt-1 text-[0.9375rem] text-ink-soft">
                    {[x.plz, x.ort].filter(Boolean).join(" ")}
                    {nah && x.km ? `, ${x.km} km entfernt` : ""}
                  </p>
                  <p className="text-[0.9375rem] text-ink-soft">
                    {[x.termin ? `Termin am ${datum(x.termin)}` : "", x.amtsgericht ? `Amtsgericht ${x.amtsgericht}` : ""].filter(Boolean).join(", ")}
                  </p>
                </div>
                {x.verkehrswert ? (
                  <p className="shrink-0 text-ink sm:text-right">
                    <span className="text-xl font-semibold tabular-nums">{eur(x.verkehrswert)}</span>
                    <span className="ml-2 text-sm text-ink-soft sm:ml-0 sm:block">Verkehrswert</span>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 bg-stone p-6 text-ink">Die Termine lassen sich gerade nicht laden. Bitte versuchen Sie es in ein paar Minuten noch einmal.</p>
        )}

        <section className="mt-8 bg-stone p-6 sm:p-8">
          <h2 className="text-2xl text-ink">
            {v && v.katalog > 100 ? `Alle ${v.katalog.toLocaleString("de-DE")} Termine in Deutschland` : "Der ganze Katalog"}
          </h2>
          <p className="mt-3 text-ink-soft">Mit einem kostenlosen Konto bekommen Sie:</p>
          <ul className="mt-4 space-y-4">
            {NUTZEN.map(([titel, text]) => (
              <li key={titel}>
                <h3 className="font-semibold text-ink">{titel}</h3>
                <p className="text-[0.9375rem] text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
          <Link
            href={userId ? ziel : `/sign-up?redirect_url=${encodeURIComponent(ziel)}`}
            className="mt-6 block bg-brand px-5 py-4 text-center text-base font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            {userId ? "Ganzen Katalog öffnen" : "Kostenlos registrieren"}
          </Link>
          {!userId ? (
            <p className="mt-4 text-center text-sm text-ink-soft">
              Schon ein Konto?{" "}
              <Link href={`/sign-in?redirect_url=${encodeURIComponent(ziel)}`} className="font-semibold text-ink underline">Anmelden</Link>
            </p>
          ) : null}
        </section>

        {brief ? (
          <section className="mt-14" id="gesuch">
            <h2 className="text-3xl text-ink">Sollen Makler Ihnen passende Häuser anbieten?</h2>
            <p className="mb-6 mt-3 text-ink-soft">
              Tragen Sie ein, was {brief.firma || "Ihre Gesellschaft"} sucht. Makler mit einem passenden Mehrfamilienhaus können
              Ihnen dann direkt schreiben. Dieser Teil startet gerade, das erste Angebot kann etwas dauern.
            </p>
            <Gesuch t={t} brief={brief} />
          </section>
        ) : null}

        <footer className="mt-14 space-y-3 border-t border-line pt-6 text-sm text-ink-soft">
          <p>Angaben laut öffentlicher Terminliste der Amtsgerichte. Maßgeblich ist die Bekanntmachung des Gerichts, Termine können entfallen.</p>
          {brief ? (
            <details>
              <summary className="cursor-pointer underline">Datenschutz zu diesem Brief</summary>
              <div className="mt-3 space-y-2">
                <p>Verantwortlich: MD Baukonzept UG (haftungsbeschränkt), St.-Anton-Str. 116, 47798 Krefeld, mdbaukonzept@gmail.com.</p>
                <p>
                  Firma, Anschrift und Ansprechpartner stammen aus dem öffentlichen Handelsregister oder von Ihrer Website. Wir nutzen
                  sie für diesen Brief auf Grundlage unseres berechtigten Interesses an Direktwerbung (Art. 6 Abs. 1 lit. f DSGVO).
                  Wir speichern, dass die Seite zu Ihrem Brief geöffnet wurde.
                </p>
                <p>
                  Ihr Gesuch zeigen wir Maklern nur mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Sie können es hier jederzeit
                  ändern oder löschen. Der Werbung können Sie jederzeit widersprechen, am schnellsten mit „Keine weitere Post“. Die
                  Anschrift bleibt dann nur gespeichert, damit wir den Widerspruch beachten können.
                </p>
                <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung und Beschwerde bei einer Aufsichtsbehörde.</p>
              </div>
            </details>
          ) : null}
          <p className="flex gap-5">
            <Link href="/impressum" className="underline">Impressum</Link>
            <Link href="/datenschutz" className="underline">Datenschutz</Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
