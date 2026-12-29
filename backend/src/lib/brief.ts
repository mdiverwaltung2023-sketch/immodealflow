// Seite hinter dem QR-Code des Eidos-Briefs an Immobilienkaeufer (Marco 29.12.2026): /brief?t=<Brief-Token>
//   1. Versteigerungen in der Naehe, ohne Anmeldung   2. kostenloses Konto mit ganzem Katalog   3. Gesuch, das Makler sehen duerfen
// Wem der Brief gehoert, weiss nur Eidos. Darum prueft Eidos jedes Token und jede Eingabe; hier liegt das
// bestaetigte Gesuch. Beide Seiten teilen das Geheimnis EIDOS_API_SECRET (in Eidos: OIKOS_API_SECRET).
import type { Express, Request } from "express";
import { prisma } from "./prisma.js";
import { katalogEintraege } from "./zvg.js";
import { zvgZumBrief } from "./zvgNah.js";

const TOKEN = /^[A-Za-z0-9_-]{8,64}$/;
const basis = () =>
  (process.env.EIDOS_API_URL || "https://automatic-leadsystem-production.up.railway.app").replace(/\/+$/, "");

type Felder = {
  ort: string; we_von: number | null; we_bis: number | null; preis: string; finanzierung: string; name: string; email: string;
};
type Brief = {
  firma: string; plz: string; name: string; bekannt: boolean; abgemeldet: boolean;
  ort: string; einwilligung: string; gesuch: Felder | null;
};

async function eidos<T>(pfad: string, init?: RequestInit): Promise<{ status: number; daten: T | null }> {
  const r = await fetch(`${basis()}/api/v1/briefe/oikos/${pfad}`, {
    ...init,
    headers: { "x-eidos-secret": process.env.EIDOS_API_SECRET ?? "", "Content-Type": "application/json" },
    signal: AbortSignal.timeout(12_000)
  });
  return { status: r.status, daten: (await r.json().catch(() => null)) as T | null };
}

const ipVon = (req: Request) => String(req.headers["x-brief-ip"] ?? req.headers["x-forwarded-for"] ?? req.ip ?? "").split(",")[0].trim().slice(0, 45);

export function briefRouten(app: Express) {
  app.get("/brief/:token", async (req, res) => {
    const token = req.params.token;
    let brief: Brief | null = null;
    if (TOKEN.test(token)) {
      try {
        brief = (await eidos<Brief>(token)).daten;
        if (!brief?.firma) brief = null;
      } catch (e) {
        console.warn("[brief] Eidos nicht erreichbar:", e instanceof Error ? e.message : e); // Termine zeigen wir trotzdem
      }
    }
    try {
      const v = await zvgZumBrief(brief ? token : null, brief?.plz ?? "");
      const katalog = (await katalogEintraege()).length; // bundesweit, so viel oeffnet die Registrierung
      return res.json({ brief, versteigerungen: { ...v, katalog, termine: v.termine.map(({ id: _id, zvgId: _z, ...t }) => t) } });
    } catch (e) {
      console.error("[brief]", e);
      return res.status(500).json({ error: "Die Termine lassen sich gerade nicht laden." });
    }
  });

  // aktion: "profil" (eintragen oder aendern) | "loeschen" | "stopp" (keine Post mehr, Gesuch weg)
  app.post("/brief/:token/gesuch", async (req, res) => {
    const token = req.params.token;
    if (!TOKEN.test(token)) return res.status(404).json({ error: "Diesen Link gibt es nicht." });
    const aktion = ["loeschen", "stopp"].includes(req.body?.aktion) ? (req.body.aktion as string) : "profil";
    try {
      const { status, daten } = await eidos<{ fehler?: string; firma?: string; einwilligung?: string; gesuch?: Felder | null }>(token, {
        method: "POST",
        body: JSON.stringify({ aktion, felder: req.body?.felder ?? {}, ip: ipVon(req) })
      });
      if (status === 422) return res.status(422).json({ error: daten?.fehler ?? "Bitte prüfen Sie Ihre Angaben." });
      if (status === 404) return res.status(404).json({ error: "Diesen Link gibt es nicht." });
      if (status !== 200 || !daten) throw new Error(`Eidos antwortet mit ${status}`);
      const g = daten.gesuch;
      if (aktion !== "profil" || !g) {
        await prisma.kaufgesuch.deleteMany({ where: { token } });
        return res.json({ gesuch: null });
      }
      const werte = {
        firma: daten.firma ?? "", name: g.name || null, email: g.email, ort: g.ort, weVon: g.we_von, weBis: g.we_bis,
        maxPreis: Number(g.preis) > 0 ? Number(g.preis) * 1000 : null, finanzierung: g.finanzierung,
        einwilligung: daten.einwilligung ?? "", einwilligtAm: new Date()
      };
      await prisma.kaufgesuch.upsert({ where: { token }, create: { token, ...werte }, update: werte });
      return res.json({ gesuch: g });
    } catch (e) {
      console.error("[brief/gesuch]", e);
      return res.status(502).json({ error: "Das hat gerade nicht geklappt. Bitte versuchen Sie es in ein paar Minuten noch einmal." });
    }
  });
}

/** Nach der Registrierung ueber den Brief: Konto dem Brief zuordnen, Gesuch ins (noch leere) Investorenprofil uebernehmen. */
export function briefMeRouten(app: Express) {
  app.post("/me/brief", async (req, res) => {
    const token = typeof req.body?.t === "string" ? req.body.t : "";
    if (!TOKEN.test(token)) return res.json({ ok: false });
    const userId = req.userId!;
    await prisma.user.updateMany({ where: { id: userId, paketRef: null }, data: { paketRef: token } });
    const g = await prisma.kaufgesuch.findUnique({ where: { token } });
    if (g && (!g.userId || g.userId === userId)) {
      await prisma.kaufgesuch.update({ where: { token }, data: { userId } });
      const da = await prisma.investorProfile.findUnique({ where: { userId } });
      if (!da || (da.preferredRegions.length === 0 && da.maxTicketSize == null)) {
        const daten = {
          preferredAssetTypes: ["MFH" as const],
          preferredRegions: g.ort.split(/[,;]/).map((x) => x.trim()).filter(Boolean).slice(0, 20),
          maxTicketSize: g.maxPreis,
          financingPreApproved: false // "mit der Bank besprochen" ist keine Zusage
        };
        await prisma.investorProfile.upsert({ where: { userId }, update: daten, create: { userId, ...daten } });
      }
    }
    return res.json({ ok: true });
  });
}
