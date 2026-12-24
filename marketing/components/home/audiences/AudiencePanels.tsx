"use client";

/**
 * "03 — Für wen" — cinematic hover-expanding panels.
 *   Desktop (≥1024 px, fine pointer with hover): horizontal accordion, opens on hover (90 ms intent),
 *     last panel stays open, Enter/Space/click on a panel also opens it.
 *   Touch / smaller screens: vertical accordion, tap a heading to open.
 * Content: content/home.ts (audiences). Motion values: ./audienceMotion.ts.
 */
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { audiences, type Audience } from "@/content/home";
import { images } from "@/content/images";
import { ease, viewportOnce } from "@/lib/motion";
import {
  CLOSED_BASIS, HOVER_INTENT_MS, OPEN_BASIS, OPEN_CONTENT_WIDTH,
  contentGroup, entranceGroup, entranceItem, fadeUp, photoMask, photoScale,
} from "./audienceMotion";

const num = (i: number) => String(i + 1).padStart(2, "0");

export function AudiencePanels() {
  return (
    <>
      <DesktopPanels />
      <MobileAccordion />
    </>
  );
}

/* --------------------------------- desktop -------------------------------- */

function DesktopPanels() {
  const reduce = !!useReducedMotion();
  const uid = useId();
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastInput = useRef<"pointer" | "keyboard">("pointer");
  const panels = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const onKey = () => (lastInput.current = "keyboard");
    const onPointer = () => (lastInput.current = "pointer");
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const open = useCallback((i: number) => {
    activeRef.current = i;
    setActive(i);
  }, []);

  const requestHoverOpen = (i: number) => {
    if (timer.current) clearTimeout(timer.current);
    if (i === activeRef.current) return;
    timer.current = setTimeout(() => {
      // Never collapse a panel while keyboard focus is inside it.
      const current = panels.current[activeRef.current];
      if (lastInput.current === "keyboard" && current?.contains(document.activeElement)) return;
      open(i);
    }, HOVER_INTENT_MS);
  };
  const cancelHover = () => {
    if (timer.current) clearTimeout(timer.current);
  };

  return (
    <motion.div
      className="hidden h-[clamp(440px,32.5vw,480px)] gap-2 [container-type:inline-size] [@media(min-width:1024px)_and_(hover:hover)_and_(pointer:fine)]:flex"
      variants={entranceGroup}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
      onPointerLeave={cancelHover}
    >
      {audiences.map((a, i) => (
        <DesktopPanel
          key={a.key}
          audience={a}
          index={i}
          isOpen={i === active}
          reduce={reduce}
          ids={{ button: `${uid}-btn-${i}`, content: `${uid}-content-${i}`, title: `${uid}-title-${i}` }}
          panelRef={(el) => { panels.current[i] = el; }}
          onActivate={() => { cancelHover(); open(i); }}
          onHoverIn={(e) => { if (e.pointerType === "mouse") requestHoverOpen(i); }}
          onHoverOut={cancelHover}
        />
      ))}
    </motion.div>
  );
}

