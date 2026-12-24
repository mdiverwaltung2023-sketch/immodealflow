import type { ReactNode } from "react";
import { Reveal, RevealHeadline } from "./Reveal";

type Props = {
  index?: string;
  eyebrow: string;
  title: string[];
  intro?: ReactNode;
  aside?: ReactNode;
  tone?: "light" | "dark";
  id?: string;
  /** Title spans the full width of its container (for narrow side columns) */
  stacked?: boolean;
};

/**
 * Editorial section header: numbered eyebrow + large headline on the left,
 * supporting copy on the right (12-col grid, stacks on mobile).
 */
export function SectionHeading({ index, eyebrow, title, intro, aside, tone = "light", id, stacked = false }: Props) {
  const soft = tone === "dark" ? "text-night-soft" : "text-ink-soft";
  return (
    <header className="grid grid-cols-12 gap-x-6 gap-y-6 lg:items-end">
      <div className={stacked ? "col-span-12" : "col-span-12 lg:col-span-7"}>
        <Reveal>
          <p className={`eyebrow mb-[var(--label-gap)] flex items-center gap-3 ${tone === "dark" ? "!text-night-soft" : ""}`}>
            {index && <span className="tabular-nums">{index}</span>}
            {index && <span aria-hidden className="h-px w-8 bg-current opacity-50" />}
            <span>{eyebrow}</span>
          </p>
        </Reveal>
        <RevealHeadline id={id} lines={title} flow className="text-section font-medium text-balance" />
      </div>
      {(intro || aside) && (
        <Reveal delay={0.15} className={`col-span-12 lg:col-span-4 lg:col-start-9 ${soft}`}>
          {intro && <div className="text-body max-w-md">{intro}</div>}
          {aside}
        </Reveal>
      )}
    </header>
  );
}
