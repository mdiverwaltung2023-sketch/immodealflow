"use client";

import { useState } from "react";
import { useApiFetch } from "@/lib/client-fetch";

/** Startet den Stripe-Checkout fuer das Investor-Paket (nur angemeldet). */
export function PaketStart({ label, t }: { label: string; t?: string }) {
  const apiFetch = useApiFetch();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setErr(null);
    try {
      const res = await apiFetch("/me/paket/checkout", { method: "POST", body: JSON.stringify(t ? { t } : {}) });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || `Start fehlgeschlagen (${res.status})`);
      window.location.href = data.url;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fehler");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? "Weiterleitung zur Zahlung…" : label}
      </button>
      {err ? <div className="text-sm text-rose-600">{err}</div> : null}
    </div>
  );
}

/** Stripe-Kundenportal: Zahlungsart aendern oder kuendigen. */
export function PaketVerwalten() {
  const apiFetch = useApiFetch();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setErr(null);
    try {
      const res = await apiFetch("/me/billing/portal", { method: "POST", body: "{}" });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || `Fehler (${res.status})`);
      window.location.href = data.url;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Fehler");
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col">
      <button type="button" onClick={open} disabled={busy} className="text-xs font-semibold text-indigo-700 underline disabled:opacity-50">
        {busy ? "Öffne…" : "Abo verwalten oder kündigen"}
      </button>
      {err ? <span className="text-xs text-rose-600">{err}</span> : null}
    </span>
  );
}
