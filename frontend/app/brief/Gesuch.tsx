"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { sendeBrief } from "./aktionen";
import type { Brief, Felder } from "./typen";

// Schluessel wie in Eidos (modules/briefe/investor.py), dort wird geprueft
const PREISE = [["500", "bis 500.000 €"], ["1000", "bis 1 Mio. €"], ["1500", "bis 1,5 Mio. €"], ["3000", "bis 3 Mio. €"],
  ["5000", "bis 5 Mio. €"], ["10000", "bis 10 Mio. €"], ["0", "keine Obergrenze"]];
const FINANZIERUNG = [["eigen", "Eigenkapital vorhanden"], ["bank", "Finanzierung mit der Bank besprochen"], ["offen", "noch offen"]];

const FELD = "mt-1.5 block w-full border border-line bg-white px-3 py-3 text-base text-ink focus:border-brand focus:outline-none";

function Frage({ titel, hinweis, children }: { titel: string; hinweis?: string; children: ReactNode }) {
  return (
    <label className="block text-[0.9375rem] font-semibold text-ink">
      {titel}
      {hinweis ? <span className="block text-sm font-normal text-ink-soft">{hinweis}</span> : null}
      {children}
    </label>
  );
}

function Wahl({ name, wert, optionen }: { name: string; wert: string; optionen: string[][] }) {
  return (
    <select name={name} required defaultValue={wert} className={FELD}>
      <option value="">Bitte wählen</option>
      {optionen.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}

export function Gesuch({ t, brief }: { t: string; brief: Brief }) {
  const [gesuch, setGesuch] = useState<Felder | null>(brief.gesuch);
  const [offen, setOffen] = useState(!brief.gesuch);
  const [busy, setBusy] = useState(false);
  const [fehler, setFehler] = useState("");
  const [weg, setWeg] = useState(brief.abgemeldet);
  const w = gesuch ?? { ort: brief.ort, we_von: null, we_bis: null, preis: "", finanzierung: "", name: brief.name, email: "" };

  async function senden(aktion: "profil" | "loeschen" | "stopp", felder?: Record<string, string>) {
    setBusy(true);
    setFehler("");
    const r = await sendeBrief(t, aktion, felder);
    setBusy(false);
    if (r.fehler) return setFehler(r.fehler);
    setGesuch(r.gesuch ?? null);
    setOffen(!r.gesuch);
    if (aktion === "stopp") setWeg(true);
  }

  function absenden(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void senden("profil", Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])));
  }

  if (weg) return <p className="bg-stone p-6 text-ink">Sie bekommen keine weitere Post von uns, und Ihr Gesuch ist nicht eingetragen.</p>;

  return (
    <div>
      {gesuch && !offen ? (
        <div className="border border-line bg-white p-6">
          <h3 className="text-xl text-ink">Ihr Gesuch ist eingetragen</h3>
          <p className="mt-2 text-ink-soft">
            Sie suchen in {gesuch.ort}. Passende Angebote gehen an {gesuch.email}.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => setOffen(true)} className="border border-ink px-4 py-2.5 font-semibold text-ink">Gesuch ändern</button>
            <button type="button" disabled={busy} onClick={() => senden("loeschen")} className="px-4 py-2.5 font-semibold text-ink-soft underline">Gesuch löschen</button>
          </div>
          {fehler ? <p role="alert" className="mt-4 text-red-700">{fehler}</p> : null}
        </div>
      ) : (
        <form onSubmit={absenden} className="space-y-5 border border-line bg-white p-6">
          <Frage titel="Wo suchen Sie?" hinweis="Städte oder Region, zum Beispiel: Krefeld, Duisburg">
            <input name="ort" required maxLength={200} defaultValue={w.ort} className={FELD} />
          </Frage>
          <fieldset>
            <legend className="text-[0.9375rem] font-semibold text-ink">Wie viele Wohnungen soll das Haus haben?</legend>
            <p className="text-sm text-ink-soft">Leer lassen, wenn die Größe egal ist.</p>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <label className="text-sm text-ink-soft">von<input name="we_von" type="number" min={1} max={2000} defaultValue={w.we_von ?? ""} className={FELD} /></label>
              <label className="text-sm text-ink-soft">bis<input name="we_bis" type="number" min={1} max={2000} defaultValue={w.we_bis ?? ""} className={FELD} /></label>
            </div>
          </fieldset>
          <Frage titel="Was darf es kosten?"><Wahl name="preis" wert={w.preis} optionen={PREISE} /></Frage>
          <Frage titel="Wie weit ist Ihre Finanzierung?"><Wahl name="finanzierung" wert={w.finanzierung} optionen={FINANZIERUNG} /></Frage>
          <Frage titel="Ihre E-Mail-Adresse" hinweis="Dorthin schreiben Makler Ihnen.">
            <input name="email" type="email" required maxLength={255} autoComplete="email" defaultValue={w.email} className={FELD} />
          </Frage>
          <Frage titel="Ansprechpartner" hinweis="Freiwillig">
            <input name="name" maxLength={120} autoComplete="name" defaultValue={w.name} className={FELD} />
          </Frage>
          <label className="flex gap-3 text-sm leading-relaxed text-ink-soft">
            <input type="checkbox" name="consent" value="1" required className="mt-1 h-5 w-5 shrink-0 accent-[#b0452a]" />
            <span>{brief.einwilligung}</span>
          </label>
          {fehler ? <p role="alert" className="text-red-700">{fehler}</p> : null}
          <button disabled={busy} className="w-full border border-ink px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-50">
            {busy ? "Wird gespeichert …" : gesuch ? "Änderungen speichern" : "Gesuch eintragen"}
          </button>
        </form>
      )}
      <button type="button" disabled={busy} onClick={() => senden("stopp")} className="mt-5 text-sm text-ink-soft underline">
        Keine weitere Post von Oikos
      </button>
    </div>
  );
}
