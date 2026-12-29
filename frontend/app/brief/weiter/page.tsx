import { redirect } from "next/navigation";
import { z } from "zod";
import { apiPost } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/** Nach der Registrierung ueber den Brief: Konto dem Brief zuordnen, dann in den Versteigerungskatalog. */
export default async function BriefWeiterPage({ searchParams }: { searchParams?: { t?: string } }) {
  const t = searchParams?.t ?? "";
  if (/^[A-Za-z0-9_-]{8,64}$/.test(t)) {
    await apiPost("/me/brief", { t }, z.object({ ok: z.boolean() })).catch((e) => console.error("[brief/weiter]", e));
  }
  redirect("/auctions");
}
