/** German formatting helpers (450.000 € · 120 m² · 4,5 · TT.MM.JJJJ). */

export function formatNumberDE(value: number, decimals = 0): string {
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatEUR(value: number): string {
  return `${formatNumberDE(Math.round(value))} €`;
}

export function formatArea(value: number): string {
  return `${formatNumberDE(value)} m²`;
}

export function formatDateDE(date: Date): string {
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
