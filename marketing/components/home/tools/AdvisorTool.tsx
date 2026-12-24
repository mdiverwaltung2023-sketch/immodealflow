"use client";

/**
 * Verkaufsberater (homepage only — /verkaufen uses components/forms/AdvisorForm.tsx).
 *   Form input & validation ........ this file (markup unchanged) + lib/tools/advisor.ts
 *   API integration ................ lib/tools/advisor.ts → fetchAdvice()
 *   Neutral comparison content ..... lib/tools/sellingMethods.ts
 *   Result presentation ............ ./advisor/AdvisorResult.tsx
 *   Animation logic ................ ./advisor/advisorMotion.ts
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import {
  advisorSelects, fetchAdvice, validateAdvisor,
  type AdvisorField, type AdvisorRequest, type AdvisorResponse, type AdvisorSelectName,
} from "@/lib/tools/advisor";
import type { FieldErrors } from "@/lib/tools/types";
import { useToolRequest, type ToolState } from "@/lib/tools/useToolRequest";
import { readForm } from "@/lib/tools/validation";
import { SelectField, SubmitButton, TextField, focusFirstError } from "./fields";
import { ErrorNotice, Skeleton } from "./ToolOutcome";
import { AdvisorResult } from "./advisor/AdvisorResult";
import { panelExpand } from "./advisor/advisorMotion";

const CONTACT_HREF = "/kontakt?anliegen=verkaufen"; // existing destination

const sel = (name: AdvisorSelectName) => ({ name, label: advisorSelects[name].label, options: advisorSelects[name].options });

type Done = Extract<ToolState<AdvisorRequest, AdvisorResponse>, { phase: "done" }>;

export function AdvisorTool() {
  const p = useId();
  const reduce = !!useReducedMotion();
  const [errors, setErrors] = useState<FieldErrors<AdvisorField>>({});
  const [submitCount, setSubmitCount] = useState(0);
  const { state, run, retry } = useToolRequest(fetchAdvice);
  const loading = state.phase === "loading";

  const view: ToolState<AdvisorRequest, AdvisorResponse> | null =
    state.phase === "done" ? state : state.phase === "loading" ? state : null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const v = validateAdvisor(readForm(e.currentTarget));
    if (!v.ok) {
      setErrors(v.errors);
      focusFirstError(p, v.errors);
      return;
    }
    setErrors({});
    setSubmitCount((n) => n + 1);
    void run(v.data);
  }

  const select = (name: AdvisorSelectName) => {
    const s = sel(name);
    return <SelectField key={name} id={`${p}-${name}`} {...s} error={errors[name]} />;
  };

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {select("objektart")}
        <TextField id={`${p}-stadt`} name="stadt" label="Stadt" placeholder="z. B. Krefeld" autoComplete="address-level2" error={errors.stadt} />
        {select("lage")}
        <TextField id={`${p}-flaeche`} name="flaeche" label="Wohn-/Grundfläche (m²)" type="number" inputMode="numeric" placeholder="120" error={errors.flaeche} />
        <TextField id={`${p}-baujahr`} name="baujahr" label="Baujahr" type="number" inputMode="numeric" placeholder="1985" error={errors.baujahr} />
        {select("zustand")}
        {select("belegung")}
        {select("anlass")}
        {select("zeitrahmen")}
        {select("erfahrung")}
        <TextField id={`${p}-wert`} name="wert" label="Geschätzter Wert (€, optional)" type="number" inputMode="numeric" placeholder="450.000" error={errors.wert} />
        <div className="flex flex-col justify-end">
          <SubmitButton loading={loading} loadingLabel="KI wertet aus, ca. 20 Sek. …" className="w-full">Empfehlung anzeigen</SubmitButton>
        </div>
      </form>

      <p className="mt-4 text-[0.8125rem] text-ink-soft">Für den Bericht übermitteln wir Ihre Angaben an unsere KI-Dienste, ohne Namen und Adresse.</p>

      <p aria-live="polite" className="sr-only">{view?.phase === "done" ? announce(view) : ""}</p>

      <AnimatePresence initial={false}>
        {view && (
          <motion.div key="advisor-panel" {...panelExpand(reduce)} aria-busy={view.phase === "loading" || undefined}>
            <div className="mt-6 border-t border-line pt-6 md:pt-8">
              {view.phase === "loading" ? (
                <div aria-hidden className="bg-night p-6 sm:p-8 lg:p-10">
                  <div className="space-y-3">{[18, 46, 70].map((w) => <div key={w} className="h-4 bg-white/10 motion-safe:animate-pulse" style={{ width: `${w}%` }} />)}</div>
                </div>
              ) : view.result.status === "error" ? (
                // Live request failed: genuine error, never demo content.
                <div className="space-y-4">
                  <ErrorNotice message={view.result.message} onRetry={view.result.kind === "rejected" ? undefined : retry} />
                  <p className="text-[0.875rem] text-ink-soft">
                    Alternativ beraten wir Sie persönlich.{" "}
                    <ButtonLink href={CONTACT_HREF} variant="ghost" className="text-[0.875rem]">Kontakt aufnehmen</ButtonLink>
                  </p>
                </div>
              ) : view.result.status !== "ok" ? null : (
                <AdvisorResult key={submitCount} data={view.result.data} input={view.request} contactHref={CONTACT_HREF} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function announce(view: Done) {
  const r = view.result;
  if (r.status === "error") return "";
  if (r.status === "ok") return "Ihre Verkaufsempfehlung ist verfügbar.";
  return "Designvorschau angezeigt. Es wurde keine individuelle Empfehlung berechnet.";
}
