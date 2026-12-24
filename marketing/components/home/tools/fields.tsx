"use client";

/**
 * Reusable form primitives for the Werkzeuge tools. They use the existing
 * `.field` / `.field-label` styles from app/globals.css — no new design tokens.
 */
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export const errorTextCls = "text-[0.8125rem] text-[#a1260d]"; // same error colour as the existing forms

type Common = {
  id: string;
  name: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
};

function describedBy(id: string, error?: string, hint?: string) {
  return [error ? `${id}-err` : "", hint && !error ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
}

function Messages({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) return <p id={`${id}-err`} className={`mt-1.5 ${errorTextCls}`}>{error}</p>;
  if (hint) return <p id={`${id}-hint`} className="mt-1.5 text-[0.8125rem] text-ink-soft">{hint}</p>;
  return null;
}

export function TextField({
  id, name, label, error, hint, className = "",
  type = "text", inputMode, placeholder, autoComplete,
}: Common & {
  type?: "text" | "number";
  inputMode?: "text" | "numeric" | "decimal";
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        inputMode={inputMode}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
      />
      <Messages id={id} error={error} hint={hint} />
    </div>
  );
}

export function SelectField({
  id, name, label, error, hint, className = "", options, defaultValue,
}: Common & { options: readonly { value: string; label: string }[]; defaultValue?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      <select
        id={id}
        name={name}
        className="field"
        defaultValue={defaultValue ?? options[0]?.value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <Messages id={id} error={error} hint={hint} />
    </div>
  );
}

export function CheckboxGroup({
  legend, items, className = "",
}: { legend: string; items: { name: string; label: string }[]; className?: string }) {
  return (
    <fieldset className={className}>
      <legend className="field-label">{legend}</legend>
      <div className="flex h-12 flex-wrap items-center gap-x-5 gap-y-2">
        {items.map((o) => (
          <label key={o.name} className="flex cursor-pointer items-center gap-2 text-[0.875rem]">
            <input type="checkbox" name={o.name} className="size-4 accent-ink" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Primary submit with built-in loading state (spinner, aria-busy, disabled). */
export function SubmitButton({
  loading, children, loadingLabel, className = "",
}: { loading: boolean; children: ReactNode; loadingLabel: string; className?: string }) {
  return (
    <Button type="submit" className={className} disabled={loading} aria-busy={loading || undefined} arrow={!loading}>
      {loading ? (
        <span className="inline-flex items-center gap-2.5">
          <span aria-hidden className="size-3.5 rounded-full border-[1.5px] border-current border-r-transparent motion-safe:animate-spin" />
          {loadingLabel}
        </span>
      ) : (
        children
      )}
    </Button>
  );
}

/** Keeps the submit button level with inputs that have a label above them. */
export function LabelSpacer() {
  return <span aria-hidden className="field-label invisible hidden md:block">&nbsp;</span>;
}

/** Moves focus to the first invalid field after a failed validation. */
export function focusFirstError(prefix: string, errors: Record<string, string | undefined>) {
  const first = Object.keys(errors).find((k) => errors[k]);
  if (first) document.getElementById(`${prefix}-${first}`)?.focus();
}
