import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";

/**
 * Rückweg der Gratis-Rechner (29.12.2026): www.infinityoikos.com/werkzeuge/<slug> schickt Besucher hierher.
 * Ohne Konto geht es zur Registrierung, danach zurück zum Rechner mit freigeschalteter Auswertung.
 * Das Ziel ist fest auf die eigene Website gesetzt; "neu" zählt nur Konten der letzten 30 Minuten.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const { slug } = params;
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return NextResponse.redirect(new URL("/", req.url));
  const { userId } = await auth();
  if (!userId) return NextResponse.redirect(new URL(`/sign-up?redirect_url=${encodeURIComponent(`/werkzeug/${slug}`)}`, req.url));
  const user = await currentUser().catch(() => null);
  const neu = !!user && Date.now() - user.createdAt < 30 * 60_000;
  return NextResponse.redirect(`https://www.infinityoikos.com/werkzeuge/${slug}?frei=1${neu ? "&neu=1" : ""}`);
}
