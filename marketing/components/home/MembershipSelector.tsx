"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { pricing } from "@/content/site";
import { signUpWithRedirect } from "@/lib/links";
import { formatNumberDE } from "@/lib/format";
import { ease } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";

/**
 * Homepage-only "08 — Mitgliedschaft" membership selector.
 * The /pricing page keeps using <PlanCards> (components/home/Membership.tsx)
 * with the complete benefit descriptions; this component only shows concise labels.
 *
 * Both plan states are always rendered and stacked in the same grid cell
 * (inactive one: opacity 0 + aria-hidden). The container therefore always has
 * the size of the larger state and never resizes or jumps when switching.
 */

type Plan = "monthly" | "yearly";

// Derived from the existing plan data (content/site.ts) — no new prices.
const monthlyValue = parseFloat(pricing.monthly.price);
const yearlyValue = parseFloat(pricing.yearly.price);
const yearlySaving = monthlyValue * 12 - yearlyValue; // 38
const yearlyPerMonth = formatNumberDE(yearlyValue / 12, 2); // 15,83

const plans: Record<Plan, { tab: string; price: string; period: string; info: string[]; cta: string }> = {
  monthly: {
    tab: "Monatlich",
    price: pricing.monthly.price,
    period: pricing.monthly.period,
    info: ["Kündbar zum Periodenende"],
    cta: "Monatlich starten",
  },
  yearly: {
    tab: "Jährlich",
    price: pricing.yearly.price,
    period: pricing.yearly.period,
    info: [`${formatNumberDE(yearlySaving)} € sparen · ${pricing.yearly.note}`, `Entspricht ${yearlyPerMonth} € pro Monat`],
    cta: "Jetzt Mitglied werden",
  },
};

const order: Plan[] = ["monthly", "yearly"];

/** Concise homepage labels. Full descriptions: clubFeatures in Membership.tsx (/pricing). */
const benefits = [
  "Zugang zu Off-Market-Inseraten",
  "KI-Bietlimit pro Objekt",
  "Umfassende KI-Immobilienanalyse",
  "Verifiziertes Investorenprofil",
  "Intelligente Verkaufs-Tools",
];

const toggleT = { duration: 0.32, ease };

/** Stacked cross-state layer: the outgoing state fades out first, then the incoming one fades in (crossfade, no overlap of text). */
function Layer({ active, children, className = "" }: { active: boolean; children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      aria-hidden={!active}
      className={`[grid-area:1/1] block ${active ? "" : "pointer-events-none select-none"} ${className}`}
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={active ? { duration: 0.3, ease, delay: 0.1 } : { duration: 0.16, ease }}
    >
      {children}
    </motion.span>
  );
}

