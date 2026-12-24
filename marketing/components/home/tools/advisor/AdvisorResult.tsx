"use client";

/**
 * Reusable Verkaufsberater result — presentation only.
 * The neutral comparison of the three selling methods is always shown;
 * the submitted details are always kept separate from the recommendation.
 */
import Image from "next/image";
import { Minus, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ButtonLink } from "@/components/ui/Button";
import { images } from "@/content/images";
import { formatArea, formatEUR } from "@/lib/format";
import { advisorSelects, type AdvisorRequest, type AdvisorResponse, type AdvisorSelectName } from "@/lib/tools/advisor";
import { PATH_HEADLINE, SELLING_METHODS, type SellingMethod } from "@/lib/tools/sellingMethods";
import { LeadForm } from "./LeadForm";
import { cardGrid, cardItem, revealItem, staggerParent } from "./advisorMotion";

type Props = { input: AdvisorRequest; contactHref: string; data: AdvisorResponse };

export function AdvisorResult(props: Props) {
  const reduce = !!useReducedMotion();
  const item = revealItem(reduce);
  const recommended = props.data.path;

  return (
    <motion.div variants={staggerParent(reduce)} initial="hidden" animate="visible">
      {/* Recommendation panel */}
      <motion.section variants={item} aria-label="Empfehlung" className="bg-night p-6 text-paper sm:p-8 lg:p-10">
        <LivePanel data={props.data} />
      </motion.section>

      {/* Neutral comparison of the three methods */}
      <motion.h3 variants={item} className="mt-10 text-h3 font-medium md:mt-12">Ihre drei Möglichkeiten im Vergleich.</motion.h3>
      <motion.ul variants={cardGrid(reduce)} className="mt-6 grid gap-4 md:grid-cols-3 md:gap-5">
        {SELLING_METHODS.map((m) => (
          <MethodCard key={m.path} method={m} reduce={reduce} recommended={recommended === m.path} />
        ))}
      </motion.ul>

      {/* Submitted details — separate, compact, expandable */}
      <motion.div variants={item} className="mt-10">
        <SubmittedDetails input={props.input} />
      </motion.div>

      {props.data.path !== "selbst" && (
        <motion.div variants={item} className="mt-8">
          <LeadForm input={props.input} advice={props.data} />
        </motion.div>
      )}

      <motion.div variants={item} className="mt-8 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-ink">Machen Sie den nächsten Schritt.</p>
          <p className="mt-1 text-ink-soft">Wir unterstützen Sie auf Ihrem Verkaufsweg.</p>
        </div>
        <ButtonLink href={props.contactHref} className="w-full sm:w-auto">Kontakt aufnehmen</ButtonLink>
      </motion.div>
    </motion.div>
  );
}

/* --------------------------------- panels --------------------------------- */

