"use client";

// Aktuelle Zwangsversteigerungen aus dem taeglichen Abruf des ZVG-Portals (Backend: lib/zvg.ts).
// Jeder angemeldete Nutzer sieht die Liste und kann einen Termin in seine eigenen Deals uebernehmen.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApiFetch } from "@/lib/client-fetch";
import { ZvgBekanntmachungDialog } from "@/components/ZvgBekanntmachung";

type Item = {
  id: string;
  zvgId: string;
  land: string;
  court: string;
  caseNumber: string | null;
  objectType: string;
  gruppe: "mfh" | "wohnung" | "haus" | "sonstige";
  address: string | null;
  plz: string | null;
  city: string | null;
  marketValue: number | null;
  halb: number | null;
  sieben: number | null;
  auctionDate: string | null;
  detailUrl: string;
};
type Antwort = {
  stand: string | null;
  region: "nah" | "alle";
  gerichte: number | null;
  zaehler: { mfh: number; wohnung: number; haus: number; sonstige: number };
  gesamt: number;
  items: Item[];
  abrufGestoert?: boolean;
  istAdmin?: boolean;
  abrufFehler?: string | null;
  abrufVersuchAm?: string | null;
};

const ARTEN: { key: string; label: string }[] = [
  { key: "mfh", label: "Mehrfamilienhäuser" },
  { key: "wohnung", label: "Wohnungen" },
  { key: "haus", label: "Häuser" },
  { key: "alle", label: "Alle" }
];

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
function termin(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}
function tageBis(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

function Chip({ aktiv, onClick, children }: { aktiv: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
        aktiv ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

export default function ZvgFeed() {
  const apiFetch = useApiFetch();
  const router = useRouter();
  const [region, setRegion] = useState<"nah" | "alle">("nah");
  const [art, setArt] = useState("mfh");
  const [daten, setDaten] = useState<Antwort | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, setLaedt] = useState(true);
  const [holt, setHolt] = useState<string | null>(null);
  const [offen, setOffen] = useState<Item | null>(null);
  const [mehr, setMehr] = useState(false);
  const [ruftAb, setRuftAb] = useState(false);
  const [abrufInfo, setAbrufInfo] = useState<string | null>(null);

  const laden = useCallback(async () => {
    setLaedt(true);
    setFehler(null);
    try {
      const res = await apiFetch(`/zvg?region=${region}&art=${art}`);
      if (!res.ok) throw new Error(`Liste konnte nicht geladen werden (${res.status})`);
      setDaten((await res.json()) as Antwort);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Liste konnte nicht geladen werden");
    } finally {
      setLaedt(false);
    }
  }, [apiFetch, region, art]);

  useEffect(() => {
    void laden();
    setMehr(false);
  }, [laden]);

  async function uebernehmen(id: string) {
    setHolt(id);
    try {
      const res = await apiFetch(`/zvg/${id}/uebernehmen`, { method: "POST" });
      if (!res.ok) throw new Error(`Übernehmen fehlgeschlagen (${res.status})`);
      const j = (await res.json()) as { propertyId: string };
      router.push(`/property/${j.propertyId}`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Übernehmen fehlgeschlagen");
      setHolt(null);
    }
  }

  // Nur Admin: Abruf vom Portal sofort ausloesen (sonst laeuft er einmal taeglich von selbst).
  async function jetztAbrufen() {
    setRuftAb(true);
    setAbrufInfo(null);
    setFehler(null);
    try {
      const res = await apiFetch("/admin/zvg/sync", { method: "POST" });
      const j = (await res.json().catch(() => ({}))) as { error?: string; gelesen?: number; neu?: number };
      if (!res.ok) throw new Error(j.error || `Abruf fehlgeschlagen (${res.status})`);
      setAbrufInfo(`Abruf erledigt: ${j.gelesen ?? 0} Termine gelesen, ${j.neu ?? 0} neu.`);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : "Abruf fehlgeschlagen");
    } finally {
      setRuftAb(false);
      void laden();
    }
  }

  const items = daten?.items ?? [];
  const sichtbar = mehr ? items : items.slice(0, 12);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Aktuelle Zwangsversteigerungen in NRW</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Amtliche Termine der Gerichte, täglich abgerufen.
            {daten?.stand ? ` Stand ${new Date(daten.stand).toLocaleDateString("de-DE")}.` : ""} Mit einem Klick in Ihre Deals
            übernehmen und dort durchrechnen.
          </p>
        </div>
        {daten ? (
          <div className="text-right">
            <div className="text-2xl font-bold tabular-nums text-zinc-900">{daten.gesamt}</div>
            <div className="text-xs text-zinc-500">Termine in dieser Auswahl</div>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Chip aktiv={region === "nah"} onClick={() => setRegion("nah")}>Rhein-Ruhr</Chip>
        <Chip aktiv={region === "alle"} onClick={() => setRegion("alle")}>Ganz NRW</Chip>
        <span className="mx-1 h-4 w-px bg-zinc-200" />
        {ARTEN.map((a) => (
          <Chip key={a.key} aktiv={art === a.key} onClick={() => setArt(a.key)}>
            {a.label}
            {daten && a.key !== "alle" ? ` (${daten.zaehler[a.key as "mfh" | "wohnung" | "haus"]})` : ""}
          </Chip>
        ))}
      </div>

      {fehler ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{fehler}</div> : null}

      {daten?.istAdmin ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="min-w-0 text-xs text-zinc-600">
            <div className="font-medium text-zinc-800">Abruf vom Portal (nur für Admins sichtbar)</div>
            {abrufInfo ? <div className="mt-0.5 text-emerald-700">{abrufInfo}</div> : null}
            {daten.abrufFehler ? (
              <div className="mt-0.5 break-words text-red-700">
                Letzter Versuch{daten.abrufVersuchAm ? ` ${termin(daten.abrufVersuchAm)}` : ""} fehlgeschlagen: {daten.abrufFehler}
              </div>
            ) : !abrufInfo ? (
              <div className="mt-0.5">
                {daten.stand ? `Letzter erfolgreicher Abruf: ${termin(daten.stand)}.` : "Noch kein erfolgreicher Abruf."}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={jetztAbrufen}
            disabled={ruftAb}
            className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {ruftAb ? "Ruft ab … (bis zu 2 Minuten)" : "Jetzt abrufen"}
          </button>
        </div>
      ) : null}

      {laedt && !daten ? (
        <div className="mt-6 text-sm text-zinc-500">Lade Termine …</div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-xl bg-zinc-50 px-4 py-6 text-center text-sm text-zinc-500">
          {daten?.stand
            ? "In dieser Auswahl steht gerade kein Termin an."
            : daten?.abrufGestoert
              ? "Die Terminliste konnte noch nicht vom Portal der Gerichte abgerufen werden. Der Abruf wird automatisch wiederholt."
              : "Die Terminliste wird gerade zum ersten Mal abgerufen. Bitte in ein paar Minuten noch einmal nachsehen."}
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3 ${laedt ? "opacity-60" : ""}`}>
          {sichtbar.map((z) => (
            <article key={z.id} className="flex flex-col rounded-xl border border-zinc-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-zinc-900" title={z.objectType}>{z.objectType}</div>
                  <div className="truncate text-xs text-zinc-500" title={z.address ?? ""}>{z.address ?? `Amtsgericht ${z.court}`}</div>
                </div>
                {z.auctionDate ? (
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                    in {tageBis(z.auctionDate)} Tagen
                  </span>
                ) : null}
              </div>

              <div className="mt-3">
                <div className="text-[11px] uppercase tracking-wide text-zinc-400">Verkehrswert</div>
                <div className="text-xl font-bold tabular-nums text-zinc-900">{z.marketValue ? eur(z.marketValue) : "nicht angegeben"}</div>
              </div>
              {z.marketValue && z.halb && z.sieben ? (
                <div className="mt-2">
                  <div className="relative h-2 rounded-full bg-zinc-100">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-200" style={{ width: "70%" }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-emerald-500" style={{ width: "50%" }} />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
                    <span>5/10: <b className="text-zinc-700">{eur(z.halb)}</b></span>
                    <span>7/10: <b className="text-zinc-700">{eur(z.sieben)}</b></span>
                  </div>
                </div>
              ) : null}

              <div className="mt-3 space-y-0.5 text-xs text-zinc-600">
                <div>{z.auctionDate ? termin(z.auctionDate) : "Termin offen"}</div>
                <div>Amtsgericht {z.court}{z.caseNumber ? ` · ${z.caseNumber}` : ""}</div>
              </div>

              <div className="mt-4 flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={holt !== null}
                  onClick={() => uebernehmen(z.id)}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {holt === z.id ? "Wird übernommen …" : "In meine Deals"}
                </button>
                <button type="button" onClick={() => setOffen(z)} className="text-xs text-indigo-600 hover:underline">
                  Bekanntmachung &amp; Gutachten
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {items.length > 12 && !mehr ? (
        <button type="button" onClick={() => setMehr(true)} className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
          Alle {items.length} Termine anzeigen
        </button>
      ) : null}

      {offen ? (
        <ZvgBekanntmachungDialog
          pfad={`/zvg/bekanntmachung/${offen.zvgId}?land=${offen.land}`}
          titel={`${offen.objectType.split(",")[0]}${offen.city ? ` in ${offen.city}` : ""}`}
          onClose={() => setOffen(null)}
        />
      ) : null}

      <p className="mt-4 text-[11px] leading-relaxed text-zinc-400">
        Quelle: zvg-portal.de, die amtliche Veröffentlichung der Gerichte. Maßgeblich ist allein die Bekanntmachung des Gerichts.
        5/10 und 7/10 sind die Wertgrenzen des ersten Termins, gerechnet aus dem Verkehrswert; ob ein Termin der erste ist,
        steht in der Bekanntmachung. Keine Rechts- oder Anlageberatung.
      </p>
    </section>
  );
}
