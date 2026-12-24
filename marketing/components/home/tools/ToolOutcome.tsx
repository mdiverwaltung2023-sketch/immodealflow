"use client";

/**
 * Result area shared by all three tools. Renders exactly one of:
 * loading skeleton · error (with retry) · unconfigured (honest next step) ·
 * sample data (with mandatory "Beispieldaten" notice) · genuine result.
 */
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { ToolState } from "@/lib/tools/useToolRequest";
import { duration, ease } from "@/lib/motion";

const fade = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
  transition: { duration: duration.base, ease },
};

export function ToolOutcome<Req, Res>({
  state,
  onRetry,
  skeleton,
  renderData,
  renderUnconfigured,
}: {
  state: ToolState<Req, Res>;
  onRetry: () => void;
  skeleton: ReactNode;
  renderData: (data: Res, request: Req, isSample: boolean) => ReactNode;
  renderUnconfigured: (request: Req) => ReactNode;
}) {
  const key = state.phase === "done" ? `done-${state.result.status}` : state.phase;
  return (
    <div aria-live="polite" aria-busy={state.phase === "loading" || undefined}>
      <AnimatePresence mode="wait" initial={false}>
        {state.phase !== "idle" && (
          <motion.div key={key} {...fade} className="mt-6 border-t border-line pt-6">
            {state.phase === "loading" && (
              <>
                {skeleton}
                <span className="sr-only">Wird geladen …</span>
              </>
            )}
            {state.phase === "done" &&
              (state.result.status === "error" ? (
                <ErrorNotice message={state.result.message} onRetry={state.result.kind === "rejected" ? undefined : onRetry} />
              ) : state.result.status === "unconfigured" ? (
                renderUnconfigured(state.request)
              ) : (
                <>
                  {state.result.status === "sample" && <SampleDataNotice />}
                  {renderData(state.result.data, state.request, state.result.status === "sample")}
                </>
              ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-4 border-l-2 border-[#a1260d] pl-4 md:flex-row md:items-center md:justify-between">
      <p className="max-w-xl text-ink">{message}</p>
      {onRetry && (
        <Button type="button" variant="secondary" onClick={onRetry}>
          Erneut versuchen
        </Button>
      )}
    </div>
  );
}

/** Mandatory label for demonstration output. */
export function SampleDataNotice() {
  return (
    <div className="mb-6 flex flex-col gap-2 border border-dashed border-line-strong bg-canvas px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <span className="w-fit shrink-0 border border-ink px-2 py-1 text-label font-semibold uppercase">Beispieldaten</span>
      <p className="text-[0.8125rem] text-ink-soft">
        Nur zur Demonstration der Darstellung. Die Werte sind fest hinterlegt, nicht aus Ihren Angaben berechnet und
        keine Bewertung, kein Angebot und keine Empfehlung.
      </p>
    </div>
  );
}

/** Neutral placeholder bars while a request is running. */
export function Skeleton({ lines = [40, 70, 55] }: { lines?: number[] }) {
  return (
    <div aria-hidden className="space-y-3">
      {lines.map((w, i) => (
        <div key={i} className="h-4 bg-stone motion-safe:animate-pulse" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}
