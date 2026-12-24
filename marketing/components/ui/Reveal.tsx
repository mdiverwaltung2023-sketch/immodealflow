"use client";

import { motion } from "motion/react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { duration, ease, stagger as staggerStep, viewportOnce } from "@/lib/motion";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "li" | "section" | "header" | "p";
};

/** Fade-up on first entry into the viewport. Content is never hidden for reduced motion. */
export function Reveal({ children, className, delay = 0, y = 28, as = "div" }: RevealProps) {
  // Reduced motion: MotionConfig (reducedMotion="user") disables the transform; only a soft fade remains.
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewportOnce}
      transition={{ duration: duration.reveal, ease, delay }}
    >
      {children}
    </Tag>
  );
}

/** Parent that staggers its <RevealItem> children. */
export function RevealGroup({
  children,
  className,
  as = "div",
  step = staggerStep,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol" | "dl";
  step?: number;
}) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: step } } }}
    >
      {children}
    </Tag>
  );
}

export function RevealItem({
  children,
  className,
  as = "div",
  y = 28,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li" | "article" | "p";
  y?: number;
}) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        visible: { opacity: 1, y: 0, transition: { duration: duration.reveal, ease } },
      }}
    >
      {children}
    </Tag>
  );
}

/**
 * Line-by-line masked headline reveal. Pass lines as an array.
 * The viewport trigger sits on the heading itself (lines are clipped by
 * their masks, so they must not observe their own visibility).
 */
export function RevealHeadline({
  lines,
  as = "h2",
  className,
  id,
  trigger = "inView",
  delay = 0,
  stagger = 0.09,
  lineDuration = duration.reveal + 0.1,
  fade = false,
  flow = false,
}: {
  lines: string[];
  as?: "h1" | "h2" | "h3";
  className?: string;
  id?: string;
  /** "inView" (default): on first scroll into view. "mount": once on page load. */
  trigger?: "inView" | "mount";
  delay?: number;
  stagger?: number;
  lineDuration?: number;
  /** Combine the vertical mask reveal with an opacity transition. */
  fade?: boolean;
  /** Phrases flow inline and wrap naturally (no forced line breaks); same per-phrase mask reveal. */
  flow?: boolean;
}) {
  // Seitenkopf: reines CSS (globals.css, .hero-line). Die Überschrift erscheint sofort und
  // hängt nicht davon ab, wann oder ob JavaScript startet.
  if (trigger === "mount") {
    const Plain = as;
    return (
      <Plain className={className} id={id} aria-label={lines.join(" ")}>
        {lines.map((line, i) => (
          <span key={i} aria-hidden className="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
            <span
              className="hero-line block"
              style={{ "--d": `${Math.round((delay + i * stagger) * 1000)}ms`, "--t": `${Math.round(lineDuration * 1000)}ms` } as CSSProperties}
            >
              {line}
            </span>
          </span>
        ))}
      </Plain>
    );
  }
  const Tag = motion[as];
  const play = { whileInView: "visible", viewport: viewportOnce };
  return (
    <Tag
      className={className}
      id={id}
      aria-label={lines.join(" ")}
      initial="hidden"
      {...play}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {lines.map((line, i) => (
        <Fragment key={i}>
          {flow && i > 0 ? " " : null}
        <span aria-hidden className={flow ? "inline-block overflow-hidden pb-[0.08em] -mb-[0.08em] align-top" : "block overflow-hidden pb-[0.08em] -mb-[0.08em]"}>
          <motion.span
            className={flow ? "inline-block" : "block"}
            variants={{
              hidden: fade ? { y: "105%", opacity: 0 } : { y: "105%" },
              visible: fade
                ? { y: "0%", opacity: 1, transition: { duration: lineDuration, ease } }
                : { y: "0%", transition: { duration: lineDuration, ease } },
            }}
          >
            {line}
          </motion.span>
        </span>
        </Fragment>
      ))}
    </Tag>
  );
}
