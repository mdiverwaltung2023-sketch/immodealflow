"use client";

// Termin anlegen / bearbeiten. Versteigerungen der Deals und Ziel-Notartermine
// kommen automatisch und werden in ihrem Bereich gepflegt (nicht hier).

import { useEffect, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";
import { ArtSymbol } from "./Symbole";
import { ARTEN, type Art, type Eintrag } from "./typen";

type Objekt = { id: string; title: string; location: string };

const WAEHLBAR: Art[] = ["BESICHTIGUNG", "NOTAR", "BANK", "HANDWERKER", "VERSTEIGERUNG", "SONSTIGES"];

const feld = "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
const label = "mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500";

export default function TerminDialog({
  eintrag, startDatum, onZu, onGespeichert
}: {
  eintrag: Eintrag | null;
  startDatum: string;
  onZu: () => void;
  onGespeichert: (text: string) => void;
}) {
  const apiFetch = useApiFetch();
  const [art, setArt] = useState<Art>(eintrag?.art ?? "BESICHTIGUNG");
  const [titel, setTitel] = useState(eintrag?.titel ?? "");
  const [ganztaegig, setGanztaegig] = useState(eintrag?.ganztaegig ?? false);
  const [datum, setDatum] = useState(eintrag?.datum ?? startDatum);
  const [bisDatum, setBisDatum] = useState(eintrag && eintrag.bisDatum !== eintrag.datum ? eintrag.bisDatum : "");
  const [uhrzeit, setUhrzeit] = useState(eintrag?.uhrzeit ?? "10:00");
  const [bisUhrzeit, setBisUhrzeit] = useState(eintrag?.bisUhrzeit ?? "11:00");
  const [ort, setOrt] = useState(eintrag?.ort ?? "");
  const [notiz, setNotiz] = useState(eintrag?.notiz ?? "");
  const [propertyId, setPropertyId] = useState(eintrag?.propertyId ?? "");
  const [objekte, setObjekte] = useState<Objekt[]>([]);
  const [speichert, setSpeichert] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [loeschenFragen, setLoeschenFragen] = useState(false);

  useEffect(() => {
    apiFetch("/kalender/objekte").then((r) => (r.ok ? r.json() : { objekte: [] })).then((j) => setObjekte(j.objekte ?? [])).catch(() => {});
  }, [apiFetch]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onZu(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onZu]);

  // Endzeit mitziehen, wenn Beginn hinter das Ende rutscht
  function beginnSetzen(v: string) {
    setUhrzeit(v);
    if (v && bisUhrzeit && bisUhrzeit <= v) {
      const [h, m] = v.split(":").map(Number);
      setBisUhrzeit(`${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }

  async function speichern() {
    if (!titel.trim()) { setFehler("Bitte einen Titel eingeben."); return; }
    setSpeichert(true); setFehler(null);
    const body = {
      art, titel: titel.trim(), ganztaegig, datum,
      bisDatum: ganztaegig ? (bisDatum || null) : null,
      uhrzeit: ganztaegig ? null : uhrzeit, bisUhrzeit: ganztaegig ? null : bisUhrzeit,
      ort: ort.trim() || null, notiz: notiz.trim() || null, propertyId: propertyId || null
    };
    try {
      const r = await apiFetch(eintrag?.terminId ? `/kalender/termine/${eintrag.terminId}` : "/kalender/termine", {
        method: eintrag?.terminId ? "PATCH" : "POST", body: JSON.stringify(body)
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Speichern fehlgeschlagen");
      onGespeichert(eintrag ? "Termin aktualisiert" : "Termin angelegt");
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Speichern fehlgeschlagen");
    } finally { setSpeichert(false); }
  }

  async function loeschen() {
    if (!eintrag?.terminId) return;
    setSpeichert(true);
    const r = await apiFetch(`/kalender/termine/${eintrag.terminId}`, { method: "DELETE" });
    setSpeichert(false);
    if (r.ok) onGespeichert("Termin gelöscht"); else setFehler("Löschen fehlgeschlagen");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onZu}>
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label={eintrag ? "Termin bearbeiten" : "Neuer Termin"}
      >
        <div className="relative overflow-hidden rounded-t-3xl px-6 pb-4 pt-5" style={{ background: `linear-gradient(135deg, ${ARTEN.find((a) => a.id === art)!.hell}, #ffffff)` }}>
          <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full opacity-20" style={{ background: ARTEN.find((a) => a.id === art)!.farbe }} />
          <div className="relative flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-900">{eintrag ? "Termin bearbeiten" : "Neuer Termin"}</h2>
            <button type="button" onClick={onZu} className="grid h-8 w-8 place-items-center rounded-full text-zinc-500 hover:bg-white/80" aria-label="Schließen">✕</button>
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2">
            {WAEHLBAR.map((id) => {
              const m = ARTEN.find((a) => a.id === id)!;
              const aktiv = art === id;
              return (
                <button
                  key={id} type="button" onClick={() => setArt(id)}
                  className="flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition"
                  style={aktiv ? { background: m.farbe, borderColor: m.farbe, color: "#fff", boxShadow: `0 6px 16px -6px ${m.farbe}` } : { background: "#fff", borderColor: "#e4e4e7", color: m.text }}
                >
                  <ArtSymbol art={id} gross={15} />{m.kurz}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 px-6 pb-6 pt-4">
          <div>
            <label className={label} htmlFor="k-titel">Titel</label>
            <input id="k-titel" className={feld} value={titel} onChange={(e) => setTitel(e.target.value)} placeholder="z. B. Besichtigung ETW Weitmar" autoFocus />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-zinc-50 px-3 py-2.5">
            <span className="text-sm text-zinc-700">Ganztägig</span>
            <span className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${ganztaegig ? "bg-indigo-600" : "bg-zinc-300"}`}>
              <input type="checkbox" className="sr-only" checked={ganztaegig} onChange={(e) => setGanztaegig(e.target.checked)} />
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${ganztaegig ? "translate-x-5" : "translate-x-0.5"}`} />
            </span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div className={ganztaegig ? "" : "col-span-2"}>
              <label className={label} htmlFor="k-datum">Datum</label>
              <input id="k-datum" type="date" className={feld} value={datum} onChange={(e) => setDatum(e.target.value)} />
            </div>
            {ganztaegig ? (
              <div>
                <label className={label} htmlFor="k-bis">Bis (optional)</label>
                <input id="k-bis" type="date" className={feld} value={bisDatum} min={datum} onChange={(e) => setBisDatum(e.target.value)} />
              </div>
            ) : (
              <>
                <div>
                  <label className={label} htmlFor="k-von">Von</label>
                  <input id="k-von" type="time" className={feld} value={uhrzeit} onChange={(e) => beginnSetzen(e.target.value)} />
                </div>
                <div>
                  <label className={label} htmlFor="k-bisz">Bis</label>
                  <input id="k-bisz" type="time" className={feld} value={bisUhrzeit} onChange={(e) => setBisUhrzeit(e.target.value)} />
                </div>
              </>
            )}
          </div>

          <div>
            <label className={label} htmlFor="k-ort">Ort</label>
            <input id="k-ort" className={feld} value={ort} onChange={(e) => setOrt(e.target.value)} placeholder="Adresse, Notariat, Bank …" />
          </div>

          {objekte.length ? (
            <div>
              <label className={label} htmlFor="k-obj">Zu Deal</label>
              <select id="k-obj" className={feld} value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
                <option value="">– kein Deal –</option>
                {objekte.map((o) => <option key={o.id} value={o.id}>{o.title}{o.location ? ` · ${o.location}` : ""}</option>)}
              </select>
            </div>
          ) : null}

          <div>
            <label className={label} htmlFor="k-notiz">Notiz</label>
            <textarea id="k-notiz" rows={3} className={feld} value={notiz} onChange={(e) => setNotiz(e.target.value)} placeholder="Unterlagen mitbringen, Ansprechpartner …" />
          </div>

          {fehler ? <div className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{fehler}</div> : null}

          <div className="flex items-center gap-2 pt-1">
            {eintrag?.terminId ? (
              loeschenFragen ? (
                <span className="flex items-center gap-2 text-xs">
                  <span className="text-zinc-600">Wirklich löschen?</span>
                  <button type="button" onClick={loeschen} disabled={speichert} className="rounded-lg bg-rose-600 px-2.5 py-1.5 font-semibold text-white hover:bg-rose-700">Ja, löschen</button>
                  <button type="button" onClick={() => setLoeschenFragen(false)} className="text-zinc-500 hover:underline">Nein</button>
                </span>
              ) : (
                <button type="button" onClick={() => setLoeschenFragen(true)} className="text-sm text-rose-600 hover:underline">Löschen</button>
              )
            ) : null}
            <div className="ml-auto flex gap-2">
              <button type="button" onClick={onZu} className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100">Abbrechen</button>
              <button type="button" onClick={speichern} disabled={speichert} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:opacity-60">
                {speichert ? "Speichert …" : "Speichern"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
