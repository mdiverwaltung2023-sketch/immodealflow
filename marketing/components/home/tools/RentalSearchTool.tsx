"use client";

/**
 * Wohnung finden — form + orchestration.
 *   Search input & validation ...... this file (markup unchanged) + lib/tools/rentalSearch.ts
 *   API integration ................ lib/tools/rentalSearch.ts → fetchRentalSearch()
 *   Fictional demo listings ........ lib/tools/rentalDemo.ts
 *   Result presentation ............ ./rental/RentalResults.tsx
 *   Animation logic ................ ./rental/rentalMotion.ts
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { DEMO_LISTINGS } from "@/lib/tools/rentalDemo";
import {
  RENTAL_SEARCH_ENDPOINT, RENTAL_SEARCH_FALLBACK, fetchRentalSearch, minRoomOptions, rentalSignUpUrl, validateRentalSearch,
  type RentalField, type RentalSearchRequest, type RentalSearchResponse,
} from "@/lib/tools/rentalSearch";
import type { FieldErrors } from "@/lib/tools/types";
import { useToolRequest, type ToolState } from "@/lib/tools/useToolRequest";
import { readForm } from "@/lib/tools/validation";
import { CheckboxGroup, LabelSpacer, SelectField, SubmitButton, TextField, focusFirstError } from "./fields";
import { ErrorNotice } from "./ToolOutcome";
import { RentalResults } from "./rental/RentalResults";
import { panelExpand } from "./rental/rentalMotion";

type Done = Extract<ToolState<RentalSearchRequest, RentalSearchResponse>, { phase: "done" }>;

export function RentalSearchTool() {
  const p = useId();
  const reduce = !!useReducedMotion();
  const [errors, setErrors] = useState<FieldErrors<RentalField>>({});
  const [submitCount, setSubmitCount] = useState(0);
  const { state, run, retry } = useToolRequest(fetchRentalSearch);
  const loading = state.phase === "loading" && !!RENTAL_SEARCH_ENDPOINT;

  // Keep the previous result visible while a resubmission without endpoint resolves.
  const lastDone = useRef<Done | null>(null);
  if (state.phase === "done") lastDone.current = state;
  const view: ToolState<RentalSearchRequest, RentalSearchResponse> | null =
    state.phase === "done" ? state : state.phase === "loading" ? (RENTAL_SEARCH_ENDPOINT ? state : lastDone.current) : null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const v = validateRentalSearch(readForm(e.currentTarget));
    if (!v.ok) {
      setErrors(v.errors);
      focusFirstError(p, v.errors);
      return;
    }
    setErrors({});
    // Production option: registration required before any results (previous behaviour).
    if (!RENTAL_SEARCH_ENDPOINT && RENTAL_SEARCH_FALLBACK === "redirect") {
      window.location.assign(rentalSignUpUrl(v.data));
      return;
    }
    setSubmitCount((n) => n + 1);
    void run(v.data);
  }

  return (
    <div>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-2 gap-4 md:grid-cols-12 md:items-start">
        <TextField id={`${p}-city`} name="city" label="Stadt" placeholder="z. B. Düsseldorf" autoComplete="address-level2"
          error={errors.city} className="col-span-2 md:col-span-3" />
        <TextField id={`${p}-maxColdRent`} name="maxColdRent" label="Max. Kaltmiete (€)" type="number" inputMode="numeric"
          placeholder="1.400" error={errors.maxColdRent} className="col-span-1 md:col-span-2" />
        <SelectField id={`${p}-minRooms`} name="minRooms" label="Min. Zimmer" options={minRoomOptions}
          error={errors.minRooms} className="col-span-1 md:col-span-2" />
        <CheckboxGroup legend="Ausstattung" className="col-span-2 md:col-span-3"
          items={[{ name: "furnished", label: "Möbliert" }, { name: "petsAllowed", label: "Haustiere erlaubt" }]} />
        <div className="col-span-2 md:col-span-2">
          <LabelSpacer />
          <SubmitButton loading={loading} loadingLabel="Wird gesucht …" className="w-full">Wohnungen finden</SubmitButton>
        </div>
        <p className="col-span-2 text-[0.8125rem] text-ink-soft md:col-span-12">
          Kostenlos registrieren · Bewerben in einem Klick · AGG-konform
        </p>
      </form>

      <p aria-live="polite" className="sr-only">{view?.phase === "done" ? announce(view) : ""}</p>

      <AnimatePresence initial={false}>
        {view && (
          <motion.div key="rental-panel" {...panelExpand(reduce)} aria-busy={view.phase === "loading" || undefined}>
            <div className="mt-6 border-t border-line pt-6 md:pt-8">
              {view.phase === "loading" ? (
                <div aria-hidden className="grid gap-4 md:grid-cols-3 md:gap-5">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="border border-line">
                      <div className="aspect-[4/3] bg-stone motion-safe:animate-pulse" />
                      <div className="space-y-3 p-5"><div className="h-4 w-1/2 bg-stone" /><div className="h-4 w-3/4 bg-stone" /></div>
                    </div>
                  ))}
                </div>
              ) : view.result.status === "error" ? (
                <ErrorNotice message={view.result.message} onRetry={view.result.kind === "rejected" ? undefined : retry} />
              ) : view.result.status === "ok" ? (
                <RentalResults key={submitCount} mode="live" listings={view.result.data.listings} total={view.result.data.total}
                  request={view.request} signUpHref={rentalSignUpUrl(view.request)} />
              ) : (
                <RentalResults key={submitCount} mode="demo" listings={DEMO_LISTINGS}
                  request={view.request} signUpHref={rentalSignUpUrl(view.request)} />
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
  if (r.status === "ok") return `${r.data.total ?? r.data.listings.length} passende Wohnungen gefunden.`;
  return "Designvorschau mit drei Beispielobjekten angezeigt. Die Wohnungen sind illustrative Beispiele und keine tatsächlich verfügbaren Mietobjekte.";
}
