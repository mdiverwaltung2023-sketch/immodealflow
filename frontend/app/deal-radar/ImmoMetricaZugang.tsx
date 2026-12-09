"use client";

// Eigener immoMetrica-Zugang je Kunde: Token eingeben -> Oikos prueft ihn, speichert ihn verschluesselt
// und holt sofort die neuesten Angebote aus den Suchen "Oikos ...".

import { useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";

export default function ImmoMetricaZugang({
  eingerichtet, zugang, praefix, farbe, onGeaendert
}: {
  eingerichtet: boolean;
  zugang: "eigen" | "server" | null;
  praefix: string;
  farbe: string;
  onGeaendert: (text: string) => void;
}) {
  const apiFetch = useApiFetch();
  const [offen, setOffen] = useState(!eingerichtet);
  const [token, setToken] = useState("");
  const [arbeitet, setArbeitet] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [trennenFragen, setTrennenFragen] = useState(false);

  async function speichern() {
    setArbeitet(true); setFehler(null);
    try {
      const r = await apiFetch("/radar/markt/zugang", { method: "PUT", body: JSON.stringify({ token }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Token konnte nicht geprüft werden");
      setToken(""); setOffen(false);
      onGeaendert(j.oikosSuchen
        ? `immoMetrica verbunden – ${j.oikosSuchen} Oikos-Suche(n) gefunden, ${j.abruf?.neu ?? 0} Angebote geholt.`
        : `immoMetrica verbunden. Legen Sie dort eine Suche an, deren Name mit „${praefix}“ beginnt.`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Fehler");
    } finally { setArbeitet(false); }
  }

  async function trennen() {
    setArbeitet(true);
    await apiFetch("/radar/markt/zugang", { method: "DELETE" }).catch(() => null);
    setArbeitet(false); setTrennenFragen(false); setOffen(true);
    onGeaendert("immoMetrica-Zugang getrennt, geholte Angebote entfernt.");
  }

  if (eingerichtet && !offen) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-600">
        <span>Daten über Ihren immoMetrica-Zugang{zugang === "server" ? " (Server-Token)" : ""}.</span>
        <button type="button" onClick={() => setOffen(true)} className="hover:underline" style={{ color: farbe }}>Token ändern</button>
        {zugang === "eigen" ? (
          trennenFragen ? (
            <span className="flex items-center gap-2">
              <button type="button" onClick={trennen} disabled={arbeitet} className="font-semibold text-rose-600 hover:underline">Ja, trennen</button>
              <button type="button" onClick={() => setTrennenFragen(false)} className="hover:underline">Nein</button>
            </span>
          ) : (
            <button type="button" onClick={() => setTrennenFragen(true)} className="text-zinc-400 hover:text-zinc-700">Trennen</button>
          )
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-xl border bg-white p-4" style={{ borderColor: farbe + "55" }}>
      <div className="text-sm font-semibold text-zinc-900">Kleinanzeigen, ImmoScout24 und Immowelt mit immoMetrica verbinden</div>
      <p className="mt-1 text-xs leading-relaxed text-zinc-600">
        Oikos bezieht Portal-Angebote über <b>Ihren eigenen</b> immoMetrica-Zugang (Tarif „Investor Pro“ mit API-Zugang, 600 Objekte im Monat inklusive).
        Oikos liest nur Ihre Suchen, deren Name mit <b>„{praefix}“</b> beginnt, und holt nach dem ersten Abruf nur neue Angebote – so bleibt Ihr Kontingent geschont.
      </p>
      <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-xs text-zinc-600">
        <li>Bei <a href="https://www.immometrica.de" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: farbe }}>immoMetrica</a> den Tarif Investor Pro buchen (14 Tage kostenlos testbar).</li>
        <li>Dort eine Suche speichern, z. B. „{praefix} ETW Ruhrgebiet bis 80.000 €“.</li>
        <li>Im immoMetrica-Profil unter „REST-API“ den API-Token kopieren und hier einfügen.</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)}
          placeholder="immoMetrica API-Token"
          className="min-w-[220px] flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
        />
        <button type="button" onClick={speichern} disabled={arbeitet || token.trim().length < 10}
          className="rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" style={{ background: farbe }}>
          {arbeitet ? "prüft …" : "Verbinden"}
        </button>
        {eingerichtet ? <button type="button" onClick={() => setOffen(false)} className="text-xs text-zinc-500 hover:underline">Abbrechen</button> : null}
      </div>
      {fehler ? <div className="mt-2 text-xs text-rose-700">{fehler}</div> : null}
      <p className="mt-2 text-[10px] text-zinc-400">Der Token wird verschlüsselt gespeichert und nur für den Abruf Ihrer Suchen verwendet. Trennen löscht Token und geholte Angebote.</p>
    </div>
  );
}
