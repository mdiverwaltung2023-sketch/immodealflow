"use client";

// Vorlieben fuer das Deal-Radar. Schreibt ins Investor-Profil (PUT /radar/vorlieben).
// Leere Felder werden mit dem vorbelegt, was Oikos aus den bisher uebernommenen Versteigerungen kennt.

import { useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { ARTEN, LAND_NAME, QUELLEN, REGELN_LEER, REGEL_VORLAGE_FLIP, regelAktiv, type Gebiet, type QuelleId, type RadarAntwort, type RegelSatz, type Regeln, type Strategie } from "./typen";

function zahl(s: string): number | null {
  const n = Number(s.replace(/\./g, "").replace(/\s|€/g, "").replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}
const tausend = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("de-DE"));

// Zahlenfelder der festen Regeln: [Feld, Beschriftung, Platzhalter]
const REGEL_FELDER: [keyof Omit<RegelSatz, "arten">, string, string][] = [
  ["minPreis", "Kaufpreis von (€)", "z. B. 40.000"],
  ["maxPreis", "Kaufpreis bis (€)", "z. B. 60.000"],
  ["minWohnflaeche", "Wohnfläche von (m²)", "z. B. 45"],
  ["maxWohnflaeche", "Wohnfläche bis (m²)", "z. B. 65"],
  ["maxEinsatz", "Gesamteinsatz höchstens (€)", "Kauf + Nebenkosten + Sanierung"],
  ["minGewinn", "Flip-Gewinn mindestens (€, vor Steuern)", "z. B. 15.000"],
  ["maxEinsatzAnteil", "Einsatz höchstens … % vom Verkaufspreis", "z. B. 75"],
  ["minVerkaufQm", "Verkaufspreis saniert mindestens (€/m²)", "z. B. 1.600"],
  ["maxSanierungQm", "Sanierung höchstens (€/m²)", "z. B. 500"]
];

export default function VorliebenDialog({ vorlieben, eingebettet, quellen, onGespeichert, onClose }: {
  vorlieben: RadarAntwort["vorlieben"];
  quellen?: QuelleId[]; // Portale, die dieses Konto hat (Standard: nur Versteigerungen)
  eingebettet?: boolean;
  onGespeichert: (neu: RadarAntwort["vorlieben"], suchen: boolean) => void;
  onClose?: () => void;
}) {
  const apiFetch = useApiFetch();
  const w = vorlieben.wirksam;
  const [gebiet, setGebiet] = useState<Gebiet>(w.gebiet ?? "UMKREIS");
  const [laender, setLaender] = useState<string[]>(w.laender ?? []);
  const [plz, setPlz] = useState(w.homePlz ?? "");
  const [radius, setRadius] = useState(w.radiusKm ?? 50);
  const [regionen, setRegionen] = useState(w.regionen.join(", "));
  const [min, setMin] = useState(tausend(w.minPreis));
  const [max, setMax] = useState(tausend(w.maxPreis));
  const [arten, setArten] = useState<string[]>(w.arten);
  const [strategie, setStrategie] = useState<Strategie>(w.strategie);
  const [sanierung, setSanierung] = useState(tausend(w.sanierungsbudget));
  const [ek, setEk] = useState(tausend(w.eigenkapital));
  const [steuer, setSteuer] = useState<"PRIVAT" | "GMBH">(w.steuerModus);
  const [ohneTeilung, setOhneTeilung] = useState(w.ohneTeilung);
  const [fehler, setFehler] = useState<string | null>(null);
  const [speichert, setSpeichert] = useState(false);
  // Feste Regeln: ein Satz fuer alle Portale oder je Portal einzeln
  const portale = quellen?.length ? quellen : (["ZVG"] as QuelleId[]);
  const [regeln, setRegeln] = useState<Regeln>({ ...REGELN_LEER, ...(w.regeln ?? {}) });
  const [portal, setPortal] = useState<QuelleId>(portale[0]);
  const regelKey: "alle" | QuelleId = regeln.gleich ? "alle" : portale.includes(portal) ? portal : portale[0];
  const satz = regeln[regelKey];
  const setSatz = (neu: RegelSatz) => setRegeln({ ...regeln, [regelKey]: neu });

  const ausVerhalten = vorlieben.grundlage > 0 && (!vorlieben.gespeichert.homePlz || !vorlieben.gespeichert.maxPreis);

  async function speichern() {
    setFehler(null);
    if (plz && !/^\d{5}$/.test(plz.trim())) { setFehler("Bitte eine fünfstellige PLZ angeben."); return; }
    const regs = regionen.split(/[,;]+/).map((x) => x.trim()).filter(Boolean);
    if (gebiet === "UMKREIS" && !plz.trim() && regs.length === 0) { setFehler("Bitte einen Standort (PLZ) oder mindestens eine Region angeben."); return; }
    if (gebiet === "LAENDER" && laender.length === 0 && regs.length === 0) { setFehler("Bitte mindestens ein Bundesland wählen."); return; }
    setSpeichert(true);
    try {
      const res = await apiFetch("/radar/vorlieben", {
        method: "PUT",
        body: JSON.stringify({
          gebiet, laender, homePlz: plz.trim() || null, radiusKm: radius, regionen: regs,
          minPreis: zahl(min), maxPreis: zahl(max), arten, strategie,
          sanierungsbudget: zahl(sanierung), eigenkapital: zahl(ek), steuerModus: steuer, ohneTeilung, regeln
        })
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string; vorlieben?: RadarAntwort["vorlieben"] };
      if (!res.ok || !j.vorlieben) throw new Error(j.error || `Speichern fehlgeschlagen (${res.status})`);
      onGespeichert(j.vorlieben, true);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Speichern fehlgeschlagen");
    } finally {
      setSpeichert(false);
    }
  }

  const feld = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm tabular-nums outline-none focus:border-indigo-400";
  const inhalt = (
    <div className="space-y-5">
      {ausVerhalten ? (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
          Vorbelegt aus Ihren {vorlieben.grundlage} übernommenen Versteigerungen. Bitte prüfen und speichern.
        </div>
      ) : null}

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Wo?</div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {([["UMKREIS", "Umkreis", "um einen Ort"], ["LAENDER", "Bundesländer", "ein oder mehrere"], ["BUNDESWEIT", "Bundesweit", "ganz Deutschland"]] as [Gebiet, string, string][]).map(([k, t, u]) => (
            <button key={k} type="button" onClick={() => setGebiet(k)}
              className={`rounded-xl border p-2 text-left ${gebiet === k ? "border-indigo-400 bg-indigo-50" : "border-zinc-200 hover:border-zinc-300"}`}>
              <div className="text-sm font-semibold text-zinc-900">{t}</div>
              <div className="text-[11px] text-zinc-500">{u}</div>
            </button>
          ))}
        </div>
        {gebiet === "LAENDER" ? (
          <div className="mb-3">
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(LAND_NAME).sort((a, b) => a[1].localeCompare(b[1], "de")).map(([id, name]) => {
                const an = laender.includes(id);
                return (
                  <button key={id} type="button" onClick={() => setLaender(an ? laender.filter((x) => x !== id) : [...laender, id])}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${an ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}>
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-3 text-[11px]">
              <button type="button" onClick={() => setLaender(Object.keys(LAND_NAME))} className="text-indigo-600 hover:underline">alle</button>
              <button type="button" onClick={() => setLaender([])} className="text-zinc-500 hover:underline">keine</button>
            </div>
          </div>
        ) : null}
        <div className={`grid gap-3 ${gebiet === "UMKREIS" ? "sm:grid-cols-[140px_1fr]" : ""}`}>
          <label className="block text-xs text-zinc-500">{gebiet === "UMKREIS" ? "Standort (PLZ)" : "Wohnort (PLZ, optional – Nähe zählt als Plus)"}
            <input value={plz} onChange={(e) => setPlz(e.target.value)} inputMode="numeric" maxLength={5} placeholder="z. B. 47800" className={`${feld} mt-1 ${gebiet === "UMKREIS" ? "" : "sm:max-w-[160px]"}`} />
          </label>
          {gebiet === "UMKREIS" ? (
            <label className="block text-xs text-zinc-500">Umkreis: <b className="text-zinc-900">{radius} km</b>
              <input type="range" min={10} max={300} step={5} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="mt-3 w-full accent-indigo-600" />
            </label>
          ) : null}
        </div>
        <label className="mt-3 block text-xs text-zinc-500">Zusätzliche Regionen (optional, kommagetrennt: Städte, PLZ-Anfänge, „NRW", Bundesländer)
          <input value={regionen} onChange={(e) => setRegionen(e.target.value)} placeholder="z. B. Leipzig, 40, Wuppertal" className={`${feld} mt-1`} />
        </label>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Wie viel?</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-zinc-500">Kaufpreis von (€)
            <input value={min} onChange={(e) => setMin(e.target.value)} inputMode="numeric" placeholder="z. B. 50.000" className={`${feld} mt-1`} />
          </label>
          <label className="block text-xs text-zinc-500">Kaufpreis bis (€)
            <input value={max} onChange={(e) => setMax(e.target.value)} inputMode="numeric" placeholder="z. B. 400.000" className={`${feld} mt-1`} />
          </label>
          <label className="block text-xs text-zinc-500">Sanierungsbudget je Objekt (€, optional)
            <input value={sanierung} onChange={(e) => setSanierung(e.target.value)} inputMode="numeric" className={`${feld} mt-1`} />
          </label>
          <label className="block text-xs text-zinc-500">Verfügbares Eigenkapital (€, optional)
            <input value={ek} onChange={(e) => setEk(e.target.value)} inputMode="numeric" className={`${feld} mt-1`} />
          </label>
        </div>
        <p className="mt-1 text-[11px] text-zinc-400">Kaufpreis = erwarteter Zuschlag, gerechnet mit 70 % des Verkehrswerts.</p>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Was und wofür?</div>
        <div className="flex flex-wrap gap-2">
          {ARTEN.map((a) => {
            const an = arten.includes(a.id);
            return (
              <button key={a.id} type="button" onClick={() => setArten(an ? arten.filter((x) => x !== a.id) : [...arten, a.id])}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${an ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}>
                {a.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {([["FLIP", "Fix & Flip", "kaufen, sanieren, verkaufen"], ["HOLD", "Buy & Hold", "vermieten, Vermögen aufbauen"], ["BEIDES", "Beides", "das rechnerisch Bessere zeigen"]] as [Strategie, string, string][]).map(([k, t, u]) => (
            <button key={k} type="button" onClick={() => setStrategie(k)}
              className={`rounded-xl border p-2 text-left ${strategie === k ? "border-indigo-400 bg-indigo-50" : "border-zinc-200 hover:border-zinc-300"}`}>
              <div className="text-sm font-semibold text-zinc-900">{t}</div>
              <div className="text-[11px] text-zinc-500">{u}</div>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-700">
          <span className="inline-flex overflow-hidden rounded-lg border border-zinc-200">
            {(["PRIVAT", "GMBH"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setSteuer(m)} className={`px-3 py-1.5 ${steuer === m ? "bg-zinc-900 text-white" : "bg-white"}`}>
                {m === "PRIVAT" ? "Kauf privat" : "Kauf über GmbH"}
              </button>
            ))}
          </span>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={ohneTeilung} onChange={(e) => setOhneTeilung(e.target.checked)} className="accent-indigo-600" />
            Teilungsversteigerungen ausblenden
          </label>
        </div>
      </div>

      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Feste Regeln</div>
        <p className="mb-3 text-[11px] text-zinc-500">Harte Filter: Was eine Regel nicht besteht, erscheint nicht in der Liste. Leeres Feld = Regel aus.</p>
        {portale.length > 1 ? (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-zinc-700">
              <input type="checkbox" checked={regeln.gleich} className="accent-indigo-600"
                onChange={(e) => setRegeln(e.target.checked
                  ? { ...regeln, gleich: true, alle: regelAktiv(regeln.alle) ? regeln.alle : regeln[portal] }
                  : { ...regeln, gleich: false, ...Object.fromEntries(portale.filter((p) => !regelAktiv(regeln[p])).map((p) => [p, regeln.alle])) })} />
              Für alle Portale gleich
            </label>
            {!regeln.gleich ? (
              <span className="inline-flex overflow-hidden rounded-lg border border-zinc-200">
                {portale.map((p) => (
                  <button key={p} type="button" onClick={() => setPortal(p)}
                    className={`px-3 py-1.5 text-xs ${portal === p ? "bg-zinc-900 text-white" : "bg-white text-zinc-700"}`}>
                    {QUELLEN.find((q) => q.id === p)?.kurz}{regelAktiv(regeln[p]) ? " •" : ""}
                  </button>
                ))}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="mb-3 flex flex-wrap gap-2">
          {ARTEN.map((a) => {
            const an = (satz.arten ?? []).includes(a.id);
            return (
              <button key={a.id} type="button"
                onClick={() => setSatz({ ...satz, arten: an ? (satz.arten ?? []).filter((x) => x !== a.id) : [...(satz.arten ?? []), a.id] })}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${an ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"}`}>
                nur {a.label}
              </button>
            );
          })}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {REGEL_FELDER.map(([k, titel, ph]) => (
            <label key={k} className="block text-xs text-zinc-500">{titel}
              <input value={tausend(satz[k])} onChange={(e) => setSatz({ ...satz, [k]: zahl(e.target.value) })} inputMode="numeric" placeholder={ph} className={`${feld} mt-1`} />
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
          <button type="button" onClick={() => setSatz({ ...REGEL_VORLAGE_FLIP })} className="text-indigo-600 hover:underline"
            title="Kleine Wohnung 45–65 m², Einsatz höchstens 85.000 € und 75 % des Verkaufspreises, Gewinn mindestens 15.000 €">
            Vorlage „Fix &amp; Flip mit kleinem Kapital“ einsetzen
          </button>
          {!regeln.gleich && portale.length > 1 ? (
            <button type="button" onClick={() => setRegeln({ ...regeln, ...Object.fromEntries(portale.map((p) => [p, { ...satz }])) })} className="text-indigo-600 hover:underline">
              Diese Regeln auf alle Portale übertragen
            </button>
          ) : null}
          <button type="button" onClick={() => setSatz({})} className="text-zinc-500 hover:underline">Regeln leeren</button>
        </div>
      </div>

      {fehler ? <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{fehler}</div> : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onClose ? <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100">Abbrechen</button> : null}
        <button type="button" onClick={speichern} disabled={speichert}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {speichert ? "Speichert …" : "Speichern und Kandidaten suchen"}
        </button>
      </div>
    </div>
  );

  if (eingebettet) return inhalt;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-900/40 p-4 pt-16" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <div className="text-lg font-semibold text-zinc-900">Ihre Vorlieben</div>
            <div className="text-sm text-zinc-500">Danach sucht das Deal-Radar die passenden Versteigerungen.</div>
          </div>
          {onClose ? <button type="button" onClick={onClose} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900" aria-label="Schließen">✕</button> : null}
        </div>
        {inhalt}
      </div>
    </div>
  );
}
