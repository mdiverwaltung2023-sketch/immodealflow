"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { pricing } from "@/content/site";
import { signUpWithRedirect } from "@/lib/links";
import { clubFeatures } from "@/components/home/Membership";
import { formatNumberDE } from "@/lib/format";
import { ease } from "@/lib/motion";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";

/**
 * /pricing "01 — Tarife": compact monthly/yearly selector with one shared benefits list.
 * Same design and motion as the homepage "08 — Mitgliedschaft" selector
 * (components/home/MembershipSelector.tsx, left unchanged), but with the Tarife
 * heading and the complete benefit descriptions (clubFeatures).
 *
 * Both plan states are always rendered and stacked in the same grid cell
 * (inactive one: opacity 0 + aria-hidden), so the panel always has the size of the
 * larger state and never resizes or shifts when switching.
 */

type Plan = "monthly" | "yearly";

// Derived from the existing plan data (content/site.ts) — no new prices.
const monthlyValue = parseFloat(pricing.monthly.price);
const yearlyValue = parseFloat(pricing.yearly.price);
const yearlySaving = monthlyValue * 12 - yearlyValue; // 38
const yearlyPerMonth = formatNumberDE(yearlyValue / 12, 2); // 15,83

const plans: Record<Plan, { tab: string; price: string; period: string; info: string[]; cta: string; href: string }> = {
  monthly: {
    tab: "Monatlich",
    price: pricing.monthly.price,
    period: pricing.monthly.period,
    // Existing monthly cancellation note, unchanged
    info: [pricing.monthly.note],
    cta: "Monatlich starten",
    href: signUpWithRedirect("/pricing", { laufzeit: "monatlich" }),
  },
  yearly: {
    tab: "Jährlich",
    price: pricing.yearly.price,
    period: pricing.yearly.period,
    // Non-breaking spaces keep "38 € Ersparnis pro Jahr" together; narrow panels wrap after "·".
    info: [`${pricing.yearly.note} · ${`${formatNumberDE(yearlySaving)} € Ersparnis pro Jahr`.replace(/ /g, "\u00A0")}`, `Entspricht ${yearlyPerMonth} € pro Monat.`],
    cta: "Jetzt Mitglied werden",
    href: signUpWithRedirect("/pricing", { laufzeit: "jaehrlich" }),
  },
};

const order: Plan[] = ["monthly", "yearly"];

const toggleT = { duration: 0.32, ease };

/** Stacked cross-state layer: outgoing state fades out first, then the incoming one fades in. */
function Layer({ active, children, className = "" }: { active: boolean; children: ReactNode; className?: string }) {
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

/** Price layer: outgoing fades out, incoming rises ~8px into place. Never overlaps (delay). */
function PriceLayer({ active, plan }: { active: boolean; plan: Plan }) {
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

export function InvestorClubPlans() {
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
  const current = plans[plan];

  return (
    <>
      {/* Introduction — same hierarchy as the homepage membership heading */}
      <header className="grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <Reveal y={16}>
            <p className="eyebrow mb-[var(--label-gap)] flex items-center gap-3">
              <span className="tabular-nums">01</span>
              <span aria-hidden className="h-px w-8 bg-current opacity-50" />
              <span>Tarife</span>
            </p>
          </Reveal>
          <Reveal y={20} delay={0.08}>
            <h2 id="plaene-title" className="text-section font-medium text-balance">
              Ein Club. Zwei&nbsp;Laufzeiten.
            </h2>
          </Reveal>
        </div>
        <Reveal y={16} delay={0.16}>
          <p className="text-body text-ink-soft lg:pb-1 lg:text-right">Gleiche Leistungen — jährlich sparen Sie zwei Monatsbeiträge.</p>
        </Reveal>
      </header>

      {/* Composition: 45 / 55 */}
      <div className="mt-[var(--heading-gap)] grid gap-10 md:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] md:gap-8 lg:gap-14 xl:gap-16">
        {/* Left — pricing selector */}
        <Reveal y={20} delay={0.12} className="flex">
          <div className="on-dark flex w-full flex-col bg-ink p-6 text-paper">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              <p className="eyebrow !text-night-soft">Investor Club</p>

              <div
                role="radiogroup"
                aria-label="Abrechnungszeitraum"
                className="relative grid w-full grid-cols-2 rounded-xs border border-white/20 p-[3px] sm:w-auto"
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

            {/* Announce the active plan to screen readers */}
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {`${current.tab}: ${current.price} ${current.period}. ${current.info.join(". ")}`}
            </p>

            {/* Price + billing period (one layer per plan, same cell) */}
            <div className="mt-5 grid" aria-hidden>
              {order.map((key) => (
                <PriceLayer key={key} active={plan === key} plan={key} />
              ))}
            </div>

            {/* Cancellation / savings information — crossfade */}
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

            {/* CTA — plan-specific destination; label crossfades */}
            <Link
              href={current.href}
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

        {/* Right — shared benefits (complete descriptions), on the stone background */}
        <div className="flex flex-col">
          <Reveal y={16} delay={0.18}>
            <p className="eyebrow">Ihre Vorteile</p>
            <h3 className="mt-2 text-[clamp(1.25rem,1.12rem+0.45vw,1.5rem)] font-medium leading-[1.2] tracking-[-0.02em]">
              Alle Leistungen inklusive.
            </h3>
          </Reveal>

          <RevealGroup as="ul" step={0.06} className="mt-4 border-t border-line">
            {clubFeatures.map((b) => (
              <RevealItem key={b} as="li" y={10} className="flex items-start gap-3 border-b border-line py-[0.6875rem] text-[0.9375rem] leading-[1.45]">
                <Check aria-hidden className="mt-[0.3em] size-3.5 shrink-0" strokeWidth={1.8} />
                {b}
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </>
  );
}
