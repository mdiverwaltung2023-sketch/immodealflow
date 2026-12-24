import Link from "next/link";
import type { ReactNode } from "react";

/** Gemeinsame Bausteine der Übersichtsseiten im Oikos-Design. */

export function Pfeil({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <path d="M7 17L17 7M8 7h9v9" />
    </svg>
  );
}

/** Abschnittskopf wie auf der Website: Nummer, Linie, Bezeichnung, Überschrift. */
export function Abschnitt({ nr, name, titel, rechts }: { nr: string; name: string; titel: string; rechts?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <p className="eyebrow flex items-center gap-3">
          <span className="tabular-nums">{nr}</span>
          <span aria-hidden className="h-px w-8 bg-current opacity-50" />
          {name}
        </p>
        <h2 className="mt-3 text-2xl text-ink">{titel}</h2>
      </div>
      {rechts}
    </div>
  );
}

export function MehrLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 pb-0.5 text-sm font-semibold text-ink">
      {children}
      <Pfeil className="h-4 w-4 transition-transform duration-300 ease-premium group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

export type Aktion = { href: string; titel: string; text: string };

/** Schnellzugriffe als eine Tafel mit Haarlinien statt einzelner Kärtchen. */
export function Aktionen({ punkte }: { punkte: Aktion[] }) {
  return (
    <ul className="grid gap-px border border-line bg-line sm:grid-cols-2 xl:auto-cols-fr xl:grid-flow-col">
      {punkte.map((p) => (
        <li key={p.titel} className="bg-white">
          <Link href={p.href} className="group flex h-full items-start justify-between gap-4 p-5 transition-colors duration-300 ease-premium hover:bg-stone">
            <span>
              <span className="block text-[0.9375rem] font-semibold tracking-[-0.01em] text-ink">{p.titel}</span>
              <span className="mt-1 block text-[0.8125rem] text-ink-soft">{p.text}</span>
            </span>
            <Pfeil className="mt-0.5 h-4 w-4 shrink-0 text-ink-mute transition duration-300 ease-premium group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type Stufe = { label: string; anzahl: number };

/** Große Kennzahl mit Verlauf der Pipeline (helle Steinfläche). */
export function HauptKennzahl({ label, wert, hinweis, stufen }: { label: string; wert: string; hinweis: string; stufen: Stufe[] }) {
  const gesamt = stufen.reduce((s, x) => s + x.anzahl, 0);
  return (
    <section className="flex flex-col justify-between gap-10 bg-[#ece1d5] p-6 sm:p-8">
      <div>
        <p className="eyebrow">{label}</p>
        <p className="mt-5 text-[clamp(2.5rem,1.4rem+3.4vw,4.5rem)] font-medium leading-[0.95] tracking-[-0.045em] tabular-nums text-ink">{wert}</p>
        <p className="mt-3 text-[0.9375rem] text-ink-soft">{hinweis}</p>
      </div>
      <ol className="grid grid-cols-3 gap-x-4 gap-y-5 sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none" aria-label="Stand je Stufe">
        {stufen.map((s) => (
          <li key={s.label}>
            <span aria-hidden className="block h-[3px] bg-ink/10">
              <span className="block h-full bg-brand" style={{ width: gesamt ? `${(s.anzahl / gesamt) * 100}%` : 0 }} />
            </span>
            <span className={`mt-3 block text-xl font-medium tabular-nums ${s.anzahl ? "text-ink" : "text-ink-mute"}`}>{s.anzahl}</span>
            <span className="block text-xs text-ink-soft">{s.label}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Kennzahl({ label, wert, hinweis, href, dunkel = false }: { label: string; wert: string; hinweis: string; href: string; dunkel?: boolean }) {
  return (
    <Link
      href={href}
      className={`group flex flex-col justify-between gap-8 p-6 transition-colors duration-300 ease-premium ${
        dunkel ? "bg-night text-white hover:bg-[#32241e]" : "border border-line bg-white text-ink hover:border-ink"
      }`}
    >
      <span className={`eyebrow flex items-center justify-between gap-3 ${dunkel ? "!text-night-soft" : ""}`}>
        {label}
        <Pfeil className="h-4 w-4 transition-transform duration-300 ease-premium group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
      <span>
        <span className="block text-[clamp(2.25rem,1.6rem+1.6vw,3.25rem)] font-medium leading-[0.95] tracking-[-0.04em] tabular-nums">{wert}</span>
        <span className={`mt-3 block text-[0.8125rem] ${dunkel ? "text-night-soft" : "text-ink-soft"}`}>{hinweis}</span>
      </span>
    </Link>
  );
}

export function Leer({ children }: { children: ReactNode }) {
  return <div className="border border-dashed border-line-strong bg-white p-8 text-center text-sm text-ink-soft">{children}</div>;
}

/** Vorteile auf dunkler Fläche, nummeriert. */
export function Vorteile({ titel, punkte }: { titel: string; punkte: { titel: string; text: string }[] }) {
  return (
    <section className="bg-night p-6 text-white sm:p-10">
      <h2 className="max-w-xl text-2xl">{titel}</h2>
      <ol className="mt-8 grid gap-x-8 gap-y-6 border-t border-white/15 pt-6 sm:grid-cols-2 xl:grid-cols-4">
        {punkte.map((p, i) => (
          <li key={p.titel}>
            <span className="text-xs font-semibold tabular-nums text-night-soft">{String(i + 1).padStart(2, "0")}</span>
            <span className="mt-2 block text-[0.9375rem] font-medium">{p.titel}</span>
            <span className="mt-1 block text-[0.8125rem] leading-relaxed text-night-soft">{p.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
