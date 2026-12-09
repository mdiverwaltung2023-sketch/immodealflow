"use client";

// Bild zu einem Versteigerungsobjekt (Backend: GET /zvg/:id/bild, Marco 09.12.2026).
// Reihenfolge: Strassenansicht (Google Street View) -> Foto vom Stadtteil/Ort (Wikimedia, mit Urheber)
// -> gestaltete Ortskarte mit Namen. So hat jede Karte ein Bild und das Raster bleibt gleichmaessig.
// Laedt erst, wenn die Karte sichtbar wird.

import { useEffect, useRef, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";

type Bild =
  | { art: "strasse"; ort: string; url: string }
  | { art: "ort"; ort: string; url: string; titel: string; urheber: string | null; lizenz: string | null; quelle: string }
  | { art: "keins"; ort: string };

const bekannt = new Map<string, Bild>();

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Stilisierter Stadtplan-Ausschnitt mit Stecknadel – je Objekt etwas anders, aber immer ruhig. */
function Ortskarte({ id, ort }: { id: string; ort: string }) {
  let x = hash(id);
  const zufall = () => ((x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0) % 1000) / 1000;
  const strassen = Array.from({ length: 7 }, (_, i) => {
    const waag = i % 2 === 0;
    const p = 15 + zufall() * 70;
    const k = (zufall() - 0.5) * 30;
    return waag ? `M-5 ${p} Q 50 ${p + k} 105 ${p + k / 2}` : `M${p} -5 Q ${p + k} 30 ${p + k / 2} 65`;
  });
  const [stadt, teil] = ort.split(" · ");
  return (
    <div className="relative h-full w-full bg-gradient-to-br from-indigo-50 via-slate-50 to-emerald-50">
      <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <rect x={10 + zufall() * 50} y={8 + zufall() * 30} width="22" height="14" rx="3" fill="#d1fae5" opacity="0.8" />
        {strassen.map((d, i) => <path key={`k${i}`} d={d} fill="none" stroke="#c7d2fe" strokeWidth={i < 2 ? 4 : 2.6} strokeLinecap="round" />)}
        {strassen.map((d, i) => <path key={i} d={d} fill="none" stroke="#fff" strokeWidth={i < 2 ? 3.2 : 1.8} strokeLinecap="round" />)}
        <g transform="translate(50 27)">
          <ellipse cx="0" cy="9.5" rx="4" ry="1.2" fill="#18181b" opacity="0.12" />
          <path d="M0 9 C -5 3 -6 0 -6 -2 A 6 6 0 0 1 6 -2 C 6 0 5 3 0 9 Z" fill="#4f46e5" />
          <circle cx="0" cy="-2" r="2.2" fill="#fff" />
        </g>
      </svg>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-white/95 to-white/0 px-3 pb-2 pt-6">
        <div className="truncate text-sm font-semibold text-zinc-800">{stadt || "Lage"}</div>
        <div className="truncate text-[11px] text-zinc-500">{teil ? `${teil} · ` : ""}kein Foto verfügbar</div>
      </div>
    </div>
  );
}

function ortAusAdresse(a: string | null | undefined): string {
  const m = (a ?? "").match(/\b\d{5}\s+([^,]+)(?:,\s*([^,]+))?/);
  return m ? [m[1]?.trim(), m[2]?.trim()].filter(Boolean).join(" · ") : "";
}

export function HausFoto({ listingId, className = "", hoehe = "h-36", adresse }: {
  listingId: string; className?: string; hoehe?: string;
  /** Adresse des Objekts: fuer den Ortsnamen im Platzhalter, falls das Backend keinen liefert */
  adresse?: string | null;
}) {
  const apiFetch = useApiFetch();
  const ref = useRef<HTMLDivElement>(null);
  const [bild, setBild] = useState<Bild | undefined>(bekannt.get(listingId));
  const [sichtbar, setSichtbar] = useState(false);
  const [kaputt, setKaputt] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || bild) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSichtbar(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [bild]);

  useEffect(() => {
    if (!sichtbar || bild) return;
    let weg = false;
    (async () => {
      let b: Bild = { art: "keins", ort: "" };
      let endgueltig = true;
      try {
        const res = await apiFetch(`/zvg/${listingId}/bild`);
        const j = res.ok ? ((await res.json()) as { art: string; ort: string; url?: string; titel?: string; urheber?: string | null; lizenz?: string | null; quelle?: string }) : null;
        if (!j) {
          // Backend (noch) ohne /bild, z. B. waehrend eines Deploys: direkt die Strassenansicht versuchen
          endgueltig = false;
          const f = await apiFetch(`/zvg/${listingId}/foto`).catch(() => null);
          if (f?.status === 200) b = { art: "strasse", ort: "", url: URL.createObjectURL(await f.blob()) };
        } else if (j.art === "strasse") {
          const f = await apiFetch(`/zvg/${listingId}/foto`);
          b = f.status === 200 ? { art: "strasse", ort: j.ort, url: URL.createObjectURL(await f.blob()) } : { art: "keins", ort: j.ort };
        } else if (j?.art === "ort" && j.url) {
          b = { art: "ort", ort: j.ort, url: j.url, titel: j.titel ?? "", urheber: j.urheber ?? null, lizenz: j.lizenz ?? null, quelle: j.quelle ?? "" };
        } else if (j) {
          b = { art: "keins", ort: j.ort };
        }
      } catch {
        endgueltig = false;
      }
      if (endgueltig || b.art !== "keins") bekannt.set(listingId, b);
      if (!weg) setBild(b);
    })();
    return () => { weg = true; };
  }, [sichtbar, bild, apiFetch, listingId]);

  return (
    <div ref={ref} className={`relative overflow-hidden rounded-xl bg-zinc-100 ${hoehe} ${className}`}>
      {!bild ? (
        <div className="h-full w-full animate-pulse bg-gradient-to-r from-zinc-100 via-zinc-50 to-zinc-100" />
      ) : bild.art === "keins" || kaputt ? (
        <Ortskarte id={listingId} ort={bild.ort || ortAusAdresse(adresse)} />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bild.url} alt={bild.art === "strasse" ? "Straßenansicht des Objekts" : `Ansicht von ${bild.titel}`}
            className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer" onError={() => setKaputt(true)} />
          {bild.art === "strasse" ? (
            <span className="absolute bottom-1 right-1.5 rounded bg-black/40 px-1 text-[9px] text-white">Straßenansicht · kann abweichen</span>
          ) : (
            <>
              <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-zinc-800 shadow-sm">
                Ort: {bild.titel}
              </span>
              <a href={bild.quelle} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                className="absolute bottom-1 right-1.5 max-w-[85%] truncate rounded bg-black/45 px-1 text-[9px] text-white hover:underline"
                title="Bildquelle auf Wikimedia Commons">
                Foto: {bild.urheber ?? "Wikimedia Commons"}{bild.lizenz ? ` · ${bild.lizenz}` : ""}
              </a>
            </>
          )}
        </>
      )}
    </div>
  );
}
