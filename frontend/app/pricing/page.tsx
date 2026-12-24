import Link from "next/link";
import { BillingStateSchema } from "@/lib/api";
import { apiGet, requireOnboardedUser } from "@/lib/api-server";
import { PricingTable } from "./IntervalToggle";

type Search = { billing?: string; laufzeit?: string };

export default async function PricingPage({ searchParams }: { searchParams?: Search }) {
  await requireOnboardedUser();
  const billing = await apiGet("/me/billing", BillingStateSchema).catch(() => ({
    plan: "FREE" as const,
    planValidUntil: null,
    hasSubscription: false,
    stripeReady: false
  }));

  const justSucceeded = searchParams?.billing === "success";
  const justCancelled = searchParams?.billing === "cancelled";

  return (
    <div className="space-y-10">
      {/* Banner nach Stripe-Redirect */}
      {justSucceeded ? (
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-5 text-emerald-900 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-semibold">Abo aktiv — willkommen.</div>
              <div className="mt-1 text-xs">
                Es kann ein paar Sekunden dauern, bis dein neuer Plan im UI ankommt
                (Stripe-Webhook). Lade die Seite einmal neu, falls die Plan-Anzeige
                noch „Free" zeigt.
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {justCancelled ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Checkout abgebrochen — kein Plan-Wechsel. Du kannst es jederzeit erneut starten.
        </div>
      ) : null}

      <header className="grid gap-x-10 gap-y-5 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <p className="eyebrow flex items-center gap-3">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
            Investor Club
          </p>
          <h1 className="mt-4 text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] font-medium leading-[0.98] tracking-[-0.045em] text-ink">
            Ein Club. Zwei&nbsp;Laufzeiten.
          </h1>
        </div>
        <div className="text-[0.9375rem] text-ink-soft lg:pb-1">
          <p>Off-Market-Inserate, KI-Bietlimit und dein Profil als Investor. Verkäufer und Vermieter inserieren kostenlos.</p>
          <p className="mt-2 text-[0.8125rem]">
            Dein Tarif: <span className="font-semibold text-ink">{billing.plan === "FREE" ? "Beobachter" : billing.plan === "INVESTOR_PRO" ? "Investor Club" : "Verkäufer Pro"}</span>
            {billing.planValidUntil ? <> · gültig bis {new Date(billing.planValidUntil).toLocaleDateString("de-DE")}</> : null}
          </p>
        </div>
      </header>

      {!billing.stripeReady ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <div className="font-semibold">Stripe ist auf dem Backend noch nicht konfiguriert.</div>
          <div className="mt-1 text-xs">
            Die Buttons unten sind sichtbar, aber starten noch keinen echten Checkout.
            Sobald die Stripe-Keys in Railway gesetzt sind und das Backend neu deployed
            ist, sind die Pläne aktivierbar. Setup-Anleitung:{" "}
            <code className="rounded bg-white border border-amber-200 px-1 py-0.5 text-[10px]">
              deploy/STRIPE-SETUP.md
            </code>
            .
          </div>
        </div>
      ) : null}

      {/* Plans */}
      <PricingTable currentPlan={billing.plan} stripeReady={billing.stripeReady} start={searchParams?.laufzeit === "jaehrlich" ? "yearly" : "monthly"} />

      {/* FAQ-Block */}
      <div className="border-t border-line pt-10">
        <h2 className="text-2xl text-ink">Häufige Fragen</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 text-[0.9375rem] md:grid-cols-2">
          <div>
            <dt className="font-semibold text-zinc-800">
              Was bringt mir Off-Market-Zugang konkret?
            </dt>
            <dd className="mt-1 text-zinc-600">
              Verkäufer können ihr Objekt diskret anbieten, ohne die Adresse zu zeigen.
              Als Mitglied filterst du gezielt nach diesen Inseraten und fragst direkt
              beim Verkäufer an.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-zinc-800">
              Wie zuverlässig ist die KI-Bietlimit-Analyse?
            </dt>
            <dd className="mt-1 text-zinc-600">
              Unser Modell nutzt Mietspiegel, Lageparameter, Energiekennwerte und
              vergleichbare Deals, um pro Objekt ein Bietlimit vorzuschlagen. Der
              Vorschlag ist datengetrieben und nachvollziehbar — du behältst die
              endgültige Entscheidung.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-zinc-800">
              Verkäufer und Vermieter — wirklich kostenlos?
            </dt>
            <dd className="mt-1 text-zinc-600">
              Ja. Unbegrenzt Inserate, kein Abo, keine versteckten Kosten. Wir
              monetarisieren ausschließlich die Investorenseite — das macht die
              Plattform für Anbieter risikofrei und für Investoren wertvoller.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-zinc-800">
              Was bedeutet das „Investor-Club-Badge"?
            </dt>
            <dd className="mt-1 text-zinc-600">
              Das Badge zeigt, dass du zahlendes Mitglied im Investor Club bist. Eine Prüfung von
              Identität oder Bonität ist damit nicht verbunden. Bonität, Trackrecord und
              Finanzierungsstatus hinterlegst du in deinem Profil, Verkäufer sehen beides
              zusammen bei deiner Anfrage.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-zinc-800">
              Wie kündige ich, falls ich es nicht brauche?
            </dt>
            <dd className="mt-1 text-zinc-600">
              In zwei Klicks über{" "}
              <Link
                href="/profile"
                className="text-indigo-600 hover:text-indigo-700 underline"
              >
                /profile
              </Link>{" "}
              im Stripe Customer Portal. Monatlich kündbar zum Periodenende, ohne
              Frist und ohne Rückfragen.
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