export function MembershipSelector() {
  const [plan, setPlan] = useState<Plan>("yearly");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % order.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + order.length) % order.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = order.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setPlan(order[next]);
    tabRefs.current[next]?.focus();
  };

  const activeIndex = order.indexOf(plan);

  return (
    <>
      {/* Introduction */}
      <header className="grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <Reveal y={16}>
            <p className="eyebrow mb-[var(--label-gap)] flex items-center gap-3">
              <span className="tabular-nums">08</span>
              <span aria-hidden className="h-px w-8 bg-current opacity-50" />
              <span>Mitgliedschaft</span>
            </p>
          </Reveal>
          <Reveal y={20} delay={0.08}>
            <h2 id="club-title" className="text-section font-medium text-balance">
              Werden Sie Mitglied im Investor&nbsp;Club.
            </h2>
          </Reveal>
        </div>
        <Reveal y={16} delay={0.16}>
          <p className="text-body text-ink-soft lg:pb-1 lg:text-right">Exklusive Möglichkeiten. Fundierte Entscheidungen.</p>
        </Reveal>
      </header>

      {/* Showcase: 45 / 55 */}
      <div className="mt-[var(--heading-gap)] grid gap-10 md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] md:gap-8 lg:gap-14 xl:gap-16">
        {/* Left — pricing selector */}
        <Reveal y={20} delay={0.12} className="flex">
          <div data-club-card className="on-dark flex w-full flex-col bg-ink p-6 text-paper">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <p className="eyebrow !text-night-soft">Investor Club</p>

              <div
                role="radiogroup"
                aria-label="Abrechnungszeitraum"
                className="relative grid grid-cols-2 rounded-xs border border-white/20 p-[3px]"
              >
                <motion.span
                  aria-hidden
                  className="absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-[1px] bg-paper"
                  initial={false}
                  animate={{ x: activeIndex === 0 ? "0%" : "100%" }}
                  transition={toggleT}
                />
                {order.map((key, i) => {
                  const checked = plan === key;
                  return (
                    <button
                      key={key}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      tabIndex={checked ? 0 : -1}
                      onClick={() => setPlan(key)}
                      onKeyDown={(e) => onKey(e, i)}
                      className={`relative z-10 h-11 min-w-[6.25rem] px-4 text-[0.8125rem] font-semibold tracking-[-0.005em] transition-colors duration-300 ease-premium md:h-9 ${
                        checked ? "text-ink" : "text-night-soft hover:text-paper"
                      }`}
                    >
                      {plans[key].tab}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price + period (one layer per plan, same cell) */}
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {`${plans[plan].tab}: ${plans[plan].price} ${plans[plan].period}. ${plans[plan].info.join(". ")}.`}
            </p>
            <div className="mt-5 grid" aria-hidden>
              {order.map((key) => (
                <PriceLayerAnimated key={key} active={plan === key} plan={key} />
              ))}
            </div>

            {/* Supporting information — crossfade */}
            <div className="mt-3 grid text-[0.875rem] leading-[1.55]" aria-hidden>
              {order.map((key) => (
                <Layer key={key} active={plan === key}>
                  {plans[key].info.map((line, i) => (
                    <span key={line} className={`block ${i === 0 ? "text-paper" : "text-night-soft"}`}>
                      {line}
                    </span>
                  ))}
                </Layer>
              ))}
            </div>

            <div aria-hidden className="min-h-6 flex-1" />

            {/* CTA — destination unchanged (appLinks.signUp), only the label crossfades */}
            <Link
              href={signUpWithRedirect("/pricing", { laufzeit: plan === "yearly" ? "jaehrlich" : "monatlich" })}
              className="group flex h-12 w-full items-center justify-between gap-3 rounded-xs bg-paper px-5 text-[0.875rem] font-semibold tracking-[-0.005em] text-ink transition-colors duration-(--duration-micro) ease-premium hover:bg-stone"
            >
              <span className="grid">
                {order.map((key) => (
                  <Layer key={key} active={plan === key} className="whitespace-nowrap">
                    {plans[key].cta}
                  </Layer>
                ))}
              </span>
              <ArrowUpRight
                aria-hidden
                strokeWidth={1.6}
                className="size-4 shrink-0 transition-transform duration-[250ms] ease-premium group-hover:translate-x-[3px] group-hover:-translate-y-[3px] motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
              />
            </Link>
          </div>
        </Reveal>

        {/* Right — shared benefits, directly on the stone background */}
        <div className="flex flex-col">
          <Reveal y={16} delay={0.18}>
            <p className="eyebrow">Ihre Vorteile</p>
            <h3 className="mt-2 text-[clamp(1.25rem,1.12rem+0.45vw,1.5rem)] font-medium leading-[1.2] tracking-[-0.02em]">
              Eine Mitgliedschaft. Alle Möglichkeiten.
            </h3>
          </Reveal>

          <RevealGroup as="ul" step={0.06} className="mt-4 border-t border-line">
            {benefits.map((b) => (
              <RevealItem key={b} as="li" y={10} className="flex items-center gap-3 border-b border-line py-[0.6875rem] text-[0.9375rem] leading-[1.45]">
                <Check aria-hidden className="size-3.5 shrink-0" strokeWidth={1.8} />
                {b}
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>

      {/* Below the composition: free-listing note + link to the detailed pricing page (/pricing, unchanged) */}
      <Reveal
        y={10}
        delay={0.2}
        className="mt-4 flex flex-col-reverse gap-3 md:grid md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] md:items-center md:gap-8 lg:gap-14 xl:gap-16"
      >
        <p className="text-[0.8125rem] text-ink-soft">Verkäufer und Vermieter inserieren bei uns kostenlos.</p>
        <div className="md:text-right">
          <ButtonLink href="/pricing" variant="ghost" className="!px-0">
            Tarife im Detail
          </ButtonLink>
        </div>
      </Reveal>
    </>
  );
}

/** Price layer: outgoing fades out, incoming rises ~8px into place. Never overlaps (delay). */
function PriceLayerAnimated({ active, plan }: { active: boolean; plan: Plan }) {
  const p = plans[plan];
  return (
    <motion.p
      aria-hidden={!active}
      className="[grid-area:1/1] flex items-baseline gap-2.5"
      initial={false}
      animate={active ? "in" : "out"}
      variants={{
        out: { opacity: 0, y: 0, transition: { duration: 0.14, ease } },
        in: { opacity: [0, 1], y: [8, 0], transition: { duration: 0.3, ease, delay: 0.12 } },
      }}
    >
      <span className="text-[clamp(2.5rem,2.1rem+1.1vw,3.25rem)] font-medium leading-none tracking-[-0.045em]">{p.price}</span>
      <span className="text-[0.9375rem] text-night-soft">{p.period}</span>
    </motion.p>
  );
}
