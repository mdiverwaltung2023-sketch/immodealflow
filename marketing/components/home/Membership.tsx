import { Check } from "lucide-react";
import { appLinks, pricing } from "@/content/site";
import { ButtonLink } from "@/components/ui/Button";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";

export const clubFeatures = [
  "Zugang zu Off-Market-Inseraten",
  "KI-Bietlimit pro Objekt",
  "Volle KI-Analyse: Mietspiegel, Lage, Energiestatus, Off-Market-Vergleiche",
  "Verifiziert-Badge für Ihr Investorenprofil",
  "Verkaufs-Tools: KI-Preisstrategie, Exposé-Generator, Käufer-Bonitäts-Check",
];

/** Investor Club plans — monthly / yearly. Prices from the current website. */
export function PlanCards({ tone = "light" }: { tone?: "light" | "stone" }) {
  const card = tone === "stone" ? "bg-stone" : "bg-paper";
  return (
    <RevealGroup className="grid gap-6 md:grid-cols-2" step={0.12}>
      <RevealItem as="article" className={`flex flex-col border border-line p-7 md:p-10 ${card}`}>
        <p className="eyebrow">Monatlich</p>
        <p className="mt-6 flex items-baseline gap-3">
          <span className="text-[clamp(3rem,2.4rem+2vw,4.5rem)] font-medium leading-none tracking-[-0.05em]">{pricing.monthly.price}</span>
          <span className="text-ink-soft">{pricing.monthly.period}</span>
        </p>
        <p className="mt-3 text-ink-soft">{pricing.monthly.note}</p>
        <ul className="mt-8 space-y-3 border-t border-line pt-8 text-[0.9375rem]">
          {clubFeatures.map((f) => (
            <li key={f} className="flex gap-3">
              <Check aria-hidden className="mt-1 size-4 shrink-0" strokeWidth={1.6} />
              {f}
            </li>
          ))}
        </ul>
        <ButtonLink href={appLinks.signUp} variant="secondary" className="mt-10 self-start">
          Monatlich starten
        </ButtonLink>
      </RevealItem>

      <RevealItem as="article" className="relative flex flex-col bg-ink p-7 text-paper md:p-10">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow !text-night-soft">Jährlich</p>
          <span className="rounded-xs border border-white/25 px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em]">
            {pricing.yearly.note}
          </span>
        </div>
        <p className="mt-6 flex items-baseline gap-3">
          <span className="text-[clamp(3rem,2.4rem+2vw,4.5rem)] font-medium leading-none tracking-[-0.05em]">{pricing.yearly.price}</span>
          <span className="text-night-soft">{pricing.yearly.period}</span>
        </p>
        <p className="mt-3 text-night-soft">Alle Leistungen des Investor Club</p>
        <ul className="mt-8 space-y-3 border-t border-white/15 pt-8 text-[0.9375rem]">
          {clubFeatures.map((f) => (
            <li key={f} className="flex gap-3">
              <Check aria-hidden className="mt-1 size-4 shrink-0" strokeWidth={1.6} />
              {f}
            </li>
          ))}
        </ul>
        <ButtonLink href={appLinks.signUp} variant="light" className="mt-10 self-start">
          Jetzt Mitglied werden
        </ButtonLink>
      </RevealItem>
    </RevealGroup>
  );
}
