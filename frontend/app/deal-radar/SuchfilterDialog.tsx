"use client";

// Ein Suchfilter des Deal-Radars: wo, was, bis welchem Preis – und in welchen Portalen er eingeschaltet ist.
// Gespeichert wird die ganze Filterliste ueber PUT /radar/vorlieben { filter } (macht das Dashboard).

import { useState } from "react";
import { ARTEN, LAND_NAME, QUELLEN, REGEL_VORLAGE_FLIP, type Gebiet, type QuelleId, type RegelSatz, type Suchfilter } from "./typen";

function zahl(s: string): number | null {
  const n = Number(s.replace(/\./g, "").replace(/\s|€/g, "").replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
const tausend = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("de-DE"));

const BEDINGUNGEN: [keyof RegelSatz, string, string][] = [
  ["minWohnflaeche", "Wohnfläche von (m²)", "z. B. 45"],
  ["maxWohnflaeche", "Wohnfläche bis (m²)", "z. B. 65"],
  ["maxEinsatz", "Gesamteinsatz höchstens (€)", "Kauf + Nebenkosten + Sanierung"],
  ["minGewinn", "Flip-Gewinn mindestens (€, vor Steuern)", "z. B. 15.000"],
  ["maxEinsatzAnteil", "Einsatz höchstens … % vom Verkaufspreis", "z. B. 75"],
  ["minVerkaufQm", "Verkaufspreis saniert mindestens (€/m²)", "z. B. 1.600"],
  ["maxSanierungQm", "Sanierung höchstens (€/m²)", "z. B. 500"]
];

export default function SuchfilterDialog({ filter, neu, portale, speichert, onSpeichern, onLoeschen, onClose }: {
  filter: Suchfilter;
  neu: boolean;
  portale: QuelleId[];
  speichert: boolean;
  onSpeichern: (f: Suchfilter) => void;
  onLoeschen?: () => void;
  onClose: () => void;
}) {
  const [f, setF] = useState<Suchfilter>(filter);
  const [regionen, setRegionen] = useState(filter.regionen.join(", "));
  const [fehler, setFehler] = useState<string | null>(null);
  const hatBedingung = BEDINGUNGEN.some(([k]) => filter[k] != null);
  const [mehr, setMehr] = useState(hatBedingung);

  function speichern() {
    const regs = regionen.split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
    if (!f.name.trim()) { setFehler("Bitte einen Namen für den Suchfilter angeben."); return; }
    if (f.homePlz && !/^\d{5}$/.test(f.homePlz)) { setFehler("Bitte eine fünfstellige PLZ angeben."); return; }
    if (f.gebiet === "UMKREIS" && !f.homePlz && regs.length === 0) { setFehler("Bitte einen Standort (PLZ) oder mindestens eine Region angeben."); return; }
    if (f.gebiet === "LAENDER" && f.laender.length === 0 && regs.length === 0) { setFehler("Bitte mindestens ein Bundesland wählen."); return; }
    onSpeichern({ ...f, name: f.name.trim(), homePlz: f.homePlz || null, regionen: regs });
  }

  const feld = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums outline-none focus:border-indigo-400";
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-900/40 p-4 pt-16" onClick={onClose}>
      <div className="w-full max-w-2xl space-y-5 rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="text-lg font-semibold text-zinc-900">{neu ? "Neuer Suchfilter" : "Suchfilter bearbeiten"}</div>
            <div className="text-sm text-zinc-500">Eine Suche mit Namen. Sie schalten sie je Portal an oder ab.</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900" aria-label="Schließen">✕</button>
        </div>

        <label className="block text-xs text-zinc-500">Name
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} placeholder="z. B. MFH Ruhrgebiet bis 150.000" className={`${feld} mt-1`} />
        </label>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Was?</div>
          <div className="flex flex-wrap gap-2">
            {ARTEN.map((a) => {
              const an = f.arten.includes(a.id);
              return (
                <button key={a.id} type="button" onClick={() => setF({ ...f, arten: an ? f.arten.filter((x) => x !== a.id) : [...f.arten, a.id] })}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${an ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}>
                  {a.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-zinc-500">Kaufpreis von (€)
              <input value={tausend(f.minPreis)} onChange={(e) => setF({ ...f, minPreis: zahl(e.target.value) })} inputMode="numeric" placeholder="leer = keine Untergrenze" className={`${feld} mt-1`} />
            </label>
            <label className="block text-xs text-zinc-500">Kaufpreis bis (€)
              <input value={tausend(f.maxPreis)} onChange={(e) => setF({ ...f, maxPreis: zahl(e.target.value) })} inputMode="numeric" placeholder="z. B. 150.000" className={`${feld} mt-1`} />
            </label>
          </div>
          <p className="mt-1 text-[11px] text-zinc-400">Kaufpreis = was Sie voraussichtlich zahlen: bei Versteigerungen 70 % des Verkehrswerts, bei Anzeigen 93–95 % des Angebots.</p>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Wo?</div>
          <div className="mb-3 grid grid-cols-3 gap-2">
            {([["UMKREIS", "Umkreis", "um einen Ort"], ["LAENDER", "Bundesländer", "ein oder mehrere"], ["BUNDESWEIT", "Bundesweit", "ganz Deutschland"]] as [Gebiet, string, string][]).map(([k, t, u]) => (
              <button key={k} type="button" onClick={() => setF({ ...f, gebiet: k })}
                className={`rounded-xl border p-2 text-left ${f.gebiet === k ? "border-indigo-400 bg-indigo-50" : "border-zinc-200 hover:border-zinc-300"}`}>
                <div className="text-sm font-semibold text-zinc-900">{t}</div>
                <div className="text-[11px] text-zinc-500">{u}</div>
              </button>
            ))}
          </div>
          {f.gebiet === "LAENDER" ? (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {Object.entries(LAND_NAME).sort((a, b) => a[1].localeCompare(b[1], "de")).map(([id, name]) => {
                const an = f.laender.includes(id);
                return (
                  <button key={id} type="button" onClick={() => setF({ ...f, laender: an ? f.laender.filter((x) => x !== id) : [...f.laender, id] })}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${an ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}>
                    {name}
                  </button>
                );
              })}
            </div>
          ) : null}
          {f.gebiet === "UMKREIS" ? (
            <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
              <label className="block text-xs text-zinc-500">Mittelpunkt (PLZ)
                <input value={f.homePlz ?? ""} onChange={(e) => setF({ ...f, homePlz: e.target.value.trim() })} inputMode="numeric" maxLength={5} placeholder="z. B. 45127" className={`${feld} mt-1`} />
              </label>
              <label className="block text-xs text-zinc-500">Umkreis: <b className="text-zinc-900">{f.radiusKm ?? 50} km</b>
                <input type="range" min={10} max={300} step={5} value={f.radiusKm ?? 50} onChange={(e) => setF({ ...f, radiusKm: Number(e.target.value) })} className="mt-3 w-full accent-indigo-600" />
              </label>
            </div>
          ) : null}
          {f.gebiet !== "BUNDESWEIT" ? (
            <label className="mt-3 block text-xs text-zinc-500">Zusätzliche Regionen (optional, kommagetrennt: Städte, PLZ-Anfänge, „NRW“)
              <input value={regionen} onChange={(e) => setRegionen(e.target.value)} placeholder="z. B. Essen, Duisburg, Bochum, 44" className={`${feld} mt-1`} />
            </label>
          ) : null}
        </div>

        <div>
          <button type="button" onClick={() => setMehr(!mehr)} className="text-xs font-semibold uppercase tracking-wide text-zinc-500 hover:text-zinc-800">
            Weitere Bedingungen (optional) {mehr ? "▲" : "▼"}
          </button>
          {mehr ? (
            <div className="mt-2">
              <p className="mb-2 text-[11px] text-zinc-500">Leeres Feld = keine Bedingung. Einsatz, Gewinn und Preise je m² beruhen auf der KI-Schätzung.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {BEDINGUNGEN.map(([k, titel, ph]) => (
                  <label key={k} className="block text-xs text-zinc-500">{titel}
                    <input value={tausend(f[k])} onChange={(e) => setF({ ...f, [k]: zahl(e.target.value) })} inputMode="numeric" placeholder={ph} className={`${feld} mt-1`} />
                  </label>
                ))}
              </div>
              <button type="button" onClick={() => setF({ ...f, ...REGEL_VORLAGE_FLIP })} className="mt-2 text-[11px] text-indigo-600 hover:underline"
                title="45–65 m², Einsatz höchstens 85.000 € und 75 % des Verkaufspreises, Gewinn mindestens 15.000 €">
                Vorlage „Fix &amp; Flip mit kleinem Kapital“ einsetzen
              </button>
            </div>
          ) : null}
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Eingeschaltet bei</div>
          <div className="flex flex-wrap gap-2">
            {portale.map((p) => {
              const q = QUELLEN.find((x) => x.id === p)!;
              const an = f.portale.includes(p);
              return (
                <button key={p} type="button" onClick={() => setF({ ...f, portale: an ? f.portale.filter((x) => x !== p) : [...f.portale, p] })}
                  className="rounded-full border px-3 py-1.5 text-xs font-medium"
                  style={an ? { background: q.farbe, borderColor: q.farbe, color: "#fff" } : { background: "#fff", borderColor: "#d4d4d8", color: "#52525b" }}>
                  {an ? "✓ " : ""}{q.name}
                </button>
              );
            })}
          </div>
        </div>

        {fehler ? <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{fehler}</div> : null}

        <div className="flex flex-wrap items-center gap-2">
          {onLoeschen ? <button type="button" onClick={onLoeschen} disabled={speichert} className="rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50">Löschen</button> : null}
          <span className="flex-1" />
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100">Abbrechen</button>
          <button type="button" onClick={speichern} disabled={speichert} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {speichert ? "Speichert …" : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}
