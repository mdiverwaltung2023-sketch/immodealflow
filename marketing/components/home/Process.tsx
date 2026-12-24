"use client";

import { motion } from "motion/react";
import { duration, ease, viewportOnce } from "@/lib/motion";
import { SectionHeading } from "@/components/ui/SectionHeading";

type Step = { title: string; text: string };

/** Sequential process with large understated numbers and animated connecting lines. */
export function Process({
  steps,
  index = "07",
  eyebrow = "Ablauf",
  title = ["So funktioniert’s."],
  intro,
  id = "ablauf",
}: {
  steps: Step[];
  index?: string;
  eyebrow?: string;
  title?: string[];
  intro?: string;
  id?: string;
}) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <div className="container-site">
        <SectionHeading id={`${id}-title`} index={index} eyebrow={eyebrow} title={title} intro={intro} />
        <ol className={`mt-[var(--heading-gap)] grid gap-y-12 md:gap-x-6 ${steps.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {steps.map((s, i) => (
            <motion.li
              key={s.title}
              className="relative"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={viewportOnce}
              transition={{ duration: duration.reveal, ease, delay: i * 0.22 }}
            >
              <div className="relative mb-8 h-px bg-line" aria-hidden>
                <motion.span
                  className="absolute inset-y-0 left-0 block w-full origin-left bg-brand"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={viewportOnce}
                  transition={{ duration: 0.9, ease, delay: 0.2 + i * 0.22 }}
                />
                <span className="absolute -top-[3px] left-0 size-[7px] rounded-full bg-brand" />
              </div>
              <p className="text-[clamp(3.5rem,2.5rem+3vw,5.5rem)] font-light leading-none tracking-[-0.05em] text-ink-mute tabular-nums" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-6 text-[1.25rem] font-semibold tracking-[-0.015em]">
                <span className="sr-only">Schritt {i + 1}: </span>
                {s.title}
              </h3>
              <p className="mt-3 max-w-xs text-ink-soft">{s.text}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
