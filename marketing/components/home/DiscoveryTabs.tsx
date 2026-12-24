"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState } from "react";
import { AdvisorTool } from "@/components/home/tools/AdvisorTool";
import { EstimateTool } from "@/components/home/tools/EstimateTool";
import { RentalSearchTool } from "@/components/home/tools/RentalSearchTool";
import { duration, ease } from "@/lib/motion";

const tabs = [
  { key: "schaetzung", label: "Schnell-Schätzung" },
  { key: "mieten", label: "Wohnung finden" },
  { key: "verkaufen", label: "Verkaufsberater" },
] as const;

/**
 * Tabbed discovery tool (ARIA tabs pattern with arrow-key navigation).
 * Each tool is a visual component in components/home/tools; its API contract
 * and request logic live in lib/tools (see docs/werkzeuge-api.md).
 */
export function DiscoveryTabs() {
  const [active, setActive] = useState(0);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="border border-line bg-paper">
      <div role="tablist" aria-label="Werkzeuge" className="flex overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={active === i}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative shrink-0 px-5 py-4 text-[0.875rem] font-semibold transition-colors duration-(--duration-micro) md:px-7 ${
              active === i ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
            {active === i && (
              <motion.span
                layoutId={`${id}-indicator`}
                className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-brand"
                transition={{ duration: duration.base, ease }}
              />
            )}
          </button>
        ))}
      </div>

      <div className="relative p-5 md:p-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            role="tabpanel"
            id={`${id}-panel-${active}`}
            aria-labelledby={`${id}-tab-${active}`}
            tabIndex={0}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: duration.base - 0.1, ease }}
            className="outline-none"
          >
            {active === 0 && (
              <>
                <p className="mb-6 max-w-2xl text-ink-soft">
                  Datenbasierte Marktorientierung — kostenlos, in 30 Sekunden, ohne Anmeldung.
                </p>
                <EstimateTool />
              </>
            )}
            {active === 1 && (
              <>
                <p className="mb-6 max-w-2xl text-ink-soft">
                  Filter setzen — nach der kostenlosen Registrierung zeigen wir Ihnen direkt die passenden Wohnungen.
                </p>
                <RentalSearchTool />
              </>
            )}
            {active === 2 && (
              <>
                <div className="mb-8 max-w-2xl">
                  <p className="text-h3 font-medium">Selbst verkaufen oder Makler beauftragen?</p>
                  <p className="mt-3 text-ink-soft">
                    Acht Eckdaten, eine nachvollziehbare Empfehlung: selbst, hybrid oder Makler — mit Pro- und
                    Contra-Argumenten und dem nächsten konkreten Schritt.
                  </p>
                </div>
                <AdvisorTool />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