function DesktopPanel({
  audience: a, index: i, isOpen, reduce, ids, panelRef, onActivate, onHoverIn, onHoverOut,
}: {
  audience: Audience;
  index: number;
  isOpen: boolean;
  reduce: boolean;
  ids: { button: string; content: string; title: string };
  panelRef: (el: HTMLElement | null) => void;
  onActivate: () => void;
  onHoverIn: (e: React.PointerEvent) => void;
  onHoverOut: () => void;
}) {
  const img = images[a.image];
  const fu = fadeUp(reduce);
  return (
    <motion.article
      ref={panelRef}
      variants={entranceItem(reduce)}
      onPointerEnter={onHoverIn}
      onPointerLeave={onHoverOut}
      style={{ flexBasis: isOpen ? OPEN_BASIS : CLOSED_BASIS }}
      className={`relative shrink-0 grow-0 overflow-hidden [transition-property:flex-basis,background-color,color] [transition-duration:780ms,400ms,400ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] motion-reduce:[transition-duration:0ms] ${
        isOpen ? "bg-night text-paper" : "cursor-pointer bg-[#ece1d5] text-ink"
      }`}
    >
      {/* Activation control — on top of the collapsed panel; behind the open content (its focus ring frames the card) */}
      <button
        id={ids.button}
        type="button"
        aria-expanded={isOpen}
        aria-controls={ids.content}
        onClick={onActivate}
        className={`absolute inset-0 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-4 focus-visible:outline-current ${
          isOpen ? "z-[5]" : "z-20"
        }`}
      >
        <span className="sr-only">{`${num(i)} / ${a.label}${isOpen ? " (geöffnet)" : " anzeigen"}`}</span>
      </button>

      {/* Collapsed face */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 flex flex-col justify-between p-6 transition-opacity xl:p-7 ${
          isOpen ? "opacity-0 duration-[180ms]" : "opacity-100 delay-[380ms] duration-[350ms]"
        }`}
      >
        <div className="flex items-start justify-between">
          <span className="text-label font-semibold tabular-nums">{num(i)}</span>
          <Plus className="size-4" strokeWidth={1.5} />
        </div>
        <span className="rotate-180 self-start text-[clamp(1.125rem,0.9rem+0.5vw,1.5rem)] font-medium tracking-[-0.02em] [writing-mode:vertical-rl]">
          {a.label}
        </span>
      </div>

      {/* Open content — image-led: full-bleed photo with a minimal text group in the upper area.
          Fixed width (open-panel width) so nothing reflows while the panel animates. */}
      <motion.div
        id={ids.content}
        role="region"
        aria-labelledby={ids.title}
        aria-hidden={!isOpen}
        inert={!isOpen}
        initial={false}
        animate={isOpen ? "open" : "closed"}
        variants={contentGroup(reduce)}
        className="pointer-events-none absolute inset-y-0 left-0 z-10"
        style={{ width: OPEN_CONTENT_WIDTH }}
      >
        {/* Photo fills the open panel edge to edge; a soft top shade keeps the text readable */}
        <motion.div variants={photoMask(reduce)} className="absolute inset-0 overflow-hidden bg-[#32241e]">
          <motion.div variants={photoScale(reduce)} className="absolute inset-0">
            <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1440px) 880px, 64vw" className="object-cover" />
          </motion.div>
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(36,26,22,0.78)_0%,rgba(36,26,22,0.5)_32%,rgba(36,26,22,0.12)_62%,rgba(36,26,22,0)_80%)]"
          />
        </motion.div>

        <div className="relative max-w-[30rem] p-8 xl:p-10">
          <motion.p variants={fu} className="text-label font-semibold uppercase tracking-[0.12em] text-paper/75">
            {num(i)} / {a.label}
          </motion.p>
          <motion.h3 variants={fu} id={ids.title} className="mt-4 text-h3 font-medium text-paper">
            {a.title}
          </motion.h3>
          <motion.p variants={fu} className="mt-3 max-w-[24rem] text-[0.9375rem] leading-relaxed text-paper/80">
            {a.text}
          </motion.p>
          <motion.div variants={fu} className="pointer-events-auto mt-6 w-fit">
            <PanelLink href={a.cta.href} label={a.cta.label} />
          </motion.div>
        </div>
      </motion.div>
    </motion.article>
  );
}

function PanelLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group/link inline-flex items-center gap-1.5 text-[0.8125rem] font-medium outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      <span className="link-underline pb-0.5">{label}</span>
      <ArrowUpRight
        aria-hidden
        className="size-3.5 transition-transform duration-300 ease-premium group-hover/link:-translate-y-[3px] group-hover/link:translate-x-[3px] motion-reduce:transition-none"
        strokeWidth={1.6}
      />
    </Link>
  );
}

/* --------------------------- mobile / touch / tablet ------------------------ */

function MobileAccordion() {
  const reduce = !!useReducedMotion();
  const uid = useId();
  const [active, setActive] = useState<number | null>(0);

  return (
    <motion.div
      className="space-y-2 [@media(min-width:1024px)_and_(hover:hover)_and_(pointer:fine)]:hidden"
      variants={entranceGroup}
      initial="hidden"
      whileInView="visible"
      viewport={viewportOnce}
    >
      {audiences.map((a, i) => {
        const isOpen = active === i;
        const img = images[a.image];
        const contentId = `${uid}-m-content-${i}`;
        return (
          <motion.div
            key={a.key}
            variants={entranceItem(reduce)}
            className={`transition-colors duration-300 motion-reduce:transition-none ${isOpen ? "bg-night text-paper" : "bg-[#ece1d5] text-ink"}`}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={contentId}
                onClick={() => setActive(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-4 focus-visible:outline-current sm:p-6"
              >
                <span className="flex items-baseline gap-4">
                  <span className={`text-label font-semibold tabular-nums ${isOpen ? "text-night-soft" : "text-ink-soft"}`}>{num(i)}</span>
                  <span className="text-[1.25rem] font-medium tracking-[-0.02em]">{a.label}</span>
                </span>
                <Plus aria-hidden className={`size-5 shrink-0 transition-transform duration-300 ease-premium ${isOpen ? "rotate-45" : ""}`} strokeWidth={1.5} />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={contentId}
                  role="region"
                  aria-label={a.label}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.5, ease }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-6 sm:px-6 sm:pb-8">
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#32241e]">
                      <Image src={img.src} alt={img.alt} fill sizes="(min-width: 640px) 90vw, 100vw" className="object-cover" />
                    </div>
                    <p className="mt-6 text-label font-semibold uppercase tracking-[0.12em] text-night-soft">{num(i)} / {a.label}</p>
                    <p className="mt-2 text-[clamp(1.625rem,1.3rem+1.2vw,2.25rem)] font-medium leading-[1.08] tracking-[-0.03em]">{a.title}</p>
                    <p className="mt-3 text-[0.875rem] leading-relaxed text-night-soft">{a.text}</p>
                    <div className="mt-6">
                      <PanelLink href={a.cta.href} label={a.cta.label} />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
