import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { ZielMerken } from "@/components/ZielMerken";

const WEBSITE = "https://www.infinityoikos.com";
/** Symbolfotos (Unsplash-Lizenz), ausgeliefert über die eigene Domain. */
const FOTO = {
  anmelden: { src: "https://images.unsplash.com/photo-1722942116386-84a8d233d686?w=2000&q=80&fm=jpg&fit=max", alt: "Heller Altbau-Wohnraum mit Fischgrätparkett, Stuckrosette, hohem Sprossenfenster mit hellen Vorhängen und einem Sofa in Naturtönen" },
  registrieren: { src: "https://images.unsplash.com/photo-1513584684374-8bab748fbf90?w=2000&q=80&fm=jpg&fit=max", alt: "Zweigeschossige Villa mit großen, warm beleuchteten Glasflächen in der Dämmerung" }
};

/** Geteilte Anmeldekarte nach Rahkis Entwurf: Foto links, Formular rechts. */
export function AuthSeite({ art, titel, text, children }: { art: keyof typeof FOTO; titel: string; text: string; children: ReactNode }) {
  const foto = FOTO[art];
  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas p-3 sm:p-6 lg:px-10 lg:py-7">
      <ZielMerken />
      <div className="grid w-full max-w-[1200px] border border-line bg-white p-2 sm:p-3 lg:min-h-[min(760px,calc(100dvh-3.5rem))] lg:grid-cols-[48fr_52fr]">
        <div className="relative h-[200px] overflow-hidden bg-night sm:h-[280px] lg:h-auto">
          <Image src={foto.src} alt={foto.alt} fill priority sizes="(min-width: 1024px) 48vw, 100vw" className="object-cover" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <span className="absolute right-3 top-3 bg-white/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">Symbolbild</span>
          <p className="absolute inset-x-0 bottom-0 p-5 text-[1.875rem] font-medium leading-[1.02] tracking-[-0.04em] text-white sm:p-8 sm:text-[2.5rem] lg:p-10 lg:text-[3rem]">
            Immobilien.
            <br />
            Neue Möglichkeiten.
          </p>
        </div>

        <div className="flex flex-col px-3 pb-5 pt-8 sm:px-8 sm:pb-8 lg:px-12 xl:px-16">
          <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center">
            <a href={WEBSITE} className="self-start"><BrandLogo size={26} /></a>
            <h1 className="mt-8 text-[1.75rem] font-medium leading-[1.15] tracking-[-0.025em] lg:text-[2rem]">{titel}</h1>
            <p className="mb-8 mt-2 text-sm text-ink-soft">{text}</p>
            {children}
          </div>
          <nav aria-label="Rechtliches" className="mx-auto mt-8 flex w-full max-w-[400px] flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
            <Link href="/impressum" className="hover:text-ink">Impressum</Link>
            <Link href="/datenschutz" className="hover:text-ink">Datenschutz</Link>
            <a href={WEBSITE} className="hover:text-ink">Startseite</a>
            <span className="ml-auto">© {new Date().getFullYear()} Infinity Oikos</span>
          </nav>
        </div>
      </div>
    </div>
  );
}
