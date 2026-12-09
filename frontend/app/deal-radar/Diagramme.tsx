"use client";

// Diagramme fuer Deal-Radar und Szenario-Studio. Reines SVG (keine Zusatzpakete), mit Hover-Tooltip.
// Farben: Fix & Flip = Amber, Buy & Hold = Indigo (gut unterscheidbar, auch bei Farbschwaeche);
// Ertrag = Smaragd, Kosten = Rose – immer zusaetzlich beschriftet, nie Farbe allein.

import { useState, type ReactNode } from "react";

export const FARBE = {
  flip: "#d97706",
  hold: "#4f46e5",
  holdHell: "#c7d2fe",
  schuld: "#e4e4e7",
  plus: "#059669",
  minus: "#e11d48",
  neutral: "#a1a1aa",
  achse: "#e4e4e7",
  text: "#52525b"
};

export function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Math.round(n));
}
export function eurKurz(n: number) {
  const a = Math.abs(n);
  const v = n < 0 ? "−" : "";
  if (a >= 1_000_000) return `${v}${(a / 1_000_000).toLocaleString("de-DE", { maximumFractionDigits: 2 })} Mio €`;
  if (a >= 10_000) return `${v}${Math.round(a / 1_000).toLocaleString("de-DE")} T€`;
  return `${v}${Math.round(a).toLocaleString("de-DE")} €`;
}
export function pct(n: number, stellen = 1) {
  if (!Number.isFinite(n)) return "–";
  return `${(n * 100).toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen })} %`;
}

function Tooltip({ x, y, breite, children }: { x: number; y: number; breite: number; children: ReactNode }) {
  const links = x > breite / 2;
  return (
    <div
      className="pointer-events-none absolute z-10 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] leading-snug text-zinc-700 shadow-lg"
      style={{ left: `${(x / breite) * 100}%`, top: y, transform: `translate(${links ? "calc(-100% - 10px)" : "10px"}, -50%)`, whiteSpace: "nowrap" }}
    >
      {children}
    </div>
  );
}

// ── Punkte-Ring ──────────────────────────────────────────────────────────────

export function ScoreRing({ wert, groesse = 52 }: { wert: number; groesse?: number }) {
  const r = groesse / 2 - 5;
  const u = 2 * Math.PI * r;
  const farbe = wert >= 70 ? FARBE.plus : wert >= 50 ? FARBE.flip : FARBE.neutral;
  return (
    <svg width={groesse} height={groesse} viewBox={`0 0 ${groesse} ${groesse}`} role="img" aria-label={`Passung ${wert} von 100`}>
      <circle cx={groesse / 2} cy={groesse / 2} r={r} fill="none" stroke="#f4f4f5" strokeWidth={5} />
      <circle
        cx={groesse / 2} cy={groesse / 2} r={r} fill="none" stroke={farbe} strokeWidth={5} strokeLinecap="round"
        strokeDasharray={`${(u * Math.max(0, Math.min(100, wert))) / 100} ${u}`} transform={`rotate(-90 ${groesse / 2} ${groesse / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={groesse * 0.3} fontWeight={700} fill="#18181b">{wert}</text>
    </svg>
  );
}

// ── Wasserfall ───────────────────────────────────────────────────────────────

export type WPosten = { label: string; wert: number; art: "start" | "minus" | "ende" };

export function Wasserfall({ posten, hoehe = 260 }: { posten: WPosten[]; hoehe?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const B = 720, H = hoehe, L = 8, R = 8, O = 22, U = 44;
  // laufende Summe
  let lauf = 0;
  const balken = posten.map((p) => {
    if (p.art === "start") { lauf = p.wert; return { ...p, von: 0, bis: p.wert }; }
    if (p.art === "ende") return { ...p, von: 0, bis: p.wert };
    const von = lauf; lauf -= p.wert; return { ...p, von, bis: lauf };
  });
  const maxV = Math.max(1, ...balken.map((b) => Math.max(b.von, b.bis)));
  const minV = Math.min(0, ...balken.map((b) => Math.min(b.von, b.bis)));
  const y = (v: number) => O + ((maxV - v) / (maxV - minV)) * (H - O - U);
  const schritt = (B - L - R) / balken.length;
  const w = Math.min(64, schritt * 0.62);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${B} ${H}`} className="w-full" role="img" aria-label="Gewinn-Wasserfall">
        <line x1={L} x2={B - R} y1={y(0)} y2={y(0)} stroke={FARBE.achse} />
        {balken.map((b, i) => {
          const x = L + schritt * i + (schritt - w) / 2;
          const top = y(Math.max(b.von, b.bis)), bot = y(Math.min(b.von, b.bis));
          const farbe = b.art === "start" ? "#3f3f46" : b.art === "minus" ? FARBE.minus : b.wert >= 0 ? FARBE.plus : FARBE.minus;
          const naechst = balken[i + 1];
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={L + schritt * i} y={O - 10} width={schritt} height={H - O - U + 20} fill="transparent" />
              <rect x={x} y={top} width={w} height={Math.max(2, bot - top)} rx={4} fill={farbe} opacity={hover == null || hover === i ? 1 : 0.45} />
              {naechst && naechst.art !== "ende" ? (
                <line x1={x + w} x2={x + schritt} y1={y(b.bis)} y2={y(b.bis)} stroke={FARBE.neutral} strokeDasharray="3 3" />
              ) : null}
              <text x={x + w / 2} y={top - 6} textAnchor="middle" fontSize={11} fill={FARBE.text} fontWeight={b.art !== "minus" ? 700 : 500}>
                {b.art === "minus" ? `−${eurKurz(b.wert)}` : eurKurz(b.wert)}
              </text>
              {b.label.split("\n").map((t, k) => (
                <text key={k} x={x + w / 2} y={H - U + 16 + k * 14} textAnchor="middle" fontSize={11} fill={FARBE.text}>{t}</text>
              ))}
            </g>
          );
        })}
      </svg>
      {hover != null ? (
        <Tooltip x={L + schritt * hover + schritt / 2} y={y(Math.max(balken[hover].von, balken[hover].bis))} breite={B}>
          <b>{balken[hover].label.replace(/-?\n/g, "")}</b>: {balken[hover].art === "minus" ? "−" : ""}{eur(balken[hover].wert)}
        </Tooltip>
      ) : null}
    </div>
  );
}

