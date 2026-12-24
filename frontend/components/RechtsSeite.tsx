// Gemeinsamer Rahmen fuer Impressum und Datenschutzerklaerung (oeffentlich, ohne App-Shell).

import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import type { ReactNode } from "react";

// Anbieter: vorerst MD Baukonzept UG (Entwicklung laeuft dort); spaeter Infinity Real Estate UG.
// Bei einem Wechsel nur diesen Block anpassen.
export const ANBIETER = {
  firma: "MD Baukonzept UG (haftungsbeschränkt)",
  strasse: "St.-Anton-Str. 116",
  ort: "47798 Krefeld",
  land: "Deutschland",
  vertreten: "Marco Dahm (Geschäftsführer)",
  email: "info@infinity-oikos.com",
  register: "Amtsgericht Krefeld, HRB 18591"
};

export function RechtsSeite({ titel, stand, children }: { titel: string; stand?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link href="/" aria-label="Zur Startseite"><BrandLogo size={26} /></Link>
          <nav className="flex gap-4 text-xs text-zinc-500">
            <Link href="/impressum" className="hover:text-indigo-700">Impressum</Link>
            <Link href="/datenschutz" className="hover:text-indigo-700">Datenschutz</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <p className="eyebrow">Rechtliches</p>
        <h1 className="mt-4 text-4xl text-ink">{titel}</h1>
        <div className="rechtstext mt-8 space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 text-sm leading-relaxed text-zinc-700 shadow-sm sm:p-10 [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-zinc-900 [&_h2:first-child]:mt-0 [&_a]:text-indigo-600 [&_a]:underline [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
        {stand ? <p className="mt-4 text-xs text-zinc-400">Stand: {stand}</p> : null}
      </main>
    </div>
  );
}

export function AnbieterBlock() {
  return (
    <p>
      {ANBIETER.firma}<br />{ANBIETER.strasse}<br />{ANBIETER.ort}<br />{ANBIETER.land}
    </p>
  );
}
