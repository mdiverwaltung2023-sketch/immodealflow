"use client";

// Bieter-Board fuer Zwangsversteigerungen.
// Marco 07.12.2026: Bei Zwangsversteigerungen wird meist nicht finanziert. Das Board rechnet deshalb
// als Barkauf: Wie hoch darf ich bieten (Zielrendite), wie viel Geld brauche ich wann, und
// was sagt die Bekanntmachung. Finanzierungs-Ampel/Partner sind fuer Versteigerungs-Deals ausgeblendet.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AUCTION_TYPE_LABELS, type AuctionInfoT } from "@/lib/api";
import { useApiFetch } from "@/lib/client-fetch";
import { AnhangKnopf, ZvgBekanntmachung, useZvgDetail } from "@/components/ZvgBekanntmachung";

// Pauschalen (bewusst einfach, in der Oberflaeche benannt)
const GREST = 0.065; // Grunderwerbsteuer NRW
const GERICHT_GRUNDBUCH = 0.01; // Zuschlagsgebuehr + Grundbuch, grob
const NEBENKOSTEN = GREST + GERICHT_GRUNDBUCH;
const BEWIRTSCHAFTUNG = 0.2; // nicht umlagefaehige Kosten + Mietausfall, Anteil der Jahreskaltmiete
const ZINS_49_ZVG = 0.04; // Gebot ist ab Zuschlag mit 4 % p. a. zu verzinsen (§ 49 Abs. 2 ZVG)
const WOCHEN_BIS_VERTEILUNG = 8;

