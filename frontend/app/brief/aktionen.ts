"use server";

import { headers } from "next/headers";
import type { Felder } from "./typen";

const API = (process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.infinityoikos.com").replace(/\/+$/, "");

export async function sendeBrief(t: string, aktion: "profil" | "loeschen" | "stopp", felder?: Record<string, string>):
  Promise<{ fehler?: string; gesuch?: Felder | null }> {
  try {
    const res = await fetch(`${API}/brief/${encodeURIComponent(t)}/gesuch`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", "x-brief-ip": headers().get("x-forwarded-for")?.split(",")[0].trim() ?? "" },
      body: JSON.stringify({ aktion, felder: felder ?? {} })
    });
    const j = (await res.json().catch(() => ({}))) as { error?: string; gesuch?: Felder | null };
    if (!res.ok) return { fehler: j.error ?? "Das hat gerade nicht geklappt. Bitte versuchen Sie es noch einmal." };
    return { gesuch: j.gesuch ?? null };
  } catch {
    return { fehler: "Das hat gerade nicht geklappt. Bitte versuchen Sie es noch einmal." };
  }
}
