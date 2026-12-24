import Image from "next/image";
import Link from "next/link";
import { LogoShine } from "./LogoShine";

/**
 * Infinity Oikos logo: official emblem (terracotta on light, white on dark) + wordmark set in Manrope.
 */
export function Logo({
  tone = "dark",
  className = "",
  shine = false,
}: {
  tone?: "dark" | "light";
  className?: string;
  /** Header only: diagonal silver shine overlay (components/layout/LogoShine). Off everywhere else. */
  shine?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Infinity Oikos – zur Startseite"
      className={`inline-flex items-center gap-2.5 ${shine ? "relative " : ""}${className}`}
    >
      <Image
        src={tone === "dark" ? "/brand/emblem.png" : "/brand/emblem-white.png"}
        alt=""
        width={40}
        height={41}
        className="size-9 lg:size-10"
        priority
      />
      <span
        className={`flex flex-col text-[0.875rem] font-bold lg:text-[0.9375rem] uppercase leading-[1.02] tracking-[0.16em] ${
          tone === "dark" ? "text-ink" : "text-paper"
        }`}
      >
        <span>Infinity</span>
        <span className="font-medium">Oikos</span>
      </span>
      {shine && <LogoShine />}
    </Link>
  );
}