// ── Gestapelte Flaeche (Vermoegensaufbau) ────────────────────────────────────

export function Vermoegensaufbau({ jahre, start }: {
  jahre: { jahr: number; restschuld: number; ekImObjekt: number; kumCashflow: number }[];
  start: { restschuld: number; ekImObjekt: number };
}) {
  const [hover, setHover] = useState<number | null>(null);
  const B = 720, H = 280, L = 58, R = 16, O = 16, U = 30;
  const punkte = [{ jahr: 0, restschuld: start.restschuld, ekImObjekt: start.ekImObjekt, kumCashflow: 0 }, ...jahre];
  const maxV = Math.max(1, ...punkte.map((p) => p.restschuld + p.ekImObjekt + Math.max(0, p.kumCashflow)));
  const minV = Math.min(0, ...punkte.map((p) => p.kumCashflow));
  const n = punkte.length - 1 || 1;
  const x = (i: number) => L + (i / n) * (B - L - R);
  const y = (v: number) => O + ((maxV - v) / (maxV - minV)) * (H - O - U);
  const flaeche = (unten: (p: typeof punkte[number]) => number, oben: (p: typeof punkte[number]) => number) =>
    `M${punkte.map((p, i) => `${x(i)},${y(oben(p))}`).join(" L")} L${punkte.map((p, i) => `${x(punkte.length - 1 - i)},${y(unten(punkte[punkte.length - 1 - i]))}`).join(" L")} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => minV + t * (maxV - minV));
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${B} ${H}`} className="w-full" role="img" aria-label="Vermögensaufbau über die Jahre"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(ev) => {
          const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((ev.clientX - r.left) / r.width) * B;
          setHover(Math.max(0, Math.min(punkte.length - 1, Math.round(((px - L) / (B - L - R)) * n))));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={B - R} y1={y(t)} y2={y(t)} stroke="#f4f4f5" />
            <text x={L - 6} y={y(t)} textAnchor="end" dominantBaseline="central" fontSize={10} fill={FARBE.text}>{eurKurz(t)}</text>
          </g>
        ))}
        <path d={flaeche(() => 0, (p) => p.restschuld)} fill={FARBE.schuld} />
        <path d={flaeche((p) => p.restschuld, (p) => p.restschuld + p.ekImObjekt)} fill={FARBE.holdHell} stroke="#fff" strokeWidth={2} />
        <path d={`M${punkte.map((p, i) => `${x(i)},${y(p.restschuld + p.ekImObjekt)}`).join(" L")}`} fill="none" stroke={FARBE.hold} strokeWidth={2} />
        <path d={`M${punkte.map((p, i) => `${x(i)},${y(p.kumCashflow)}`).join(" L")}`} fill="none" stroke={FARBE.plus} strokeWidth={2} strokeDasharray="5 4" />
        {punkte.map((p, i) => (i % Math.max(1, Math.ceil(n / 8)) === 0 || i === n ? (
          <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize={10} fill={FARBE.text}>{i === 0 ? "Kauf" : `J ${p.jahr}`}</text>
        ) : null))}
        {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={O} y2={H - U} stroke={FARBE.neutral} strokeDasharray="3 3" /> : null}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-zinc-600">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-sm" style={{ background: FARBE.holdHell, outline: `2px solid ${FARBE.hold}`, outlineOffset: -2 }} />Eigenkapital im Objekt (Wert − Restschuld)</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-sm" style={{ background: FARBE.schuld }} />Restschuld Bank</span>
        <span className="inline-flex items-center gap-1"><span className="h-0.5 w-4" style={{ borderTop: `2px dashed ${FARBE.plus}` }} />Summe Cashflows nach Steuer</span>
      </div>
      {hover != null ? (
        <Tooltip x={x(hover)} y={y(punkte[hover].restschuld + punkte[hover].ekImObjekt)} breite={B}>
          <b>{hover === 0 ? "Nach Kauf" : `Jahr ${punkte[hover].jahr}`}</b><br />
          Objektwert: {eur(punkte[hover].restschuld + punkte[hover].ekImObjekt)}<br />
          Restschuld: {eur(punkte[hover].restschuld)}<br />
          Eigenkapital im Objekt: <b>{eur(punkte[hover].ekImObjekt)}</b><br />
          Cashflows bisher: {eur(punkte[hover].kumCashflow)}
        </Tooltip>
      ) : null}
    </div>
  );
}

