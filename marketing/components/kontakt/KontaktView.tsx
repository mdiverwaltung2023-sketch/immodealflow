import { Suspense, type CSSProperties } from "react";
import Image from "next/image";
import { company } from "@/content/site";
import { images } from "@/content/images";
import { ContactForm } from "@/components/forms/ContactForm";

/**
 * /kontakt only: centred heading + one connected contact card
 * (information panel ≈40 % | form panel ≈60 %; stacked below 1024px, form first).
 *
 * Entrance = CSS keyframes (same approach as the homepage hero): identical server and
 * client markup (no hydration risk), plays once on load, never blocks the form (fields
 * are interactive while fading in) and is switched off for prefers-reduced-motion.
 * Spacing follows docs/spacing-system.md (--label-gap, --heading-gap, --section-gap).
 */

const photo = images.kontaktInterior;

/** Delay helper for the entrance sequence (seconds). */
const d = (s: number) => ({ "--k-d": `${s}s` }) as CSSProperties;

export function KontaktView() {
  return (
    <section
      className="kontakt pb-[var(--section-gap)] pt-[calc(var(--header-h)+2rem)] lg:pt-[calc(var(--header-h)+2.5rem)]"
      aria-labelledby="page-title"
    >
      <div className="container-site">
        {/* A — centred heading group */}
        <header className="mx-auto max-w-[52rem] text-center">
          <p className="k-up eyebrow mb-[var(--label-gap)] flex items-center justify-center gap-3" style={d(0)}>
            <span aria-hidden className="size-1.5 rounded-full bg-brand" />
            Kontakt
          </p>
          <h1
            id="page-title"
            className="text-[clamp(1.875rem,1.2rem+2.4vw,3.25rem)] font-medium leading-[1.06] tracking-[-0.04em] text-balance"
          >
            <span className="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
              <span className="k-line block" style={d(0.08)}>
                Lassen Sie uns sprechen.
              </span>
            </span>
          </h1>
          <p
            className="k-up mx-auto mt-4 max-w-[40.625rem] text-[clamp(0.9375rem,0.92rem+0.1vw,1rem)] leading-[1.6] text-ink-soft text-pretty"
            style={d(0.2)}
          >
            Fragen zum Investor Club, zu Inseraten oder zur Makler-Vermittlung? Wir freuen uns auf Ihre Nachricht.
          </p>
        </header>

        {/* B — one connected card: equal heights via grid stretch, no gap between panels */}
        <div
          className="k-up mt-[var(--heading-gap)] grid border border-line lg:grid-cols-[minmax(0,40fr)_minmax(0,60fr)]"
          style={d(0.3)}
        >
          {/* Information panel (second on mobile/tablet so the form comes first) */}
          <div className="order-2 flex flex-col border-t border-line bg-stone p-5 md:p-7 lg:order-1 lg:border-t-0 lg:border-r lg:p-8">
            <h2 className="k-up text-[1.125rem] font-medium tracking-[-0.015em]" style={d(0.45)}>
              Kontakt
            </h2>

            <div className="k-photo group/photo relative mt-4 aspect-[16/9] overflow-hidden bg-line md:aspect-[3/1] lg:aspect-auto lg:h-[clamp(10rem,13vw,12rem)]" style={d(0.4)}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1440px) 454px, (min-width: 1024px) 34vw, (min-width: 768px) 700px, 100vw"
                className="object-cover object-[50%_55%] transition-transform duration-[650ms] ease-premium [@media(hover:hover)_and_(pointer:fine)]:group-hover/photo:scale-[1.03] motion-reduce:!scale-100"
              />
              <span className="absolute bottom-2.5 right-2.5 rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
                Symbolbild
              </span>
            </div>

            <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:mt-auto lg:grid-cols-1 lg:gap-4 lg:pt-6">
              <div className="k-up" style={d(0.52)}>
                <dt className="eyebrow">E-Mail</dt>
                <dd className="mt-1.5">
                  <a href={`mailto:${company.emailContact}`} className="link-underline pb-0.5 text-[1.0625rem] font-medium">
                    {company.emailContact}
                  </a>
                </dd>
              </div>
              <div className="k-up" style={d(0.58)}>
                <dt className="eyebrow">Anschrift</dt>
                <dd className="mt-1.5 text-[0.9375rem] leading-[1.6]">
                  {company.legalName}
                  <br />
                  {company.street}, {company.zip} {company.city}
                </dd>
              </div>
            </dl>
          </div>

          {/* Form panel */}
          <div className="order-1 bg-paper p-5 md:p-7 lg:order-2 lg:p-8">
            <div className="k-up flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6" style={d(0.4)}>
              <h2 className="text-[clamp(1.375rem,1.25rem+0.4vw,1.625rem)] font-medium tracking-[-0.025em]">Nachricht schreiben</h2>
              <p className="text-[0.9375rem] text-ink-soft">Wir antworten in der Regel per E-Mail.</p>
            </div>
            <div className="k-form mt-5">
              <Suspense fallback={null}>
                <ContactForm />
              </Suspense>
            </div>
          </div>
        </div>
      </div>

      {/* Page-scoped entrance (≈1.3 s in total). */}
      <style>{`
        @keyframes k-up { from { opacity: 0; transform: translateY(10px); } }
        @keyframes k-line { from { transform: translateY(105%); } }
        @keyframes k-photo { from { clip-path: inset(0 0 100% 0); } }
        @keyframes k-img { from { transform: scale(1.04); } }
        .kontakt .k-up { animation: k-up 0.45s var(--ease-premium) backwards; animation-delay: var(--k-d, 0s); }
        .kontakt .k-line { animation: k-line 0.65s var(--ease-premium) backwards; animation-delay: var(--k-d, 0s); }
        .kontakt .k-photo { animation: k-photo 0.7s var(--ease-premium) backwards; animation-delay: var(--k-d, 0s); }
        .kontakt .k-photo img { animation: k-img 0.75s var(--ease-premium) backwards; animation-delay: var(--k-d, 0s); }
        .kontakt .k-form form > * { animation: k-up 0.42s var(--ease-premium) backwards; }
        .kontakt .k-form form > :nth-child(1) { animation-delay: 0.48s; }
        .kontakt .k-form form > :nth-child(2) { animation-delay: 0.54s; }
        .kontakt .k-form form > :nth-child(3) { animation-delay: 0.6s; }
        .kontakt .k-form form > :nth-child(4) { animation-delay: 0.66s; }
        .kontakt .k-form form > :nth-child(5) { animation-delay: 0.72s; }
        .kontakt .k-form form > :nth-child(6) { animation-delay: 0.78s; }
        .kontakt .k-form form > :nth-child(n + 7) { animation-delay: 0.84s; }
        @media (prefers-reduced-motion: reduce) {
          .kontakt .k-up, .kontakt .k-line, .kontakt .k-photo, .kontakt .k-photo img, .kontakt .k-form form > * { animation: none; }
        }
      `}</style>
    </section>
  );
}
