import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Öffentliche Routes — alles andere ist geschützt
const isPublicRoute = createRouteMatcher([
  "/",
  "/mieten(.*)", // Phase L10 — Mieter-Landing-Page
  "/verkaufen(.*)", // Phase L11 — KI-Verkaufsberater
  "/offmarket-fuer-eigentuemer(.*)", // Phase F — Offmarket-Akquise-Landing (eBay-Verkaeufer-Gespraeche)
  "/zugang(.*)", // Phase M2 — Token-Freigabe-Page fuer Kaufinteressenten (kein Account noetig)
  "/investor-paket(.*)", // Investor-Paket (19.12.2026) - Ziel des QR-Codes im Eidos-Brief
  "/brief", // Seite hinter dem QR-Code des Briefs an Immobilienkaeufer (29.12.2026); /brief/weiter braucht die Anmeldung
  "/werkzeug/(.*)", // Rückweg der Gratis-Rechner (29.12.2026), prüft die Anmeldung selbst
  "/impressum",
  "/datenschutz",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/bookmarklet(.*)" // damit das Bookmarklet die Anleitungs-Seite ohne Login lesen kann; receive-Endpoint hat eigene Auth-Logik
]);

/**
 * Aufteilung wie bei Nous, Domos und Eidos: www = Website (Ordner marketing/), app. = diese App.
 * Solange www noch auf dieses Projekt zeigt, laufen die bisherigen Landingpages hier weiter.
 */
const WEBSITE = "https://www.infinityoikos.com";
const isWebsiteRoute = createRouteMatcher(["/mieten(.*)", "/verkaufen(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (req.headers.get("host")?.startsWith("app.") && isWebsiteRoute(req)) {
    return NextResponse.redirect(`${WEBSITE}${req.nextUrl.pathname}${req.nextUrl.search}`);
  }
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|.*\\..*).*)",
    "/(api|trpc)(.*)"
  ]
};