// ── Balken je Jahr (positiv/negativ) ─────────────────────────────────────────

export function CashflowBalken({ werte }: { werte: { label: string; wert: number; vorSteuer: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const B = 720, H = 200, L = 52, R = 8, O = 14, U = 24;
  const maxV = Math.max(1, ...werte.map((w) => Math.max(w.wert, w.vorSteuer)));
  const minV = Math.min(0, ...werte.map((w) => Math.min(w.wert, w.vorSteuer)));
  const y = (v: number) => O + ((maxV - v) / (maxV - minV || 1)) * (H - O - U);
  const schritt = (B - L - R) / Math.max(1, werte.length);
  const w = Math.max(4, schritt - 4);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${B} ${H}`} className="w-full" role="img" aria-label="Cashflow nach Steuer je Jahr">
        {[maxV, 0, minV].filter((v, i, a) => a.indexOf(v) === i).map((t) => (
          <g key={t}>
            <line x1={L} x2={B - R} y1={y(t)} y2={y(t)} stroke={t === 0 ? FARBE.neutral : "#f4f4f5"} />
            <text x={L - 6} y={y(t)} textAnchor="end" dominantBaseline="central" fontSize={10} fill={FARBE.text}>{eurKurz(t)}</text>
          </g>
        ))}
        {werte.map((d, i) => {
          const x = L + schritt * i + 2;
          const top = y(Math.max(0, d.wert)), bot = y(Math.min(0, d.wert));
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={L + schritt * i} y={O} width={schritt} height={H - O - U} fill="transparent" />
              <rect x={x} y={top} width={w} height={Math.max(2, bot - top)} rx={3} fill={d.wert >= 0 ? FARBE.plus : FARBE.minus} opacity={hover == null || hover === i ? 1 : 0.5} />
              <circle cx={x + w / 2} cy={y(d.vorSteuer)} r={3} fill="#fff" stroke={FARBE.text} strokeWidth={1.5} />
              {(i % Math.max(1, Math.ceil(werte.length / 10)) === 0) ? (
                <text x={x + w / 2} y={H - 8} textAnchor="middle" fontSize={10} fill={FARBE.text}>{d.label}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex gap-3 text-[11px] text-zinc-600">
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-sm" style={{ background: FARBE.plus }} />Cashflow nach Steuer</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: FARBE.text }} />vor Steuer</span>
      </div>
      {hover != null ? (
        <Tooltip x={L + schritt * hover + schritt / 2} y={y(Math.max(werte[hover].wert, werte[hover].vorSteuer))} breite={B}>
          <b>{werte[hover].label}</b><br />nach Steuer: {eur(werte[hover].wert)} ({eur(werte[hover].wert / 12)}/Monat)<br />vor Steuer: {eur(werte[hover].vorSteuer)}
        </Tooltip>
      ) : null}
    </div>
  );
}

// ── Heatmap (Sensitivitaet) ──────────────────────────────────────────────────

function heatFarbe(v: number, max: number): string {
  // divergierend: Rose (Verlust) – Grau (0) – Smaragd (Gewinn)
  const t = Math.max(-1, Math.min(1, v / (max || 1)));
  const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
  const grau = [244, 244, 245], gruen = [5, 150, 105], rot = [225, 29, 72];
  const c = t >= 0 ? mix(grau, gruen, Math.pow(t, 0.8)) : mix(grau, rot, Math.pow(-t, 0.8));
  return `rgb(${c.join(",")})`;
}

export function Heatmap({ zeilen, spalten, werte, markZeile, markSpalte, onWaehle }: {
  zeilen: string[]; spalten: string[]; werte: number[][]; markZeile?: number; markSpalte?: number;
  onWaehle?: (zeile: number, spalte: number) => void;
}) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const max = Math.max(1, ...werte.flat().map(Math.abs));
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate text-[11px] tabular-nums" style={{ borderSpacing: 2 }}>
        <thead>
          <tr>
            <th className="px-1 text-left font-medium text-zinc-500">Gebot \ Verkaufspreis</th>
            {spalten.map((s, j) => <th key={s} className={`px-1 font-medium ${j === markSpalte ? "text-zinc-900" : "text-zinc-500"}`}>{s}</th>)}
          </tr>
        </thead>
        <tbody>
          {werte.map((zeile, i) => (
            <tr key={zeilen[i]}>
              <th className={`whitespace-nowrap px-1 text-left font-medium ${i === markZeile ? "text-zinc-900" : "text-zinc-500"}`}>{zeilen[i]}</th>
              {zeile.map((v, j) => {
                const an = i === markZeile && j === markSpalte;
                const hv = hover && hover[0] === i && hover[1] === j;
                const dunkel = Math.abs(v) / max > 0.55;
                return (
                  <td
                    key={j}
                    onMouseEnter={() => setHover([i, j])}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => onWaehle?.(i, j)}
                    title={`Gebot ${zeilen[i]}, Verkaufspreis ${spalten[j]}: ${eur(v)} nach Steuer`}
                    className={`cursor-pointer rounded px-1 py-1.5 text-center ${dunkel ? "text-white" : "text-zinc-800"} ${an ? "ring-2 ring-zinc-900" : hv ? "ring-2 ring-zinc-400" : ""}`}
                    style={{ background: heatFarbe(v, max) }}
                  >
                    {eurKurz(v)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
        <span>Verlust</span>
        <span className="h-2 w-32 rounded-full" style={{ background: `linear-gradient(90deg, ${heatFarbe(-max, max)}, ${heatFarbe(0, max)}, ${heatFarbe(max, max)})` }} />
        <span>Gewinn nach Steuer</span>
        <span className="ml-2">· schwarzer Rahmen = aktuelle Annahme · Klick übernimmt Gebot und Verkaufspreis</span>
      </div>
    </div>
  );
}

// ── Gebots-Leiste: Wertgrenzen und eigene Grenzen auf einer Skala ────────────

export function GebotsLeiste({ verkehrswert, marken, zonen = true }: {
  verkehrswert: number;
  zonen?: boolean;   // 5/10- und 7/10-Felder nur bei Zwangsversteigerungen
  marken: { label: string; wert: number; farbe: string; oben?: boolean }[];
}) {
  // Wertgrenzen (oben) als Striche mit Text; eigene Grenzen als Punkte auf der Leiste + Legende darunter
  // (so ueberlappen nahe beieinander liegende Werte nicht).
  const B = 720, H = 58, L = 16, R = 16, Y = 38;
  const max = Math.max(verkehrswert * 1.15, ...marken.map((m) => m.wert)) || 1;
  const x = (v: number) => L + (Math.max(0, v) / max) * (B - L - R);
  const anker = (px: number) => (px < 90 ? "start" : px > B - 90 ? "end" : "middle");
  const oben = marken.filter((m) => m.oben);
  const punkte = marken.filter((m) => !m.oben).sort((a, b) => a.wert - b.wert);
  return (
    <div>
      <svg viewBox={`0 0 ${B} ${H}`} className="w-full" role="img" aria-label="Gebot im Verhältnis zu den Wertgrenzen">
        {zonen ? <>
          <rect x={L} y={Y - 6} width={x(verkehrswert * 0.5) - L} height={12} rx={6} fill="#ffe4e6" />
          <rect x={x(verkehrswert * 0.5)} y={Y - 6} width={x(verkehrswert * 0.7) - x(verkehrswert * 0.5)} height={12} fill="#fef3c7" />
          <rect x={x(verkehrswert * 0.7)} y={Y - 6} width={B - R - x(verkehrswert * 0.7)} height={12} rx={6} fill="#d1fae5" />
        </> : <rect x={L} y={Y - 6} width={B - L - R} height={12} rx={6} fill="#f4f4f5" />}
        {oben.map((m) => (
          <g key={m.label}>
            <line x1={x(m.wert)} x2={x(m.wert)} y1={Y - 13} y2={Y + 6} stroke={m.farbe} strokeWidth={2} />
            <text x={x(m.wert)} y={Y - 18} textAnchor={anker(x(m.wert))} fontSize={11} fill={FARBE.text}><tspan fontWeight={700}>{m.label}</tspan> {eurKurz(m.wert)}</text>
          </g>
        ))}
        {/* Ihr Gebot als Ring (unten), die anderen Punkte darueber – so bleibt jeder sichtbar */}
        {[...punkte].sort((a, b) => (a.label.startsWith("Ihr ") ? -1 : b.label.startsWith("Ihr ") ? 1 : 0)).map((m) => (
          <circle key={m.label} cx={x(m.wert)} cy={Y} r={m.label.startsWith("Ihr ") ? 9 : 5} fill={m.label.startsWith("Ihr ") ? "#fff" : m.farbe}
            stroke={m.label.startsWith("Ihr ") ? m.farbe : "#fff"} strokeWidth={m.label.startsWith("Ihr ") ? 3 : 1.5}>
            <title>{`${m.label}: ${eur(m.wert)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-600">
        {punkte.map((m) => (
          <span key={m.label} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={m.label.startsWith("Ihr ") ? { border: `2.5px solid ${m.farbe}` } : { background: m.farbe }} />
            <span className="font-semibold" style={{ color: m.farbe === "#18181b" ? undefined : m.farbe }}>{m.label}</span>
            <span className="tabular-nums">{eur(m.wert)} · {Math.round((m.wert / (verkehrswert || 1)) * 100)} % {zonen ? "VW" : "Angebot"}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Zwei Balken nebeneinander (Vergleich) ────────────────────────────────────

export function VergleichsBalken({ zeilen }: { zeilen: { label: string; flip: number; hold: number; format: (n: number) => string }[] }) {
  return (
    <div className="space-y-4">
      {zeilen.map((z) => {
        const max = Math.max(1e-9, Math.abs(z.flip), Math.abs(z.hold));
        return (
          <div key={z.label}>
            <div className="mb-1 text-xs font-medium text-zinc-600">{z.label}</div>
            {([["Fix & Flip", z.flip, FARBE.flip], ["Buy & Hold", z.hold, FARBE.hold]] as [string, number, string][]).map(([n, v, f]) => (
              <div key={n} className="mb-1 flex items-center gap-2">
                <span className="w-20 shrink-0 text-[11px] text-zinc-500">{n}</span>
                <div className="relative h-5 flex-1 rounded bg-zinc-50">
                  <div className="absolute inset-y-0 left-0 rounded" style={{ width: `${Math.max(1, (Math.max(0, v) / max) * 100)}%`, background: v >= 0 ? f : FARBE.minus }} />
                </div>
                <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-zinc-900">{z.format(v)}</span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
