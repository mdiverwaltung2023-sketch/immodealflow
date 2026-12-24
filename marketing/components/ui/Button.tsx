import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "light";

const baseTransition = "transition-[background-color,color,border-color] duration-(--duration-micro) ease-premium";
const base =
  "group inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xs text-[0.875rem] font-semibold tracking-[-0.005em] " +
  `h-12 px-5 ${baseTransition} disabled:opacity-50 disabled:pointer-events-none`;

const variants: Record<Variant, string> = {
  primary: "bg-brand text-paper hover:bg-brand-dark",
  secondary: "border border-line-strong bg-transparent text-ink hover:border-ink",
  ghost: "px-0 h-auto text-ink",
  light: "bg-paper text-ink hover:bg-stone",
};

/** Hero micro-interaction: the arrow lifts diagonally (≈3.5px) instead of swapping. */
function LiftArrow() {
  return (
    <ArrowUpRight
      aria-hidden
      strokeWidth={1.6}
      className="size-4 transition-transform duration-[250ms] ease-premium group-hover:translate-x-[3.5px] group-hover:-translate-y-[3.5px]"
    />
  );
}

function Arrow() {
  return (
    <span aria-hidden className="relative inline-flex size-4 overflow-hidden">
      <ArrowUpRight
        strokeWidth={1.6}
        className="size-4 transition-transform duration-(--duration-base) ease-premium group-hover:translate-x-4 group-hover:-translate-y-4"
      />
      <ArrowUpRight
        strokeWidth={1.6}
        className="absolute inset-0 size-4 -translate-x-4 translate-y-4 transition-transform duration-(--duration-base) ease-premium group-hover:translate-x-0 group-hover:translate-y-0"
      />
    </span>
  );
}

type CommonProps = {
  variant?: Variant;
  arrow?: boolean;
  children: ReactNode;
  className?: string;
  /** Opt-in premium hover (scale 1.015 + lifting arrow). Appearance at rest is unchanged. */
  hoverLift?: boolean;
};

const lift =
  "transition-[background-color,color,border-color,scale,translate,transform] duration-[250ms] ease-premium hover:scale-[1.015] motion-reduce:hover:scale-100";

export function ButtonLink({
  href,
  variant = "primary",
  arrow = true,
  children,
  className = "",
  hoverLift = false,
  ...rest
}: CommonProps & { href: string } & Omit<ComponentPropsWithoutRef<"a">, "href">) {
  const cls = `${hoverLift ? base.replace(baseTransition, lift) : base} ${variants[variant]} ${className}`;
  const content = (
    <>
      <span className={variant === "ghost" ? "link-underline pb-0.5" : ""}>{children}</span>
      {arrow && (hoverLift ? <LiftArrow /> : <Arrow />)}
    </>
  );
  const isExternal = /^(https?:|mailto:)/.test(href);
  if (isExternal) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {content}
    </Link>
  );
}

export function Button({
  variant = "primary",
  arrow = false,
  children,
  className = "",
  ...rest
}: CommonProps & ComponentPropsWithoutRef<"button">) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...rest}>
      <span>{children}</span>
      {arrow && <Arrow />}
    </button>
  );
}
