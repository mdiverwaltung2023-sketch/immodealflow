"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { duration, ease } from "@/lib/motion";

export type FaqItem = { q: string; a: string };

/** Accessible disclosure list (button + region), one open at a time. */
export function Accordion({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();
  return (
    <div className="border-t border-line">
      {items.map((item, i) => {
        const isOpen = open === i;
        const btnId = `${baseId}-b${i}`;
        const panelId = `${baseId}-p${i}`;
        return (
          <div key={item.q} className="border-b border-line">
            <h3>
              <button
                id={btnId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="group flex w-full items-start justify-between gap-6 py-6 text-left text-[1.0625rem] font-medium tracking-[-0.01em] md:text-[1.1875rem]"
              >
                <span className="link-underline pb-0.5">{item.q}</span>
                <span aria-hidden className="relative mt-2 size-3.5 shrink-0">
                  <span className="absolute left-0 top-1/2 h-px w-full bg-brand" />
                  <span
                    className={`absolute left-1/2 top-0 h-full w-px bg-brand transition-transform duration-(--duration-base) ease-premium ${
                      isOpen ? "scale-y-0" : "scale-y-100"
                    }`}
                  />
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: duration.base, ease }}
                  className="overflow-hidden"
                >
                  <p className="max-w-2xl pb-7 text-ink-soft">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
