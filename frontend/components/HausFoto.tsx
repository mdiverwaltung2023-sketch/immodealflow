"use client";

// Strassenansicht eines Versteigerungsobjekts (Backend: GET /zvg/:id/foto, Google Street View).
// Laedt erst, wenn die Karte sichtbar wird; gibt es kein Bild (oder keinen Google-Schluessel), erscheint nichts.

import { useEffect, useRef, useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";

const bekannt = new Map<string, string | null>(); // listingId -> Objekt-URL oder null (kein Bild)

export function HausFoto({ listingId, className = "", hoehe = "h-36" }: { listingId: string; className?: string; hoehe?: string }) {
  const apiFetch = useApiFetch();
  const ref = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null | undefined>(bekannt.has(listingId) ? bekannt.get(listingId) : undefined);
  const [sichtbar, setSichtbar] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || url !== undefined) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSichtbar(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [url]);

  useEffect(() => {
    if (!sichtbar || url !== undefined) return;
    let weg = false;
    (async () => {
      try {
        const res = await apiFetch(`/zvg/${listingId}/foto`);
        const u = res.status === 200 ? URL.createObjectURL(await res.blob()) : null;
        bekannt.set(listingId, u);
        if (!weg) setUrl(u);
      } catch {
        if (!weg) setUrl(null);
      }
    })();
    return () => { weg = true; };
  }, [sichtbar, url, apiFetch, listingId]);

  if (url === null) return null;
  return (
    <div ref={ref} className={`relative overflow-hidden rounded-xl bg-zinc-100 ${hoehe} ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Straßenansicht des Objekts" className="h-full w-full object-cover" />
      ) : (
        <div className="h-full w-full animate-pulse bg-gradient-to-r from-zinc-100 via-zinc-50 to-zinc-100" />
      )}
      {url ? (
        <span className="absolute bottom-1 right-1.5 rounded bg-black/40 px-1 text-[9px] text-white">Straßenansicht · kann abweichen</span>
      ) : null}
    </div>
  );
}
