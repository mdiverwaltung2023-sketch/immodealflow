"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { company } from "@/content/site";

/** Kontakt layout: 44px controls, 15px text, smooth border transition on hover/focus. */
const fieldCls = "field h-11 text-[0.9375rem] transition-[border-color,box-shadow] duration-200 ease-premium";

const topics = [
  { value: "allgemein", label: "Allgemeine Anfrage" },
  { value: "investor", label: "Investor Club" },
  { value: "verkaufen", label: "Verkaufen / Makler-Vermittlung" },
  { value: "vermieten", label: "Vermieten / Inserate" },
  { value: "mieten", label: "Wohnungssuche" },
  { value: "presse", label: "Presse & Kooperationen" },
];

/** Kontaktformular: Direktversand über /api/kontakt, sonst Mailprogramm des Besuchers. */
export function ContactForm() {
  const params = useSearchParams();
  const initialTopic = topics.some((t) => t.value === params.get("anliegen")) ? params.get("anliegen")! : "allgemein";
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "mail" | "error">("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).trim()]));
    const errs: Record<string, string> = {};
    if (!data.name) errs.name = "Bitte geben Sie Ihren Namen an.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email ?? "")) errs.email = "Bitte geben Sie eine gültige E-Mail-Adresse an.";
    if ((data.message ?? "").length < 10) errs.message = "Bitte schreiben Sie uns ein paar Worte mehr.";
    if (!data.privacy) errs.privacy = "Bitte bestätigen Sie den Hinweis zum Datenschutz.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`c-${Object.keys(errs)[0]}`)?.focus();
      return;
    }

    const topic = topics.find((t) => t.value === data.topic)?.label ?? "Anfrage";
    setStatus("sending");
    try {
      const res = await fetch("/api/kontakt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, topicLabel: topic }),
      });
      if (res.ok) return setStatus("sent");
      // 503: Direktversand nicht eingerichtet → Mailprogramm. Alles andere ist ein echter Fehler.
      if (res.status !== 503) return setStatus("error");
    } catch {
      return setStatus("error");
    }
    const body = `${data.message}\n\n—\n${data.name}\n${data.email}${data.phone ? `\n${data.phone}` : ""}`;
    window.location.href = `mailto:${company.emailContact}?subject=${encodeURIComponent(`${topic} – ${data.name}`)}&body=${encodeURIComponent(body)}`;
    setStatus("mail");
  }

  const err = (k: string) =>
    errors[k] ? <p id={`c-${k}-err`} className="mt-1.5 text-[0.8125rem] text-[#b0183a]">{errors[k]}</p> : null;
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `c-${k}-err` : undefined });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
      {/* Honeypot gegen Bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] size-px" />
      <div>
        <label htmlFor="c-name" className="field-label mb-1.5 text-[0.8125rem]">Name *</label>
        <input id="c-name" name="name" autoComplete="name" className={fieldCls} {...aria("name")} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="c-email" className="field-label mb-1.5 text-[0.8125rem]">E-Mail *</label>
        <input id="c-email" name="email" type="email" autoComplete="email" className={fieldCls} {...aria("email")} />
        {err("email")}
      </div>
      <div>
        <label htmlFor="c-phone" className="field-label mb-1.5 text-[0.8125rem]">Telefon (optional)</label>
        <input id="c-phone" name="phone" type="tel" autoComplete="tel" className={fieldCls} />
      </div>
      <div>
        <label htmlFor="c-topic" className="field-label mb-1.5 text-[0.8125rem]">Anliegen</label>
        <select id="c-topic" name="topic" className={fieldCls} defaultValue={initialTopic}>
          {topics.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-message" className="field-label mb-1.5 text-[0.8125rem]">Nachricht *</label>
        <textarea id="c-message" name="message" rows={3} className="field min-h-[6.25rem] text-[0.9375rem] transition-[border-color,box-shadow] duration-200 ease-premium" {...aria("message")} />
        {err("message")}
      </div>
      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-3 text-[0.875rem] text-ink-soft">
          <input id="c-privacy" type="checkbox" name="privacy" className="mt-0.5 size-4 shrink-0 accent-ink" {...aria("privacy")} />
          <span>
            Ich bin einverstanden, dass meine Angaben zur Bearbeitung meiner Anfrage verwendet werden. Details in der{" "}
            <a href="/datenschutz" className="text-ink underline underline-offset-2">Datenschutzerklärung</a>. *
          </span>
        </label>
        {err("privacy")}
      </div>
      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.8125rem] text-ink-soft">* Pflichtfelder</p>
        <Button type="submit" arrow disabled={status === "sending"}>
          {status === "sending" ? "Wird gesendet …" : "Nachricht senden"}
        </Button>
      </div>
      <div aria-live="polite" className="sm:col-span-2">
        {status === "sent" && <p className="border-t border-line pt-5 font-medium">Vielen Dank — Ihre Nachricht ist bei uns eingegangen.</p>}
        {status === "mail" && (
          <p className="border-t border-line pt-5 text-ink-soft">
            Ihr E-Mail-Programm wurde mit Ihrer Nachricht geöffnet. Falls nicht, schreiben Sie uns direkt an{" "}
            <a className="text-ink underline underline-offset-2" href={`mailto:${company.emailContact}`}>{company.emailContact}</a>.
          </p>
        )}
        {status === "error" && (
          <p className="border-t border-line pt-5 text-[#b0183a]">
            Das hat leider nicht geklappt. Bitte schreiben Sie uns an {company.emailContact}.
          </p>
        )}
      </div>
    </form>
  );
}
