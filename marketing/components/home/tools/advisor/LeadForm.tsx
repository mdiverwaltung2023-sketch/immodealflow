"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import type { AdvisorRequest, AdvisorResponse } from "@/lib/tools/advisor";
import { sendLead } from "@/lib/tools/advisorEngine";

const fields = [
  { name: "firstName", label: "Vorname", auto: "given-name", type: "text" },
  { name: "lastName", label: "Nachname", auto: "family-name", type: "text" },
  { name: "email", label: "E-Mail", auto: "email", type: "email" },
  { name: "phone", label: "Telefon", auto: "tel", type: "tel" },
  { name: "street", label: "Straße und Nr. der Immobilie", auto: "off", type: "text" },
  { name: "postalCode", label: "PLZ", auto: "off", type: "text" },
] as const;

/** Anfrage auf persönliche Begleitung, mit den Eckdaten aus dem Berater. */
export function LeadForm({ input, advice }: { input: AdvisorRequest; advice: AdvisorResponse }) {
  const uid = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    const leer = fields.find((f) => !v(f.name));
    if (leer) {
      setError(`Bitte ausfüllen: ${leer.label}.`);
      return document.getElementById(`${uid}-${leer.name}`)?.focus();
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) {
      setError("Bitte geben Sie eine gültige E-Mail-Adresse an.");
      return document.getElementById(`${uid}-email`)?.focus();
    }
    if (!fd.get("consent")) return setError("Bitte bestätigen Sie den Hinweis zum Datenschutz.");
    setError("");
    setState("sending");
    const res = await sendLead(input, advice, {
      firstName: v("firstName"),
      lastName: v("lastName"),
      email: v("email"),
      phone: v("phone"),
      street: v("street"),
      postalCode: v("postalCode"),
      city: input.stadt,
      ownerNote: v("note") || undefined,
    });
    if (res.ok) return setState("sent");
    setError(res.message);
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div role="status" className="border border-ink bg-paper p-6 md:p-8">
        <p className="text-h3 font-medium">Vielen Dank. Ihre Anfrage ist da.</p>
        <p className="mt-2 text-ink-soft">Wir melden uns bei Ihnen zu Ihrer Immobilie in {input.stadt}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="border border-line bg-stone p-6 md:p-8">
      <p className="text-h3 font-medium">Persönliche Begleitung anfragen.</p>
      <p className="mt-2 max-w-xl text-ink-soft">Ihre Eckdaten sind schon dabei. Wir brauchen nur noch, wen wir ansprechen und wo die Immobilie steht.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={`${uid}-${f.name}`} className="field-label">{f.label}</label>
            <input id={`${uid}-${f.name}`} name={f.name} type={f.type} autoComplete={f.auto} className="field" required />
          </div>
        ))}
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor={`${uid}-note`} className="field-label">Anmerkung (optional)</label>
          <textarea id={`${uid}-note`} name="note" rows={3} maxLength={2000} className="field min-h-[6rem]" />
        </div>
      </div>
      <label className="mt-5 flex cursor-pointer items-start gap-3 text-[0.875rem] text-ink-soft">
        <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-ink" />
        <span>
          Ich bin einverstanden, dass meine Angaben zur Bearbeitung meiner Anfrage verwendet werden. Details in der{" "}
          <a href="/datenschutz" className="text-ink underline underline-offset-2">Datenschutzerklärung</a>.
        </span>
      </label>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Button type="submit" arrow disabled={state === "sending"}>{state === "sending" ? "Wird gesendet …" : "Anfrage senden"}</Button>
        <p role="alert" className="text-[0.875rem] text-[#a1260d]">{error}</p>
      </div>
    </form>
  );
}