function LivePanel({ data }: { data: AdvisorResponse }) {
  const explanation = data.summary ? [data.summary] : data.reasons;
  return (
    <>
      <p className="text-label font-semibold uppercase tracking-[0.12em] text-night-soft">Ihre Empfehlung</p>
      <p className="mt-5 text-[clamp(2.25rem,1.6rem+2vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.035em]">{PATH_HEADLINE[data.path]}</p>
      {explanation.length > 0 && (
        <div className="mt-4 max-w-2xl space-y-2 text-night-soft">
          {explanation.map((t) => <p key={t}>{t}</p>)}
        </div>
      )}
      {data.summary && data.reasons.length > 0 && (
        <ul className="mt-4 max-w-2xl space-y-1.5 text-night-soft">{data.reasons.map((r) => <li key={r}>— {r}</li>)}</ul>
      )}
      {(data.pros?.length || data.cons?.length) ? (
        <div className="mt-8 grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-2">
          <PlusMinusList title="Spricht dafür" items={data.pros ?? []} kind="plus" dark />
          <PlusMinusList title="Zu beachten" items={data.cons ?? []} kind="minus" dark />
        </div>
      ) : null}
      {data.nextSteps && data.nextSteps.length > 0 && (
        <div className="mt-8 border-t border-white/15 pt-6">
          <p className="text-label font-semibold uppercase tracking-[0.12em] text-night-soft">Nächste Schritte</p>
          <ol className="mt-3 space-y-2">
            {data.nextSteps.map((s, i) => (
              <li key={s} className="flex gap-3"><span className="tabular-nums text-night-soft">{String(i + 1).padStart(2, "0")}</span>{s}</li>
            ))}
          </ol>
        </div>
      )}
      {data.details && data.details.length > 0 && (
        <dl className="mt-8 border-t border-white/15 text-[0.875rem]">
          {data.details.map((d) => (
            <div key={d.label} className="flex justify-between gap-6 border-b border-white/15 py-2.5">
              <dt className="text-night-soft">{d.label}</dt><dd className="text-right">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}

/* ---------------------------------- cards --------------------------------- */

function PlusMinusList({ title, items, kind, dark = false }: { title: string; items: string[]; kind: "plus" | "minus"; dark?: boolean }) {
  const Icon = kind === "plus" ? Plus : Minus;
  return (
    <div>
      <p className={`text-label font-semibold uppercase tracking-[0.12em] ${dark ? "text-night-soft" : "text-ink-soft"}`}>{title}</p>
      <ul className="mt-3 space-y-2.5">
        {items.map((t) => (
          <li key={t} className="flex gap-3 text-[0.9375rem] leading-snug">
            <span aria-hidden className={`mt-0.5 grid size-[1.125rem] shrink-0 place-items-center border ${dark ? "border-white/30" : "border-line-strong"}`}>
              <Icon className="size-3" strokeWidth={1.75} />
            </span>
            <span className="sr-only">{kind === "plus" ? "Vorteil: " : "Zu beachten: "}</span>
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MethodCard({ method: m, reduce, recommended }: { method: SellingMethod; reduce: boolean; recommended: boolean }) {
  const img = images[m.image];
  return (
    <motion.li variants={cardItem(reduce)} className={`flex flex-col border bg-paper ${recommended ? "border-ink" : "border-line"}`}>
      <div className="group/img relative aspect-[4/3] overflow-hidden bg-stone">
        <Image
          src={img.src}
          alt={img.alt}
          fill
          sizes="(min-width: 1440px) 400px, (min-width: 768px) 30vw, 92vw"
          className="object-cover transition-transform duration-500 ease-premium group-hover/img:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover/img:scale-100"
        />
        {recommended && (
          <span className="absolute left-3 top-3 bg-brand px-2 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-paper">
            Empfohlener Weg
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <p className="text-label font-semibold tabular-nums text-ink-soft">{m.index}</p>
        <p className="mt-1 text-[1.125rem] font-medium text-ink">{m.title}</p>
        <div className="mt-5 space-y-5 border-t border-line pt-5">
          <PlusMinusList title="Vorteile" items={m.pros} kind="plus" />
          <PlusMinusList title="Zu beachten" items={m.cons} kind="minus" />
        </div>
      </div>
    </motion.li>
  );
}

/* ----------------------------- submitted details ---------------------------- */

const optLabel = (name: AdvisorSelectName, value: string) =>
  (advisorSelects[name].options as readonly { value: string; label: string }[]).find((o) => o.value === value)?.label ?? value;

function SubmittedDetails({ input }: { input: AdvisorRequest }) {
  const area = Number(input.flaeche);
  const rows = [
    { label: "Objektart", value: optLabel("objektart", input.objektart) },
    { label: "Stadt", value: input.stadt },
    { label: "Lage-Qualität", value: optLabel("lage", input.lage) },
    { label: "Wohn-/Grundfläche", value: Number.isFinite(area) ? formatArea(area) : input.flaeche },
    { label: "Baujahr", value: input.baujahr },
    { label: "Zustand", value: optLabel("zustand", input.zustand) },
    { label: "Belegung", value: optLabel("belegung", input.belegung) },
    { label: "Verkaufsanlass", value: optLabel("anlass", input.anlass) },
    { label: "Zeitrahmen", value: optLabel("zeitrahmen", input.zeitrahmen) },
    { label: "Eigene Verkaufserfahrung", value: optLabel("erfahrung", input.erfahrung) },
    { label: "Geschätzter Wert", value: input.wert ? formatEUR(Number(input.wert)) : "Keine Angabe" },
  ];
  const short = [rows[0].value, rows[1].value, rows[3].value, `Baujahr ${rows[4].value}`].join(" · ");
  return (
    <details className="group/details border-y border-line">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-medium text-ink">Ihre eingegebenen Eckdaten</span>
          <span className="mt-0.5 block text-[0.875rem] text-ink-soft">{short}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2 text-[0.8125rem] font-semibold text-ink">
          <span className="group-open/details:hidden">Alle anzeigen</span>
          <span className="hidden group-open/details:inline">Weniger anzeigen</span>
          <Plus aria-hidden className="size-4 transition-transform duration-300 ease-premium group-open/details:rotate-45" strokeWidth={1.5} />
        </span>
      </summary>
      <dl className="grid gap-x-10 border-t border-line pb-2 text-[0.875rem] sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-6 border-b border-line py-2.5 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0">
            <dt className="text-ink-soft">{r.label}</dt>
            <dd className="text-right font-medium text-ink">{r.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
