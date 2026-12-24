import type { ReactNode } from "react";

/** Calm, readable layout for legal texts. */
export function LegalPage({
  title,
  titleLabel,
  children,
}: {
  title: ReactNode;
  /** Accessible name when `title` contains markup (e.g. a controlled line break). Omitted → no aria-label. */
  titleLabel?: string;
  children: ReactNode;
}) {
  return (
    <article className="pb-[var(--section-gap)] pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+4rem)]">
      <div className="container-site grid grid-cols-12 gap-x-6">
        <header className="col-span-12 lg:col-span-4">
          <p className="eyebrow mb-6">Rechtliches</p>
          <h1 className="text-h2 font-medium" aria-label={titleLabel}>{title}</h1>
        </header>
        <div className="legal col-span-12 mt-12 max-w-[42rem] lg:col-span-7 lg:col-start-6 lg:mt-3">{children}</div>
      </div>
      <style>{`
        .legal h2 { font-size: 1.1875rem; font-weight: 600; letter-spacing: -0.01em; margin: 2.75rem 0 0.875rem; padding-top: 1.5rem; border-top: 1px solid var(--color-line); }
        .legal h2:first-child { margin-top: 0; }
        .legal p { color: var(--color-ink-soft); margin-bottom: 0.875rem; }
        .legal > :last-child { margin-bottom: 0; }
        .legal strong { color: var(--color-ink); font-weight: 600; }
        .legal a { color: var(--color-ink); text-decoration: underline; text-underline-offset: 2px; }
      `}</style>
    </article>
  );
}
