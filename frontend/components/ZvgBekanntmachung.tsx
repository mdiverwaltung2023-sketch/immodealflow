"use client";

// Bekanntmachung eines Versteigerungstermins, von unserem Server aus dem ZVG-Portal geholt.
// Das Portal liefert Detailseite und Anhaenge nicht aus, wenn man von aussen verlinkt
// (es prueft den Referer). Darum zeigen wir sie hier selbst an und reichen PDFs durch.

import { useEffect, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";

export type ZvgDetail = {
  zvgId: string;
  land: string;
  aktenzeichen: string | null;
  aktualisiert: string | null;
  art: string | null;
  teilungsversteigerung: boolean;
  grundbuch: string | null;
  objekt: string | null;
  lage: string | null;
  beschreibung: string | null;
  verkehrswert: number | null;
  verkehrswertText: string | null;
  termin: string | null;
  terminText: string | null;
  ort: string | null;
  gerichtUrl: string | null;
  wohnflaeche: number | null;
  grundstueck: number | null;
  baujahr: number | null;
  anhaenge: { fileId: string; art: string; name: string; groesse: string | null }[];
  quelle: string;
};

/** Laedt die Bekanntmachung. `pfad` ist der API-Pfad, z. B. /zvg/bekanntmachung/168814?land=nw
 *  oder /properties/<id>/bekanntmachung. */
export function useZvgDetail(pfad: string | null) {
  const apiFetch = useApiFetch();
  const [detail, setDetail] = useState<ZvgDetail | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(false);
  useEffect(() => {
    if (!pfad) return;
    let aktiv = true;
    setLaedt(true);
    setFehler(null);
    apiFetch(pfad)
      .then(async (res) => {
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error((j as { error?: string }).error || "Bekanntmachung nicht abrufbar");
        if (aktiv) setDetail(j as ZvgDetail);
      })
      .catch((e) => aktiv && setFehler(e instanceof Error ? e.message : "Bekanntmachung nicht abrufbar"))
      .finally(() => aktiv && setLaedt(false));
    return () => {
      aktiv = false;
    };
  }, [pfad, apiFetch]);
  return { detail, fehler, laedt };
}

function Zeile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-zinc-100 py-2 text-sm sm:grid-cols-[160px_1fr]">
      <div className="text-zinc-500">{label}</div>
      <div className="text-zinc-900">{children}</div>
    </div>
  );
}

export function AnhangKnopf({ d, a }: { d: ZvgDetail; a: ZvgDetail["anhaenge"][number] }) {
  const apiFetch = useApiFetch();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState(false);
  async function oeffnen() {
    // Fenster sofort oeffnen (sonst blockt der Browser das Pop-up nach dem Laden)
    const fenster = window.open("", "_blank");
    setLaedt(true);
    setFehler(false);
    try {
      const res = await apiFetch(`/zvg/bekanntmachung/${d.zvgId}/anhang/${a.fileId}?land=${d.land}`);
      if (!res.ok) throw new Error();
      const url = URL.createObjectURL(await res.blob());
      if (fenster) fenster.location.href = url;
      else window.location.href = url;
    } catch {
      fenster?.close();
      setFehler(true);
    } finally {
      setLaedt(false);
    }
  }
  return (
    <button
      type="button"
      onClick={oeffnen}
      disabled={laedt}
      className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
    >
      <span className="rounded bg-rose-50 px-1 text-[10px] font-bold text-rose-600">PDF</span>
      {laedt ? "Wird geladen …" : a.art}
      {a.groesse ? <span className="text-zinc-400">{a.groesse}</span> : null}
      {fehler ? <span className="text-rose-600">nicht abrufbar</span> : null}
    </button>
  );
}

export function ZvgBekanntmachung({ pfad }: { pfad: string }) {
  const { detail: d, fehler, laedt } = useZvgDetail(pfad);
  if (laedt && !d) return <div className="py-6 text-sm text-zinc-500">Bekanntmachung wird beim Gericht abgerufen …</div>;
  if (fehler) return <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{fehler}</div>;
  if (!d) return null;
  const eur = (n: number) =>
    new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  return (
    <div>
      {d.anhaenge.length > 0 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {d.anhaenge.map((a) => (
            <AnhangKnopf key={a.fileId} d={d} a={a} />
          ))}
        </div>
      ) : (
        <div className="mb-4 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
          Das Gericht hat zu diesem Termin kein Gutachten online gestellt – Einsicht nur auf der Geschäftsstelle.
        </div>
      )}
      {d.teilungsversteigerung ? (
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Teilungsversteigerung: Miteigentümer bieten oft selbst mit; bestehen bleibende Rechte genau prüfen.
        </div>
      ) : null}
      <Zeile label="Aktenzeichen">{d.aktenzeichen ?? "—"}</Zeile>
      {d.art ? <Zeile label="Art">{d.art}</Zeile> : null}
      {d.objekt || d.lage ? (
        <Zeile label="Objekt / Lage">
          <b>{d.objekt}</b>
          {d.lage ? ` · ${d.lage}` : ""}
        </Zeile>
      ) : null}
      <Zeile label="Verkehrswert">{d.verkehrswert ? eur(d.verkehrswert) : d.verkehrswertText ?? "—"}</Zeile>
      <Zeile label="Termin">{d.terminText ?? "—"}</Zeile>
      {d.ort ? <Zeile label="Ort">{d.ort}</Zeile> : null}
      {d.grundbuch ? <Zeile label="Grundbuch">{d.grundbuch}</Zeile> : null}
      {d.beschreibung ? (
        <Zeile label="Beschreibung">
          <div className="whitespace-pre-line leading-relaxed text-zinc-700">{d.beschreibung}</div>
        </Zeile>
      ) : null}
      <div className="mt-3 text-[11px] text-zinc-400">
        Quelle: zvg-portal.de{d.aktualisiert ? ` · Stand ${d.aktualisiert}` : ""}. Maßgeblich ist allein die
        Bekanntmachung des Gerichts.
        {d.gerichtUrl ? (
          <>
            {" "}
            <a href={d.gerichtUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-indigo-600">
              Internetseite des Gerichts
            </a>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Ueberlagerndes Fenster fuer die Bekanntmachung (Katalog). */
export function ZvgBekanntmachungDialog({ pfad, titel, onClose }: { pfad: string; titel: string; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-zinc-900/40 p-4 sm:p-10" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="text-base font-semibold text-zinc-900">{titel}</div>
          <button type="button" onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100">
            Schließen
          </button>
        </div>
        <ZvgBekanntmachung pfad={pfad} />
      </div>
    </div>
  );
}