function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}
function zahl(s: string): number {
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function formatDate(iso: string) {
  return new Date(iso).toLocaleString("de-DE", {
    timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
  });
}
function rund(n: number, auf = 500) {
  return Math.max(0, Math.floor(n / auf) * auf);
}

function Feld({ label, wert, setWert, suffix, hinweis }: {
  label: string; wert: string; setWert: (s: string) => void; suffix: string; hinweis?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs text-zinc-500">{label}</span>
      <div className="mt-1 flex items-center rounded-lg border border-zinc-300 bg-white focus-within:border-indigo-400">
        <input
          inputMode="decimal"
          value={wert}
          onChange={(e) => setWert(e.target.value)}
          className="w-full rounded-lg bg-transparent px-3 py-2 text-sm tabular-nums outline-none"
        />
        <span className="pr-3 text-xs text-zinc-400">{suffix}</span>
      </div>
      {hinweis ? <span className="mt-0.5 block text-[11px] text-zinc-400">{hinweis}</span> : null}
    </label>
  );
}

function Posten({ label, wert, fett, klein }: { label: string; wert: string; fett?: boolean; klein?: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-1.5 ${fett ? "border-t border-zinc-200 pt-2 font-semibold text-zinc-900" : "text-zinc-700"}`}>
      <span className="text-sm">
        {label}
        {klein ? <span className="ml-1 text-[11px] font-normal text-zinc-400">{klein}</span> : null}
      </span>
      <span className="text-sm tabular-nums">{wert}</span>
    </div>
  );
}

export function AuctionPanel({
  id,
  initial,
  property
}: {
  id: string;
  initial: AuctionInfoT;
  property: { price: number; rent: number; size: number };
}) {
  const router = useRouter();
  const apiFetch = useApiFetch();
  const auction = initial;
  const vw = auction.marketValue ?? 0;
  const ausPortal = !!auction.sourceUrl && /zvg_id=\d+/.test(auction.sourceUrl);
  const { detail } = useZvgDetail(ausPortal ? `/properties/${id}/bekanntmachung` : null);

  const [miete, setMiete] = useState(property.rent > 0 ? String(property.rent) : "");
  const [flaeche, setFlaeche] = useState(String(property.size || ""));
  const [ziel, setZiel] = useState("6");
  const [sanierung, setSanierung] = useState("0");
  const [gebotText, setGebotText] = useState(property.price > 0 ? String(property.price) : "");
  const [speichert, setSpeichert] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [zeigeBekanntmachung, setZeigeBekanntmachung] = useState(false);

  const r = useMemo(() => {
    const m = zahl(miete);
    const z = zahl(ziel) / 100;
    const san = zahl(sanierung);
    const reinertrag = m * 12 * (1 - BEWIRTSCHAFTUNG);
    const limit = m > 0 && z > 0 ? rund((reinertrag / z - san) / (1 + NEBENKOSTEN)) : null;
    const gebot = zahl(gebotText) || limit || 0;
    const sicherheit = Math.round(vw * 0.1);
    const zinsen = Math.round(gebot * ZINS_49_ZVG * (WOCHEN_BIS_VERTEILUNG / 52));
    const grest = Math.round(gebot * GREST);
    const gericht = Math.round(gebot * GERICHT_GRUNDBUCH);
    const gesamt = gebot + zinsen + grest + gericht + san;
    const rendite = m > 0 && gesamt > 0 ? (reinertrag / gesamt) * 100 : null;
    const fl = zahl(flaeche);
    return { m, limit, gebot, sicherheit, zinsen, grest, gericht, san, gesamt, rendite, qmPreis: fl > 0 && gebot > 0 ? gebot / fl : null };
  }, [miete, ziel, sanierung, gebotText, flaeche, vw]);

  const grenze = vw > 0 && r.gebot > 0
    ? r.gebot < vw * 0.5
      ? { farbe: "text-rose-700 bg-rose-50 border-rose-200", text: "Unter 5/10: Im ersten Termin wird der Zuschlag von Amts wegen versagt (§ 85a ZVG). Ab dem zweiten Termin gilt die Grenze nicht mehr." }
      : r.gebot < vw * 0.7
        ? { farbe: "text-amber-800 bg-amber-50 border-amber-200", text: "Zwischen 5/10 und 7/10: Im ersten Termin kann ein Gläubiger die Versagung beantragen (§ 74a ZVG)." }
        : { farbe: "text-emerald-800 bg-emerald-50 border-emerald-200", text: "Über 7/10 des Verkehrswerts: keine Wertgrenze im Weg." }
    : null;

  async function speichern() {
    setSpeichert(true);
    setMeldung(null);
    try {
      const body: Record<string, number> = {};
      if (r.m > 0) body.rent = Math.round(r.m);
      if (zahl(flaeche) > 0) body.size = zahl(flaeche);
      if (r.gebot > 0) body.price = Math.round(r.gebot);
      const res = await apiFetch(`/properties/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      if (!res.ok) throw new Error();
      if (r.m > 0) await apiFetch(`/properties/${id}/recompute-bid-limit`, { method: "POST", body: "{}" }).catch(() => null);
      setMeldung("Gespeichert");
      router.refresh();
    } catch {
      setMeldung("Speichern fehlgeschlagen");
    } finally {
      setSpeichert(false);
    }
  }

  const days = auction.auctionDate ? Math.round((new Date(auction.auctionDate).getTime() - Date.now()) / 86_400_000) : null;
  const gutachten = detail?.anhaenge.find((a) => /gutachten/i.test(`${a.art} ${a.name}`));

  return (
    <div className="space-y-5">
      {/* Kopf: Termin, Verkehrswert, Wertgrenzen */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className={`rounded-xl border p-4 ${days != null && days >= 0 && days <= 14 ? "border-rose-200 bg-rose-50" : "border-indigo-200 bg-indigo-50"}`}>
          <div className="text-xs text-indigo-700/80">Termin</div>
          <div className="mt-1 text-base font-semibold text-zinc-900">{auction.auctionDate ? formatDate(auction.auctionDate) : "offen"}</div>
          <div className="text-xs text-zinc-600">
            {days == null ? "" : days < 0 ? "vergangen" : days === 0 ? "heute" : `in ${days} Tagen`}
            {auction.auctionLocation ? ` · ${auction.auctionLocation}` : ""}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-xs text-zinc-500">Verkehrswert (Gutachten)</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-zinc-900">{vw ? eur(vw) : "—"}</div>
          {vw ? (
            <div className="mt-1 text-[11px] text-zinc-500">
              5/10: <b className="text-zinc-700">{eur(vw * 0.5)}</b> · 7/10: <b className="text-zinc-700">{eur(vw * 0.7)}</b>
            </div>
          ) : null}
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-xs text-zinc-500">Aktenzeichen</div>
          <div className="mt-1 text-base font-semibold text-zinc-900">{auction.caseNumber ?? "—"}</div>
          <div className="mt-1 text-[11px] text-zinc-500">
            {detail?.art ?? AUCTION_TYPE_LABELS[auction.auctionType]}
          </div>
        </div>
      </div>

      {/* Hinweise aus der Bekanntmachung – hell statt schwarzer Kasten */}
      {auction.notes || detail?.teilungsversteigerung ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
          <div className="text-xs font-medium text-amber-800">Hinweise zum Termin</div>
          <ul className="mt-1 space-y-0.5 text-sm text-amber-900">
            {(auction.notes ?? "").split("\n").filter(Boolean).map((z, i) => (
              <li key={i}>• {z}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Rechner */}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-3">
          <div className="text-sm font-semibold text-zinc-900">Deine Annahmen</div>
          <div className="grid grid-cols-2 gap-3">
            <Feld label="Kaltmiete / Monat" wert={miete} setWert={setMiete} suffix="€" hinweis="Ist-Miete oder ortsüblich lt. Gutachten" />
            <Feld label="Wohnfläche" wert={flaeche} setWert={setFlaeche} suffix="m²" hinweis={detail?.wohnflaeche ? `Bekanntmachung: ${detail.wohnflaeche} m²` : undefined} />
            <Feld label="Zielrendite netto" wert={ziel} setWert={setZiel} suffix="%" />
            <Feld label="Sanierung & Räumung" wert={sanierung} setWert={setSanierung} suffix="€" hinweis="Besichtigung meist nicht möglich – Puffer einplanen" />
          </div>
          <Feld label="Mein Gebot (Meistgebot)" wert={gebotText} setWert={setGebotText} suffix="€" hinweis="leer = Bietlimit" />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={speichern}
              disabled={speichert}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {speichert ? "Speichert …" : "Im Deal speichern"}
            </button>
            {meldung ? <span className="text-xs text-zinc-500">{meldung}</span> : null}
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="text-xs text-emerald-700">Bietlimit (Barkauf, {ziel || "–"} % netto)</div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-emerald-800">{r.limit != null ? eur(r.limit) : "—"}</div>
            <div className="mt-1 text-[11px] text-emerald-700/80">
              {r.limit != null
                ? `${vw ? `${Math.round((r.limit / vw) * 100)} % vom Verkehrswert · ` : ""}inkl. Grunderwerbsteuer, Gericht/Grundbuch und Sanierung`
                : "Kaltmiete eintragen – dann steht hier, bis wohin du bieten kannst."}
            </div>
          </div>

          {grenze ? <div className={`rounded-lg border px-3 py-2 text-xs ${grenze.farbe}`}>{grenze.text}</div> : null}

          <div className="rounded-xl border border-zinc-200 p-4">
            <div className="mb-1 text-sm font-semibold text-zinc-900">Geldbedarf bei Zuschlag zu {r.gebot ? eur(r.gebot) : "—"}</div>
            <Posten label="Sicherheitsleistung im Termin" klein="10 % VW, vorab überweisen" wert={vw ? eur(r.sicherheit) : "—"} />
            <Posten label="Rest bis Verteilungstermin" klein={`ca. ${WOCHEN_BIS_VERTEILUNG} Wochen`} wert={eur(Math.max(0, r.gebot - r.sicherheit))} />
            <Posten label="Zinsen 4 % ab Zuschlag" klein="§ 49 ZVG" wert={eur(r.zinsen)} />
            <Posten label="Grunderwerbsteuer" klein="6,5 % NRW" wert={eur(r.grest)} />
            <Posten label="Gericht & Grundbuch" klein="ca. 1 %" wert={eur(r.gericht)} />
            {r.san > 0 ? <Posten label="Sanierung & Räumung" wert={eur(r.san)} /> : null}
            <Posten label="Gesamt-Cash" wert={eur(r.gesamt)} fett />
            <div className="mt-2 flex justify-between text-xs text-zinc-500">
              <span>Nettorendite: <b className="text-zinc-800">{r.rendite != null ? `${r.rendite.toFixed(1)} %` : "—"}</b></span>
              <span>Preis/m²: <b className="text-zinc-800">{r.qmPreis ? eur(r.qmPreis) : "—"}</b></span>
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-zinc-500">
            Gerechnet als Barkauf. Wer finanzieren will, braucht die feste Bankzusage vor dem Termin – die
            Sicherheitsleistung ist im Termin fällig, der Rest bis zum Verteilungstermin. Bewirtschaftung pauschal
            20 % der Jahreskaltmiete. Keine Rechts- oder Anlageberatung.
          </p>
        </div>
      </div>

      {/* Bekanntmachung */}
      {ausPortal ? (
        <div className="rounded-xl border border-zinc-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-zinc-900">Bekanntmachung des Gerichts</div>
            <div className="flex flex-wrap items-center gap-2">
              {gutachten && detail ? <AnhangKnopf d={detail} a={gutachten} /> : null}
              <button
                type="button"
                onClick={() => setZeigeBekanntmachung((v) => !v)}
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                {zeigeBekanntmachung ? "Einklappen" : "Alles anzeigen"}
              </button>
            </div>
          </div>
          {zeigeBekanntmachung ? (
            <div className="mt-3">
              <ZvgBekanntmachung pfad={`/properties/${id}/bekanntmachung`} />
            </div>
          ) : null}
        </div>
      ) : auction.sourceUrl ? (
        <a href={auction.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-zinc-500 underline hover:text-indigo-700">
          Quelle öffnen ↗
        </a>
      ) : null}
    </div>
  );
}
