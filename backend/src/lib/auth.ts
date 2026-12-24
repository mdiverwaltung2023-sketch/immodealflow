import { createClerkClient, verifyToken } from "@clerk/backend";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "./prisma.js";

declare global {
  namespace Express {
    interface Request {
      // Unsere DB-User-ID (cuid). Verfügbar nach requireAuth.
      userId?: string;
      // Die Clerk-User-ID. Verfügbar nach requireAuth.
      clerkUserId?: string;
    }
  }
}

const clerk = (() => {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key) {
    // Soft-fail: nur Warning, damit der Health-Check nicht stirbt, falls
    // die Variable beim Boot noch nicht da ist. Die Middleware wirft dann.
    console.warn("CLERK_SECRET_KEY fehlt — Authentifizierung wird nicht funktionieren");
    return null;
  }
  return createClerkClient({ secretKey: key });
})();

/**
 * Beim Wechsel der Clerk-Umgebung bekommt jeder Nutzer eine neue Clerk-ID. Das alte
 * Oikos-Konto wird genau dann uebernommen, wenn
 *  - die Haupt-E-Mail des neuen Logins bei Clerk BESTAETIGT ist,
 *  - es in der Datenbank genau EIN Konto mit dieser E-Mail gibt und
 *  - dessen alte Clerk-ID in der aktuellen Umgebung nicht mehr existiert (404).
 * In allen anderen Faellen: null, dann entsteht wie bisher ein neues Konto.
 */
async function umgezogenesKonto(clerkUser: {
  id: string;
  primaryEmailAddressId: string | null;
  emailAddresses: { id: string; emailAddress: string; verification: { status: string } | null }[];
}) {
  if (!clerk) return null;
  const haupt = clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId);
  if (!haupt || haupt.verification?.status !== "verified") return null;
  const treffer = await prisma.user.findMany({
    where: { email: { equals: haupt.emailAddress, mode: "insensitive" } },
    select: { id: true, clerkId: true },
    take: 2
  });
  if (treffer.length !== 1) {
    if (treffer.length > 1) console.warn("Clerk-Umzug: mehrere Oikos-Konten mit derselben E-Mail, keine automatische Verknuepfung");
    return null;
  }
  if (treffer[0].clerkId === clerkUser.id) return treffer[0]; // parallele Anfrage war schneller
  try {
    await clerk.users.getUser(treffer[0].clerkId);
    return null; // altes Login gibt es noch: kein Umzugsfall
  } catch (e) {
    if ((e as { status?: number })?.status === 404) return treffer[0];
    throw e;
  }
}

/**
 * Express-Middleware. Verifiziert das Bearer-Token im Authorization-Header,
 * legt den User in unserer DB an (Just-in-Time-Provisioning) wenn nötig
 * und hängt `req.userId` + `req.clerkUserId` an das Request-Objekt.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: "Backend ist nicht konfiguriert (CLERK_SECRET_KEY fehlt)" });
  }
  if (!clerk) {
    return res.status(500).json({ error: "Clerk-Client nicht initialisiert" });
  }

  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const token = auth.slice(7).trim();

  let clerkUserId: string;
  try {
    const payload = await verifyToken(token, { secretKey });
    if (!payload.sub) throw new Error("token without sub");
    clerkUserId = payload.sub;
  } catch (e) {
    return res.status(401).json({
      error: "Invalid token",
      details: e instanceof Error ? e.message : String(e)
    });
  }

  // Just-in-Time-Provisioning: Existiert der User bereits in unserer DB?
  let user = await prisma.user.findUnique({ where: { clerkId: clerkUserId } });
  if (!user) {
    try {
      const clerkUser = await clerk.users.getUser(clerkUserId);
      const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
      const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || null;
      // Umzug auf die Clerk-Produktionsumgebung: neue Clerk-ID, gleiches Oikos-Konto.
      const bestehend = await umgezogenesKonto(clerkUser);
      if (bestehend) {
        user = await prisma.user.update({ where: { id: bestehend.id }, data: { clerkId: clerkUserId } });
        console.log(`Clerk-Umzug: Oikos-Konto ${user.id} mit neuer Clerk-ID verknuepft`);
        req.userId = user.id;
        req.clerkUserId = clerkUserId;
        return next();
      }
      // Oikos Investor Club: im Gruendungsfenster wird jeder neue User automatisch
      // Gruendungsmitglied (fortlaufende Nummer). Abschaltbar via FOUNDING_MEMBER_OPEN=false.
      const foundingOpen = (process.env.FOUNDING_MEMBER_OPEN ?? "true") !== "false";
      const createData: any = { clerkId: clerkUserId, email, name };
      if (foundingOpen) {
        const foundingCount = await prisma.user.count({ where: { isFoundingMember: true } });
        createData.isFoundingMember = true;
        createData.foundingMemberAt = new Date();
        createData.foundingMemberNo = foundingCount + 1;
      }
      user = await prisma.user.create({ data: createData });
    } catch (e) {
      return res.status(500).json({
        error: "User-Provisioning fehlgeschlagen",
        details: e instanceof Error ? e.message : String(e)
      });
    }
  }

  req.userId = user.id;
  req.clerkUserId = clerkUserId;
  next();
}
