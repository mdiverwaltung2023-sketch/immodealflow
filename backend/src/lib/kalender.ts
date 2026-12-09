// Kalender (Marco 09.12.2026): alle wichtigen Termine aus Oikos an einem Ort
// und als eigener Kalender "Infinity Oikos" in Google (aufs Handy).
//
// Quellen (nur eigene Daten):
//   - Versteigerungstermine der eigenen Deals (Property mit AuctionInfo, nicht abgelehnt)
//   - Ziel-Notartermine aus der Verkaufsabwicklung (als Verkaeufer oder Kaeufer)
//   - eigene Termine (Besichtigung, Notar, Bank, Handwerker, Sonstiges)
//
// Google: OAuth mit dem engen Scope calendar.app.created. Oikos legt einen eigenen
// Kalender an und schreibt nur dorthin (Richtung Oikos -> Google). Kein Zusatzpaket,
// nur fetch. Refresh-Token AES-256-GCM-verschluesselt in GoogleKalender.

import type { Express, Request, Response } from "express";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth } from "./auth.js";

// ── Konfiguration ───────────────────────────────────────────────────────────

const ZONE = "Europe/Berlin";
const SCOPE = "openid email https://www.googleapis.com/auth/calendar.app.created";
const API = "https://www.googleapis.com/calendar/v3";

function clientId() { return process.env.GOOGLE_KALENDER_CLIENT_ID || ""; }
function clientSecret() { return process.env.GOOGLE_KALENDER_CLIENT_SECRET || ""; }
function redirectUri() {
  return process.env.GOOGLE_KALENDER_REDIRECT_URI || "https://api.infinityoikos.com/kalender/google/callback";
}
function frontend() {
  return (process.env.FRONTEND_ORIGIN?.split(",")[0] ?? "https://infinityoikos.com").trim().replace(/\/+$/, "");
}
export function googleEingerichtet() { return !!(clientId() && clientSecret()); }

// ── Typen ───────────────────────────────────────────────────────────────────

export const ARTEN = ["VERSTEIGERUNG", "NOTAR", "BESICHTIGUNG", "BANK", "HANDWERKER", "SONSTIGES"] as const;
export type Art = (typeof ARTEN)[number];

export type Eintrag = {
  key: string;
  art: Art;
  titel: string;
  datum: string;          // YYYY-MM-DD (Berlin)
  bisDatum: string;       // YYYY-MM-DD inklusive
  uhrzeit: string | null; // HH:MM (Berlin), null = ganztaegig
  bisUhrzeit: string | null;
  startIso: string;
  endeIso: string | null;
  ganztaegig: boolean;
  ort: string | null;
  notiz: string | null;
  quelle: "TERMIN" | "DEAL" | "VERKAUF";
  link: string | null;
  bearbeitbar: boolean;
  terminId: string | null;
  propertyId: string | null;
  details: { aktenzeichen?: string | null; verkehrswert?: number | null; bietlimit?: number | null; objekt?: string | null } | null;
};

// ── Zeit-Helfer (Berlin) ────────────────────────────────────────────────────

const FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
function berlin(d: Date) {
  const t = Object.fromEntries(FMT.formatToParts(d).map((p) => [p.type, p.value]));
  return { datum: `${t.year}-${t.month}-${t.day}`, uhrzeit: `${t.hour}:${t.minute}` };
}
function plusTage(datum: string, n: number) {
  const d = new Date(`${datum}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function eur(n: number) {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}

// ── Eintraege sammeln ───────────────────────────────────────────────────────

export async function eintraegeFuer(userId: string): Promise<Eintrag[]> {
  const [termine, deals, verkaeufe] = await Promise.all([
    prisma.kalenderTermin.findMany({ where: { userId }, orderBy: { beginn: "asc" } }),
    prisma.property.findMany({
      where: { ownerId: userId, status: { not: "REJECTED" }, auction: { is: { auctionDate: { not: null } } } },
      select: { id: true, title: true, location: true, auction: true }
    }),
    prisma.saleProcess.findMany({
      where: {
        OR: [{ sellerId: userId }, { buyerId: userId }],
        currentStage: { notIn: ["ABGEBROCHEN", "ABGESCHLOSSEN"] },
        targetClosingDate: { not: null }
      },
      select: { id: true, sellerId: true, targetClosingDate: true, agreedPrice: true, listing: { select: { title: true, city: true } } }
    })
  ]);

  const titelVon = new Map<string, string>();
  const ids = termine.map((t) => t.propertyId).filter((x): x is string => !!x);
  if (ids.length) {
    const ps = await prisma.property.findMany({ where: { id: { in: ids }, ownerId: userId }, select: { id: true, title: true } });
    ps.forEach((p) => titelVon.set(p.id, p.title));
  }

  const out: Eintrag[] = [];

  for (const t of termine) {
    const a = berlin(t.beginn);
    const e = t.ende ? berlin(t.ende) : null;
    out.push({
      key: `termin:${t.id}`,
      art: (ARTEN as readonly string[]).includes(t.art) ? (t.art as Art) : "SONSTIGES",
      titel: t.titel,
      datum: a.datum,
      bisDatum: e && e.datum > a.datum ? e.datum : a.datum,
      uhrzeit: t.ganztaegig ? null : a.uhrzeit,
      bisUhrzeit: t.ganztaegig || !e ? null : e.uhrzeit,
      startIso: t.beginn.toISOString(),
      endeIso: t.ende?.toISOString() ?? null,
      ganztaegig: t.ganztaegig,
      ort: t.ort,
      notiz: t.notiz,
      quelle: "TERMIN",
      link: t.propertyId ? `/property/${t.propertyId}` : null,
      bearbeitbar: true,
      terminId: t.id,
      propertyId: t.propertyId,
      details: t.propertyId ? { objekt: titelVon.get(t.propertyId) ?? null } : null
    });
  }

  for (const p of deals) {
    const au = p.auction!;
    const d = au.auctionDate!;
    const b = berlin(d);
    const ganz = b.uhrzeit === "00:00";
    const ende = new Date(d.getTime() + 60 * 60 * 1000);
    const notiz = [
      au.caseNumber ? `Aktenzeichen ${au.caseNumber}` : null,
      au.marketValue ? `Verkehrswert ${eur(au.marketValue)}` : null,
      au.bidLimit ? `Bietlimit ${eur(au.bidLimit)}` : null,
      p.location ? `Objekt: ${p.location}` : null
    ].filter(Boolean).join("\n");
    out.push({
      key: `deal:${p.id}`,
      art: "VERSTEIGERUNG",
      titel: `Versteigerung · ${p.title}`,
      datum: b.datum,
      bisDatum: b.datum,
      uhrzeit: ganz ? null : b.uhrzeit,
      bisUhrzeit: ganz ? null : berlin(ende).uhrzeit,
      startIso: d.toISOString(),
      endeIso: ganz ? null : ende.toISOString(),
      ganztaegig: ganz,
      ort: au.auctionLocation || null,
      notiz: notiz || null,
      quelle: "DEAL",
      link: `/property/${p.id}`,
      bearbeitbar: false,
      terminId: null,
      propertyId: p.id,
      details: { aktenzeichen: au.caseNumber, verkehrswert: au.marketValue, bietlimit: au.bidLimit, objekt: p.location }
    });
  }

  for (const s of verkaeufe) {
    const b = berlin(s.targetClosingDate!);
    const rolle = s.sellerId === userId ? "Verkauf" : "Kauf";
    out.push({
      key: `verkauf:${s.id}`,
      art: "NOTAR",
      titel: `Notartermin (Ziel) · ${s.listing.title}`,
      datum: b.datum,
      bisDatum: b.datum,
      uhrzeit: null,
      bisUhrzeit: null,
      startIso: s.targetClosingDate!.toISOString(),
      endeIso: null,
      ganztaegig: true,
      ort: s.listing.city || null,
      notiz: [`${rolle} über Oikos`, s.agreedPrice ? `Vereinbarter Preis ${eur(s.agreedPrice)}` : null].filter(Boolean).join("\n"),
      quelle: "VERKAUF",
      link: `/sales/${s.id}`,
      bearbeitbar: false,
      terminId: null,
      propertyId: null,
      details: null
    });
  }

  out.sort((x, y) => (x.datum + (x.uhrzeit ?? "00:00")).localeCompare(y.datum + (y.uhrzeit ?? "00:00")));
  return out;
}

// ── Token-Verschluesselung ──────────────────────────────────────────────────

function schluessel() {
  const basis = process.env.KALENDER_TOKEN_KEY || `${process.env.CLERK_SECRET_KEY || ""}|oikos-kalender`;
  return createHash("sha256").update(basis).digest();
}
export function verschluesseln(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", schluessel(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}
export function entschluesseln(wert: string) {
  const [iv, tag, enc] = wert.split(".").map((s) => Buffer.from(s, "base64"));
  const d = createDecipheriv("aes-256-gcm", schluessel(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}

// ── OAuth-State (signiert, 15 Min.) ─────────────────────────────────────────

function stateErzeugen(userId: string) {
  const roh = Buffer.from(JSON.stringify({ u: userId, t: Date.now(), n: randomBytes(6).toString("hex") })).toString("base64url");
  const sig = createHmac("sha256", schluessel()).update(roh).digest("base64url");
  return `${roh}.${sig}`;
}
function statePruefen(state: string): string | null {
  const [roh, sig] = state.split(".");
  if (!roh || !sig) return null;
  const soll = createHmac("sha256", schluessel()).update(roh).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(soll);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const j = JSON.parse(Buffer.from(roh, "base64url").toString("utf8")) as { u: string; t: number };
    if (Date.now() - j.t > 15 * 60 * 1000) return null;
    return j.u;
  } catch { return null; }
}

// ── Google-API ──────────────────────────────────────────────────────────────

class GoogleFehler extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const zugriff = new Map<string, { token: string; bis: number }>();

async function accessToken(userId: string, refreshEnc: string) {
  const c = zugriff.get(userId);
  if (c && c.bis > Date.now() + 60_000) return c.token;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId(), client_secret: clientSecret(),
      refresh_token: entschluesseln(refreshEnc), grant_type: "refresh_token"
    })
  });
  const j = (await r.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!r.ok || !j.access_token) {
    throw new GoogleFehler(r.status, j.error === "invalid_grant" ? "Google-Zugang abgelaufen – bitte neu verbinden" : `Token-Fehler: ${j.error ?? r.status}`);
  }
  zugriff.set(userId, { token: j.access_token, bis: Date.now() + (j.expires_in ?? 3600) * 1000 });
  return j.access_token;
}

async function g<T = unknown>(token: string, methode: string, pfad: string, body?: unknown): Promise<T> {
  const r = await fetch(API + pfad, {
    method: methode,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  if (r.status === 204) return undefined as T;
  const text = await r.text();
  if (!r.ok) {
    let msg = text.slice(0, 300);
    try { msg = (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? msg; } catch { /* roh */ }
    throw new GoogleFehler(r.status, msg);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

const FARBE_GOOGLE: Record<Art, string> = {
  VERSTEIGERUNG: "11", // Tomate
  NOTAR: "10",         // Basilikum
  BESICHTIGUNG: "7",   // Pfau
  BANK: "5",           // Banane
  HANDWERKER: "3",     // Weintraube (lila wie in Oikos)
  SONSTIGES: "9"       // Heidelbeere
};

function googleId(userId: string, key: string) {
  // Google erlaubt Kleinbuchstaben a-v und Ziffern – Hex passt.
  return "oikos" + createHash("sha256").update(`${userId}|${key}`).digest("hex").slice(0, 40);
}

function googleEvent(e: Eintrag) {
  const basis = frontend();
  const beschreibung = [e.notiz, e.link ? `In Oikos öffnen: ${basis}${e.link}` : `${basis}/kalender`].filter(Boolean).join("\n\n");
  const zeit = e.ganztaegig
    ? { start: { date: e.datum }, end: { date: plusTage(e.bisDatum, 1) } }
    : {
        start: { dateTime: e.startIso, timeZone: ZONE },
        end: { dateTime: e.endeIso ?? new Date(new Date(e.startIso).getTime() + 3600_000).toISOString(), timeZone: ZONE }
      };
  const erinnerung = e.art === "VERSTEIGERUNG"
    ? [{ method: "popup", minutes: 24 * 60 }, { method: "popup", minutes: 120 }]
    : e.ganztaegig ? [{ method: "popup", minutes: 15 * 60 }] : [{ method: "popup", minutes: 60 }];
  return {
    summary: e.titel,
    description: beschreibung,
    location: e.ort ?? undefined,
    colorId: FARBE_GOOGLE[e.art],
    status: "confirmed",
    reminders: { useDefault: false, overrides: erinnerung },
    source: { title: "Infinity Oikos", url: `${basis}${e.link ?? "/kalender"}` },
    ...zeit
  };
}

type GEvent = { id: string; extendedProperties?: { private?: Record<string, string> } };

async function kalenderSicherstellen(token: string, userId: string, vorhanden: string | null) {
  if (vorhanden) return vorhanden;
  const k = await g<{ id: string }>(token, "POST", "/calendars", {
    summary: "Infinity Oikos",
    description: "Termine aus Infinity Oikos – Versteigerungen, Notartermine, Besichtigungen. Wird von Oikos gepflegt.",
    timeZone: ZONE
  });
  await prisma.googleKalender.update({ where: { userId }, data: { kalenderId: k.id } });
  return k.id;
}

// ── Synchronisierung ────────────────────────────────────────────────────────

const laeuft = new Set<string>();
const nochmal = new Set<string>();

export async function syncNutzer(userId: string, versuch = 0): Promise<void> {
  if (!googleEingerichtet()) return;
  if (laeuft.has(userId)) { nochmal.add(userId); return; }
  const link = await prisma.googleKalender.findUnique({ where: { userId } });
  if (!link) return;
  laeuft.add(userId);
  let neuAnlegen = false;
  try {
    const token = await accessToken(userId, link.refreshToken);
    const kal = await kalenderSicherstellen(token, userId, link.kalenderId);
    const kalPfad = `/calendars/${encodeURIComponent(kal)}/events`;

    const soll = await eintraegeFuer(userId);
    const ist = new Map<string, string>();
    let seite: string | undefined;
    do {
      const q = new URLSearchParams({ privateExtendedProperty: "oikos=1", maxResults: "2500", showDeleted: "false" });
      if (seite) q.set("pageToken", seite);
      const r = await g<{ items?: GEvent[]; nextPageToken?: string }>(token, "GET", `${kalPfad}?${q}`);
      for (const ev of r.items ?? []) ist.set(ev.id, ev.extendedProperties?.private?.h ?? "");
      seite = r.nextPageToken;
    } while (seite);

    const gesehen = new Set<string>();
    for (const e of soll) {
      const id = googleId(userId, e.key);
      gesehen.add(id);
      const body = googleEvent(e);
      const h = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 16);
      if (ist.get(id) === h) continue;
      const voll = { ...body, id, extendedProperties: { private: { oikos: "1", h, key: e.key } } };
      if (ist.has(id)) {
        await g(token, "PUT", `${kalPfad}/${id}`, voll);
      } else {
        try {
          await g(token, "POST", kalPfad, voll);
        } catch (err) {
          // 409: ID existiert noch als geloeschtes Ereignis -> wiederbeleben
          if (err instanceof GoogleFehler && err.status === 409) await g(token, "PUT", `${kalPfad}/${id}`, voll);
          else throw err;
        }
      }
    }
    for (const id of ist.keys()) {
      if (!gesehen.has(id)) {
        try { await g(token, "DELETE", `${kalPfad}/${id}`); }
        catch (err) { if (!(err instanceof GoogleFehler && (err.status === 404 || err.status === 410))) throw err; }
      }
    }
    await prisma.googleKalender.update({
      where: { userId }, data: { letzterSync: new Date(), letzterFehler: null, anzahl: soll.length }
    });
  } catch (err) {
    // Kalender in Google geloescht -> einmal neu anlegen
    if (err instanceof GoogleFehler && err.status === 404 && versuch === 0 && link.kalenderId) {
      await prisma.googleKalender.update({ where: { userId }, data: { kalenderId: null } });
      neuAnlegen = true;
      return;
    }
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[kalender] Sync fehlgeschlagen:", userId, msg);
    await prisma.googleKalender.update({ where: { userId }, data: { letzterFehler: msg.slice(0, 300) } }).catch(() => {});
  } finally {
    laeuft.delete(userId);
    if (neuAnlegen) await syncNutzer(userId, 1);
    else if (nochmal.delete(userId)) void syncNutzer(userId);
  }
}

/** Nach Aenderungen im Hintergrund anstossen (blockiert die Antwort nicht). */
export function syncAnstossen(userId: string) {
  void syncNutzer(userId).catch(() => {});
}

export function startKalenderScheduler(): void {
  if ((process.env.KALENDER_SYNC || "").toLowerCase() === "off") return;
  if (!googleEingerichtet()) return;
  const lauf = async () => {
    const alle = await prisma.googleKalender.findMany({ select: { userId: true } }).catch(() => []);
    for (const { userId } of alle) await syncNutzer(userId);
  };
  setTimeout(() => void lauf(), 180_000);
  setInterval(() => void lauf(), 15 * 60 * 1000);
}

async function googleStatus(userId: string) {
  const l = await prisma.googleKalender.findUnique({ where: { userId } });
  return {
    eingerichtet: googleEingerichtet(),
    verbunden: !!l,
    email: l?.email ?? null,
    letzterSync: l?.letzterSync?.toISOString() ?? null,
    letzterFehler: l?.letzterFehler ?? null,
    anzahl: l?.anzahl ?? 0
  };
}

// ── Routen ──────────────────────────────────────────────────────────────────

const TerminSchema = z.object({
  art: z.enum(ARTEN).default("SONSTIGES"),
  titel: z.string().trim().min(1).max(200),
  ganztaegig: z.boolean().default(false),
  datum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bisDatum: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  uhrzeit: z.string().regex(/^\d{2}:\d{2}$/).nullish(),
  bisUhrzeit: z.string().regex(/^\d{2}:\d{2}$/).nullish(),
  ort: z.string().trim().max(300).nullish(),
  notiz: z.string().trim().max(4000).nullish(),
  propertyId: z.string().nullish()
});

/** Berlin-Ortszeit -> UTC-Date (beruecksichtigt Sommer-/Winterzeit). */
function ausBerlin(datum: string, uhrzeit: string) {
  const naiv = new Date(`${datum}T${uhrzeit}:00Z`);
  const b = berlin(naiv);
  const alsUtc = new Date(`${b.datum}T${b.uhrzeit}:00Z`);
  return new Date(naiv.getTime() - (alsUtc.getTime() - naiv.getTime()));
}

async function terminDaten(userId: string, d: z.infer<typeof TerminSchema>) {
  if (d.propertyId) {
    const p = await prisma.property.findFirst({ where: { id: d.propertyId, ownerId: userId }, select: { id: true } });
    if (!p) throw new Error("Objekt nicht gefunden");
  }
  let beginn: Date, ende: Date | null;
  if (d.ganztaegig) {
    beginn = new Date(`${d.datum}T11:00:00Z`);
    const bis = d.bisDatum && d.bisDatum > d.datum ? d.bisDatum : null;
    ende = bis ? new Date(`${bis}T11:00:00Z`) : null;
  } else {
    const von = d.uhrzeit ?? "09:00";
    beginn = ausBerlin(d.datum, von);
    const bisZeit = d.bisUhrzeit ?? null;
    ende = bisZeit ? ausBerlin(d.bisDatum ?? d.datum, bisZeit) : new Date(beginn.getTime() + 3600_000);
    if (ende <= beginn) ende = new Date(beginn.getTime() + 3600_000);
  }
  return {
    art: d.art, titel: d.titel, ganztaegig: d.ganztaegig, beginn, ende,
    ort: d.ort || null, notiz: d.notiz || null, propertyId: d.propertyId || null
  };
}

function fehler(res: Response, e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  console.error("[kalender]", msg);
  return res.status(500).json({ error: msg });
}

export function registerKalender(app: Express): void {
  app.get("/kalender", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.userId!;
      const [eintraege, google] = await Promise.all([eintraegeFuer(userId), googleStatus(userId)]);
      // Beim Oeffnen nachziehen, wenn der letzte Abgleich > 5 Min. her ist
      if (google.verbunden && (!google.letzterSync || Date.now() - Date.parse(google.letzterSync) > 5 * 60_000)) {
        syncAnstossen(userId);
      }
      return res.json({ eintraege, google });
    } catch (e) { return fehler(res, e); }
  });

  app.get("/kalender/objekte", requireAuth, async (req: Request, res: Response) => {
    try {
      const objekte = await prisma.property.findMany({
        where: { ownerId: req.userId!, status: { not: "REJECTED" } },
        select: { id: true, title: true, location: true },
        orderBy: { updatedAt: "desc" },
        take: 200
      });
      return res.json({ objekte });
    } catch (e) { return fehler(res, e); }
  });

  app.post("/kalender/termine", requireAuth, async (req: Request, res: Response) => {
    const p = TerminSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Ungültige Eingabe", details: p.error.issues });
    try {
      const t = await prisma.kalenderTermin.create({ data: { userId: req.userId!, ...(await terminDaten(req.userId!, p.data)) } });
      syncAnstossen(req.userId!);
      return res.status(201).json({ id: t.id });
    } catch (e) { return fehler(res, e); }
  });

  app.patch("/kalender/termine/:id", requireAuth, async (req: Request, res: Response) => {
    const p = TerminSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Ungültige Eingabe", details: p.error.issues });
    try {
      const id = String(req.params.id);
      const alt = await prisma.kalenderTermin.findFirst({ where: { id, userId: req.userId! } });
      if (!alt) return res.status(404).json({ error: "Termin nicht gefunden" });
      await prisma.kalenderTermin.update({ where: { id }, data: await terminDaten(req.userId!, p.data) });
      syncAnstossen(req.userId!);
      return res.json({ ok: true });
    } catch (e) { return fehler(res, e); }
  });

  app.delete("/kalender/termine/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const r = await prisma.kalenderTermin.deleteMany({ where: { id: String(req.params.id), userId: req.userId! } });
      if (!r.count) return res.status(404).json({ error: "Termin nicht gefunden" });
      syncAnstossen(req.userId!);
      return res.json({ ok: true });
    } catch (e) { return fehler(res, e); }
  });

  // ── Google ──
  app.get("/kalender/google/start", requireAuth, async (req: Request, res: Response) => {
    if (!googleEingerichtet()) return res.status(503).json({ error: "Google-Kalender ist auf dem Server noch nicht eingerichtet" });
    const q = new URLSearchParams({
      client_id: clientId(),
      redirect_uri: redirectUri(),
      response_type: "code",
      scope: SCOPE,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state: stateErzeugen(req.userId!)
    });
    return res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${q}` });
  });

  // Oeffentlich: Google leitet den Browser hierher zurueck
  app.get("/kalender/google/callback", async (req: Request, res: Response) => {
    const ziel = (s: string) => res.redirect(`${frontend()}/kalender?google=${s}`);
    try {
      if (req.query.error) return ziel("abgebrochen");
      const userId = statePruefen(String(req.query.state ?? ""));
      const code = String(req.query.code ?? "");
      if (!userId || !code) return ziel("fehler");
      const r = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code, client_id: clientId(), client_secret: clientSecret(),
          redirect_uri: redirectUri(), grant_type: "authorization_code"
        })
      });
      const j = (await r.json().catch(() => ({}))) as { refresh_token?: string; access_token?: string; expires_in?: number; id_token?: string; scope?: string };
      if (!r.ok || !j.access_token) return ziel("fehler");
      if (!(j.scope ?? "").includes("calendar.app.created")) return ziel("rechte");
      let email: string | null = null;
      try { email = (JSON.parse(Buffer.from((j.id_token ?? "").split(".")[1] ?? "", "base64url").toString("utf8")) as { email?: string }).email ?? null; }
      catch { /* ohne E-Mail weiter */ }
      const alt = await prisma.googleKalender.findUnique({ where: { userId } });
      const refresh = j.refresh_token ? verschluesseln(j.refresh_token) : alt?.refreshToken;
      if (!refresh) return ziel("fehler");
      const gleichesKonto = alt && alt.email && email && alt.email === email;
      await prisma.googleKalender.upsert({
        where: { userId },
        create: { userId, email, refreshToken: refresh },
        update: { email, refreshToken: refresh, letzterFehler: null, ...(gleichesKonto ? {} : { kalenderId: null }) }
      });
      zugriff.set(userId, { token: j.access_token, bis: Date.now() + (j.expires_in ?? 3600) * 1000 });
      await syncNutzer(userId);
      return ziel("verbunden");
    } catch (e) {
      console.error("[kalender] Callback:", e instanceof Error ? e.message : e);
      return ziel("fehler");
    }
  });

  app.post("/kalender/google/sync", requireAuth, async (req: Request, res: Response) => {
    try {
      await syncNutzer(req.userId!);
      return res.json({ google: await googleStatus(req.userId!) });
    } catch (e) { return fehler(res, e); }
  });

  app.delete("/kalender/google", requireAuth, async (req: Request, res: Response) => {
    try {
      const l = await prisma.googleKalender.findUnique({ where: { userId: req.userId! } });
      if (l) {
        try {
          await fetch("https://oauth2.googleapis.com/revoke", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ token: entschluesseln(l.refreshToken) })
          });
        } catch { /* Widerruf ist best effort */ }
        await prisma.googleKalender.delete({ where: { userId: req.userId! } });
        zugriff.delete(req.userId!);
      }
      return res.json({ google: await googleStatus(req.userId!) });
    } catch (e) { return fehler(res, e); }
  });
}
