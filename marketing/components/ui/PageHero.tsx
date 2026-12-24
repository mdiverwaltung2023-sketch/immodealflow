import type { ReactNode } from "react";
import type { ImageKey } from "@/content/images";
import { EditorialImage } from "./EditorialImage";
import { Reveal, RevealHeadline } from "./Reveal";

/** Hero for internal pages: headline left, image right (or below on mobile). */
export function PageHero({
  eyebrow,
  title,
  lead,
  image,
  children,
  badges,
}: {
  eyebrow: string;
  title: string[];
  lead: string;
  image?: ImageKey;
  children?: ReactNode;
  badges?: string[];
}) {
  return (
    <section className="pb-16 pt-[calc(var(--header-h)+2.5rem)] lg:pb-24 lg:pt-[calc(var(--header-h)+4rem)]" aria-labelledby="page-title">
      <div className="container-site grid grid-cols-12 gap-x-6 gap-y-12">
        <div className={`col-span-12 flex flex-col ${image ? "lg:col-span-6" : "lg:col-span-9"}`}>
          <Reveal y={12}>
            <p className="eyebrow mb-6 flex items-center gap-3">
              <span aria-hidden className="size-1.5 rounded-full bg-brand" />
              {eyebrow}
            </p>
          </Reveal>
          <RevealHeadline as="h1" id="page-title" lines={title} className="text-[clamp(2.5rem,1.5rem+4vw,5.25rem)] font-medium leading-[1] tracking-[-0.045em]" />
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-xl text-lead text-ink-soft">{lead}</p>
            {children && <div className="mt-9 flex flex-wrap gap-3">{children}</div>}
            {badges && (
              <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] font-medium">
                {badges.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <span aria-hidden className="h-px w-3 bg-brand" />
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
        {image && (
          <div className="col-span-12 lg:col-span-5 lg:col-start-8">
            <EditorialImage image={image} ratio="aspect-[4/5] lg:aspect-[4/4.6]" sizes="(min-width: 1024px) 40vw, 100vw" priority label parallax={4} />
          </div>
        )}
      </div>
    </section>
  );
}
