"use client";

import Link from "next/link";
import { appLinks, company } from "@/content/site";
import { heroSlides } from "@/content/home";
import { ButtonLink } from "@/components/ui/Button";
import { RevealHeadline } from "@/components/ui/Reveal";
import { HeroCarousel } from "./HeroCarousel";

/** Entrance timeline (ms from page load). */
const T = { label: 0, line1: 150, lineStagger: 150, sub: 400, copy: 500, cta1: 650, cta2: 750, seller: 850 };
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function HomeHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+4rem)]"
    >
      <div className="container-site grid grid-cols-12 gap-x-6 gap-y-8 pb-10 lg:pb-14">
        <div className="col-span-12 lg:col-span-8">
          <div>
            <p className="eyebrow hero-enter-x mb-6 flex items-center gap-3" style={d(T.label)}>
              <span aria-hidden className="size-1.5 rounded-full bg-ink" />
              {company.tagline}
            </p>
          </div>
          <div>
            <RevealHeadline
              as="h1"
              id="hero-title"
              lines={["Immobilien", "mit Perspektive."]}
              className="text-display font-medium"
              trigger="mount"
              fade
              delay={T.line1 / 1000}
              stagger={T.lineStagger / 1000}
              lineDuration={1}
            />
          </div>
        </div>
        <div className="col-span-12 flex flex-col justify-end lg:col-span-4">
          <div>
            <p className="hero-enter text-[1.125rem] font-semibold tracking-[-0.01em]" style={d(T.sub)}>
              Räume für heute. Werte für morgen.
            </p>
            <p className="hero-enter mt-3 max-w-sm text-ink-soft" style={d(T.copy)}>
              Off-Market-Zugang und KI-Bietlimit für Investoren. Kostenlose Inserate für Verkäufer und Vermieter.
              Eine faire, AGG-konforme Wohnungssuche für Mieter.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href={appLinks.signUp} hoverLift className="hero-enter" style={d(T.cta1)}>
                Kostenlos starten
              </ButtonLink>
              <ButtonLink href="/pricing" variant="secondary" arrow={false} hoverLift className="hero-enter" style={d(T.cta2)}>
                Investor Club ansehen
              </ButtonLink>
            </div>
            <Link
              href="/verkaufen"
              className="link-underline-swipe hero-enter mt-6 inline-block pb-0.5 text-[0.875rem] font-medium"
              style={d(T.seller)}
            >
              Sie verkaufen eine Immobilie? Selbst, hybrid oder Makler →
            </Link>
          </div>
        </div>
      </div>
      <HeroCarousel slides={heroSlides} />
      {/* Without JavaScript, show the headline and carousel without their entrance states */}
      <noscript>
        <style>{`[data-hero-anim]{opacity:1!important;transform:none!important}[data-hero-mask]{clip-path:none!important}`}</style>
      </noscript>
    </section>
  );
}
