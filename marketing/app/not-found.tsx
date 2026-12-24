import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="pb-[var(--section-gap)] pt-[calc(var(--header-h)+6rem)]">
      <div className="container-site">
        <p className="eyebrow">Fehler 404</p>
        <h1 className="mt-6 max-w-3xl text-h2 font-medium">Diese Seite gibt es nicht — oder nicht mehr.</h1>
        <p className="mt-6 max-w-md text-ink-soft">Vielleicht hilft Ihnen einer dieser Wege weiter.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/">Zur Startseite</ButtonLink>
          <ButtonLink href="/kontakt" variant="secondary" arrow={false}>Kontakt</ButtonLink>
        </div>
      </div>
    </section>
  );
}
