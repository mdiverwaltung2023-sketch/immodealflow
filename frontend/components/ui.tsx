"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";
import type { DealStatus } from "@/lib/api";
import { STATUS_LABELS } from "@/lib/api";

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="border border-line bg-white p-5 sm:p-6">
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? <div className="text-lg font-medium text-ink">{title}</div> : <span />}
          {action ? <div>{action}</div> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const base =
    "inline-flex items-center justify-center rounded-sm px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ease-premium disabled:opacity-50 disabled:cursor-not-allowed";
  const styles =
    variant === "primary"
      ? "bg-brand text-white hover:bg-brand-dark"
      : variant === "danger"
        ? "border border-rose-300 bg-transparent text-rose-600 hover:border-rose-600 hover:bg-rose-600 hover:text-white"
        : variant === "ghost"
          ? "bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          : "border border-line-strong bg-transparent text-ink hover:border-ink";
  return <button {...props} className={`${base} ${styles} ${props.className ?? ""}`} />;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-11 w-full rounded-sm border border-line bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors hover:border-line-strong focus:outline-none focus:ring-1 focus:ring-ink focus:border-ink ${props.className ?? ""}`}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-[80px] w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors hover:border-line-strong focus:outline-none focus:ring-1 focus:ring-ink focus:border-ink ${props.className ?? ""}`}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`h-11 w-full rounded-sm border border-line bg-white px-3 text-sm text-zinc-900 transition-colors hover:border-line-strong focus:outline-none focus:ring-1 focus:ring-ink focus:border-ink ${props.className ?? ""}`}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1 text-xs font-medium text-zinc-600">{children}</div>;
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="border border-line bg-white p-4">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="mt-1 text-[0.9375rem] font-semibold tabular-nums text-ink">{value}</div>
    </div>
  );
}

const STATUS_BADGE_STYLES: Record<DealStatus, string> = {
  WATCHING: "bg-zinc-100 text-zinc-700 border-zinc-200",
  INQUIRED: "bg-white text-ink border-line-strong",
  NEGOTIATING: "bg-amber-50 text-amber-800 border-amber-200",
  LOI: "bg-stone text-ink border-line-strong",
  NOTAR: "bg-ink text-white border-ink",
  CLOSED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200"
};

export function StatusBadge({ status, size = "md" }: { status: DealStatus; size?: "sm" | "md" }) {
  const sizeCls = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span className={`inline-flex items-center rounded-full border font-medium ${sizeCls} ${STATUS_BADGE_STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
