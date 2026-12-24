import { appLinks } from "@/content/site";
import type { ImageKey } from "@/content/images";
import { EditorialImage } from "@/components/ui/EditorialImage";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal, RevealHeadline } from "@/components/ui/Reveal";

/** Closing CTA — asymmetrical composition, masked reveal + parallax. */
export function FinalCta({
  title = ["Bereit, bessere", "Deals zu sehen?"],
  text = "Kostenlos starten, Profil anlegen, Markt erkunden — den Investor Club können Sie jederzeit dazubuchen.",
  primary = { label: "Kostenlos registrieren", href: appLinks.signUp },
  secondary = { label: "Kontakt aufnehmen", href: "/kontakt" },
  imageA = "ornateStreet",
  imageB = "forestHouse",
}: {
  title?: string[];
  text?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  imageA?: ImageKey;
  imageB?: ImageKey;
}) {
  return (
    <section className="section pb-[var(--section-gap)]" aria-labelledby="cta-title">
      <div className="container-site grid grid-cols-12 items-end gap-x-6 gap-y-12">
        <div className="col-span-12 lg:col-span-6">
          <RevealHeadline id="cta-title" lines={title} flow className="text-section font-medium text-balance" />
          <Reveal delay={0.12}>
            <p className="mt-8 max-w-md text-lead text-ink-soft">{text}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href={primary.href}>{primary.label}</ButtonLink>
              <ButtonLink href={secondary.href} variant="secondary">{secondary.label}</ButtonLink>
            </div>
          </Reveal>
        </div>
        <div className="col-span-12 grid grid-cols-12 items-end gap-x-4 lg:col-span-6">
          <EditorialImage image={imageA} ratio="aspect-[3/4]" sizes="(min-width: 1024px) 28vw, 58vw" parallax={5} className="col-span-7" />
          <EditorialImage image={imageB} ratio="aspect-square" sizes="(min-width: 1024px) 20vw, 40vw" reveal="left" className="col-span-5 mb-12" />
        </div>
      </div>
    </section>
  );
}
