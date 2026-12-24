"use client";

/**
 * Schnell-Schätzung — form + orchestration.
 *   Form input & validation ........ this file (markup unchanged) + lib/tools/estimate.ts
 *   API integration ................ lib/tools/estimate.ts → fetchEstimate()
 *   Result presentation ............ ./valuation/ValuationResult.tsx
 *   Animation logic ................ ./valuation/valuationMotion.ts
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { signUpWithRedirect } from "@/lib/links";
import { formatEUR } from "@/lib/format";
import { ESTIMATE_ENDPOINT, estimateAssetTypes, fetchEstimate, validateEstimate, type EstimateField, type EstimateRequest, type Valuation } from "@/lib/tools/estimate";
import type { FieldErrors } from "@/lib/tools/types";
import { useToolRequest, type ToolState } from "@/lib/tools/useToolRequest";
import { readForm } from "@/lib/tools/validation";
import { LabelSpacer, SelectField, SubmitButton, TextField, focusFirstError } from "./fields";
import { ErrorNotice, Skeleton } from "./ToolOutcome";
import { ValuationResult } from "./valuation/ValuationResult";
import { panelExpand } from "./valuation/valuationMotion";

type Done = Extract<ToolState<EstimateRequest, Valuation>, { phase: "done" }>;

export function EstimateTool() {
  const p = useId();
  const reduce = !!useReducedMotion();
  const [errors, setErrors] = useState<FieldErrors<EstimateField>>({});
  const [submitCount, setSubmitCount] = useState(0);
  const { state, run, retry } = useToolRequest(fetchEstimate);
  // Only a real API call has a visible loading phase; without endpoint the preview opens directly.
  const loading = state.phase === "loading" && !!ESTIMATE_ENDPOINT;

  // Keep the previous result on screen while a resubmission without endpoint resolves.
  const lastDone = useRef<Done | null>(null);
  if (state.phase === "done") lastDone.current = state;
  const view: ToolState<EstimateRequest, Valuation> | null =
    state.phase === "done" ? state : state.phase === "loading" ? (ESTIMATE_ENDPOINT ? state : lastDone.current) : null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const v = validateEstimate(readForm(e.currentTarget));
    if (!v.ok) {
      setErrors(v.errors);
      focusFirstError(p, v.errors);
      return;
    }
    setErrors({});
    setSubmitCount((n) => n + 1);
    void run(v.data);
  }

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-2 gap-4 md:grid-cols-12 md:items-start">
        <TextField id={`${p}-city`} name="city" label="Stadt" placeholder="z. B. Krefeld" autoComplete="address-level2"
          error={errors.city} className="col-span-2 md:col-span-3" />
        <SelectField id={`${p}-assetType`} name="assetType" label="Asset-Typ" options={estimateAssetTypes}
          error={errors.assetType} className="col-span-2 md:col-span-3" />
        <TextField id={`${p}-livingArea`} name="livingArea" label="Wohnfläche (m²)" type="number" inputMode="numeric"
          placeholder="450" error={errors.livingArea} className="col-span-1 md:col-span-2" />
        <TextField id={`${p}-yearBuilt`} name="yearBuilt" label="Baujahr" type="number" inputMode="numeric"
          placeholder="1962" error={errors.yearBuilt} className="col-span-1 md:col-span-2" />
        <div className="col-span-2 md:col-span-2">
          <LabelSpacer />
          <SubmitButton loading={loading} loadingLabel="Wird berechnet …" className="w-full">Schätzung anzeigen</SubmitButton>
        </div>
      </form>

      {/* Screen-reader announcement when a result becomes available */}
      <p aria-live="polite" className="sr-only">{view?.phase === "done" ? announce(view) : ""}</p>

      <AnimatePresence initial={false}>
        {view && (
          <motion.div key="valuation-panel" {...panelExpand(reduce)} aria-busy={view.phase === "loading" || undefined}>
            <div className="mt-6 border-t border-line pt-6 md:pt-8">
              {view.phase === "loading" ? (
                <Skeleton lines={[22, 48, 36]} />
              ) : view.result.status !== "ok" ? (
                <ErrorNotice
                  message={view.result.status === "error" ? view.result.message : "Die Schätzung ist gerade nicht erreichbar."}
                  onRetry={view.result.status === "error" && view.result.kind === "rejected" ? undefined : retry}
                />
              ) : (
                <ValuationResult
                  key={submitCount}
                  valuation={view.result.data}
                  input={view.request}
                  signUpHref={signUpWithRedirect("/new")}
                />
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
  if (r.status !== "ok") return ""; // ErrorNotice has role="alert"
  return `Schätzung verfügbar: ${formatEUR(r.data.low)} bis ${formatEUR(r.data.high)}.`;
}
