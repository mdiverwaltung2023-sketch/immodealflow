import type { ReactNode } from "react";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { Reveal, RevealHeadline } from "@/components/ui/Reveal";
import { mietenHero } from "@/content/mieten";

/**
 * Compact hero for /mieten only (the shared PageHero used by /pricing and
 * /verkaufen stays untouched). Same building blocks and entrance animations as
 * PageHero: eyebrow + masked headline reveal, fade-in copy, clip-reveal photo.
 * Text ≈48 % / photo ≈52 %, vertically centred; the photo frame is landscape and
 * viewport-aware on desktop so the whole hero fits below the sticky header.
 */
export function MietenHero({ children }: { children?: ReactNode }) {
  const { eyebrow, title, lead, badges } = mietenHero;
  return (
    <section
      className="pb-[var(--section-y)] pt-[calc(var(--header-h)+2rem)] lg:pb-10 lg:pt-[calc(var(--header-h)+1.75rem)]"
      aria-labelledby="page-title"
    >
      <div className="container-site grid gap-y-10 lg:grid-cols-[minmax(0,48fr)_minmax(0,52fr)] lg:items-center lg:gap-x-14 xl:gap-x-20">
        <div className="flex flex-col">
          <Reveal y={12}>
            <p className="eyebrow mb-5 flex items-center gap-3">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {eyebrow}
            </p>
          </Reveal>
          <RevealHeadline
            as="h1"
            id="page-title"
            lines={title}
            className="text-[clamp(2.375rem,1.1rem+2.6vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.04em]"
          />
          <Reveal delay={0.2}>
            <p className="mt-5 max-w-[30rem] text-[clamp(1rem,0.95rem+0.2vw,1.125rem)] leading-[1.6] text-ink-soft">
              {lead}
            </p>
            {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] font-medium">
              {badges.map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span aria-hidden className="h-px w-3 bg-brand" />
                  {b}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <EditorialImage
          image="mietenHeroInterior"
          ratio="aspect-[4/3] lg:aspect-auto lg:h-[clamp(20rem,calc(100svh-15rem),28.5rem)]"
          sizes="(min-width: 1440px) 680px, (min-width: 1024px) 50vw, 100vw"
          priority
          label
          parallax={4}
        />
      </div>
    </section>
  );
}
