"use client";

import Image from "next/image";
import Link from "next/link";
import { appLinks, company } from "@/content/site";
import { heroSlides } from "@/content/home";
import { ButtonLink } from "@/components/ui/Button";
import { RevealHeadline } from "@/components/ui/Reveal";
import { DealPreview } from "./DealPreview";
import { HeroCarousel } from "./HeroCarousel";

/** Entrance timeline (ms from page load). */
const T = { label: 0, line1: 150, lineStagger: 150, copy: 500, cta1: 650, cta2: 750, seller: 850 };
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

export function HomeHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="pt-[calc(var(--header-h)+2.5rem)] lg:pt-[calc(var(--header-h)+4rem)]"
    >
      <div className="container-site grid grid-cols-12 gap-x-6 gap-y-10 pb-10 lg:items-center lg:gap-x-12 lg:pb-16">
        <div className="col-span-12 lg:col-span-6 xl:col-span-7">
          <p className="eyebrow hero-enter-x mb-6 flex items-center gap-3" style={d(T.label)}>
            <span aria-hidden className="size-1.5 rounded-full bg-brand" />
            {company.tagline}
          </p>
          <RevealHeadline
            as="h1"
            id="hero-title"
            lines={["Immobilien", "mit Perspektive."]}
            className="text-hero font-medium"
            trigger="mount"
            fade
            delay={T.line1 / 1000}
            stagger={T.lineStagger / 1000}
            lineDuration={1}
          />
          <p className="hero-enter mt-7 max-w-lg text-lead text-ink-soft" style={d(T.copy)}>
            Wissen, bis wohin sich ein Gebot lohnt: Bietlimit, Deal‑Radar und Versteigerungstermine für Investoren. Inserieren ist für
            Verkäufer und Vermieter kostenlos.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={appLinks.signUp} hoverLift className="hero-enter" style={d(T.cta1)}>
              Kostenlos starten
            </ButtonLink>
            <ButtonLink href="/pricing" variant="secondary" arrow={false} hoverLift className="hero-enter" style={d(T.cta2)}>
              Investor Club ansehen
            </ButtonLink>
          </div>
          <Link
            href="/verkaufen"
            className="link-underline-swipe hero-enter mt-7 inline-block pb-0.5 text-[0.875rem] font-medium"
            style={d(T.seller)}
          >
            Sie verkaufen eine Immobilie? Selbst, hybrid oder Makler →
          </Link>
        </div>
        <div className="hero-enter relative col-span-12 overflow-hidden bg-brand p-4 sm:p-8 lg:col-span-6 xl:col-span-5" style={d(T.copy)}>
          <Image
            src="/brand/emblem-white-gross.png"
            alt=""
            width={560}
            height={574}
            className="hero-emblem pointer-events-none absolute -right-28 -top-24 w-[24rem] max-w-none opacity-20 sm:w-[30rem]"
          />
          <div className="relative mb-5 flex items-center gap-4 text-paper sm:mb-7">
            <Image src="/brand/emblem-white-gross.png" alt="" width={64} height={66} className="hero-emblem size-14 sm:size-16" priority />
            <p className="text-[1.125rem] font-medium leading-snug">
              Bis wohin lohnt
              <br />
              sich das Gebot?
            </p>
          </div>
          <DealPreview className="relative" />
          <p className="relative mt-4 text-[0.875rem] font-medium text-paper">Ziehen Sie am Regler. So arbeitet das Bietlimit in der App.</p>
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
