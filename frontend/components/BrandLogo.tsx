/**
 * Oikos-Marke: monochromes Emblem plus Wortmarke in Manrope (Design Rahki, Dezember 2026).
 * tone="light" auf dunklem Grund.
 */
export function BrandLogo({ tone = "dark", size = 28, className = "" }: { tone?: "dark" | "light"; size?: number; className?: string }) {
  return (
    <span role="img" aria-label="Infinity Oikos" className={`inline-flex items-center gap-2.5 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={tone === "dark" ? "/brand/emblem.png" : "/brand/emblem-white.png"}
        alt=""
        width={size}
        height={size}
        className="shrink-0 select-none"
        style={{ width: size, height: "auto" }}
        draggable={false}
      />
      <span
        aria-hidden
        className={`flex flex-col font-bold uppercase leading-[1.02] tracking-[0.16em] ${tone === "dark" ? "text-ink" : "text-white"}`}
        style={{ fontSize: Math.round(size * 0.465) }}
      >
        <span>Infinity</span>
        <span className="font-medium">Oikos</span>
      </span>
    </span>
  );
}
