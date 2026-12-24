"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { images, type ImageKey } from "@/content/images";
import { duration, ease, viewportOnce } from "@/lib/motion";

export type HeroSlide = { image: ImageKey; category: string; caption: string };

const AUTOPLAY_MS = 3500;
/**
 * Crossfade (s). The incoming image fades in on top of the outgoing one, which
 * stays fully opaque underneath until the fade completes and is then released.
 * Both images overlap the whole time, so the background never shows through
 * (no light flash / blank frame that a symmetric 50/50 fade would cause).
 */
const FADE = 0.6;
const FADE_EASE = [0.42, 0, 0.58, 1] as const; // ease-in-out
/** Ken Burns: each slide eases from 1.00 to 1.04 over its lifetime. */
const KB_SCALE = 1.04;
const KB_SECONDS = AUTOPLAY_MS / 1000 + FADE;
/** Scroll parallax travel inside the frame (% of image height). */
const PARALLAX = 6;

/**
 * Full-bleed cinematic crossfade carousel.
 * Autoplay (5 s) with visible pause control. Only the play/pause button stops it
 * permanently; hovering the controls or keyboard focus pause it temporarily,
 * keyboard arrows, touch swipe, only the first image is preloaded.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const indexRef = useRef(0);
  /** The user's explicit choice (play/pause button) — never changed by other interactions. */
  const [playing, setPlaying] = useState(true);
  /** Temporary pauses: mouse over the control bar, keyboard focus inside the carousel. */
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [visible, setVisible] = useState(true);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const rootRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  // Scroll parallax: the image layer drifts down while the hero scrolls away.
  // It scales up in step (1 + 2·travel) so the frame is always fully covered —
  // at the top of the page (progress 0) the layer is exactly at rest.
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end start"] });
  const travel = reduce ? 0 : PARALLAX;
  const layerY = useTransform(scrollYProgress, [0, 1], ["0%", `${travel}%`]);
  const layerScale = useTransform(scrollYProgress, [0, 1], [1, 1 + (2 * travel) / 100]);

  const go = useCallback(
    (next: number) => {
      const i = (next + count) % count;
      if (i === indexRef.current) return;
      setLoaded((s) => new Set(s).add(i).add((i + 1) % count));
      setPrev(indexRef.current);
      indexRef.current = i;
      setIndex(i);
    },
    [count],
  );

  // Respect reduced motion: autoplay starts paused (the user can still press play).
  // Set after mount to keep hydration stable.
  useEffect(() => {
    if (reduce) setPlaying(false);
  }, [reduce]);

  // Only animate while in viewport and tab visible
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Single autoplay timer. It restarts on every slide change (manual or automatic)
  // and whenever a temporary pause ends.
  const running = playing && !hovered && !keyboardFocus && visible;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [running, index, go]);

  // Preload the next slide after first paint
  useEffect(() => {
    const t = window.setTimeout(() => setLoaded((s) => new Set(s).add(1 % count)), 2500);
    return () => window.clearTimeout(t);
  }, [count]);

  /** Arrow / keyboard / swipe: change slide and restart the timer (index change) — autoplay keeps running. */
  const manual = (next: number) => go(next);

  // Hover pause only for a real mouse (touch taps emit emulated mouse events with no "leave")
  const onControlsPointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") setHovered(true);
  };
  const onControlsPointerLeave = () => setHovered(false);

  // Pause for keyboard users only (:focus-visible); mouse clicks leave no lingering pause
  const onFocusIn = (e: React.FocusEvent) => {
    const t = e.target as HTMLElement;
    if (t.matches?.(":focus-visible")) setKeyboardFocus(true);
  };
  const onFocusOut = (e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setKeyboardFocus(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); manual(index + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); manual(index - 1); }
  };

  const slide = slides[index];

  return (
    <section
      ref={rootRef}
      aria-roledescription="Karussell"
      aria-label="Architektur-Impressionen"
      className="relative"
      onFocusCapture={onFocusIn}
      onBlurCapture={onFocusOut}
      onKeyDown={onKeyDown}
    >
      <motion.div
        className="relative aspect-[4/5] w-full overflow-hidden bg-stone sm:aspect-[16/10] lg:aspect-[16/7.2]"
        data-hero-mask=""
        initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
        whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
        viewport={viewportOnce}
        transition={{ duration: reduce ? 0 : 1.25, ease, delay: reduce ? 0 : 0.25 }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) manual(index + (dx < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        <motion.div className="absolute inset-0 will-change-transform" style={{ y: layerY, scale: layerScale }}>
        {slides.map((s, i) => {
          const img = images[s.image];
          const active = i === index;
          const outgoing = i === prev;
          if (!loaded.has(i)) return null;
          return (
            <motion.div
              key={s.image}
              className="absolute inset-0"
              role="group"
              aria-roledescription="Folie"
              aria-label={`${i + 1} von ${count}: ${s.category}`}
              aria-hidden={!active}
              initial={false}
              animate={{ opacity: active ? 1 : 0, zIndex: active ? 3 : outgoing ? 2 : 1 }}
              transition={{
                opacity: active
                  ? { duration: reduce ? 0 : FADE, ease: FADE_EASE }
                  : // outgoing: held underneath, released once the new image is fully in
                    { duration: reduce ? 0 : 0.15, delay: reduce ? 0 : FADE },
                zIndex: { duration: 0 },
              }}
            >
              <motion.div
                className="absolute inset-0"
                initial={{ scale: 1 }}
                animate={{ scale: active ? KB_SCALE : 1 }}
                transition={
                  active
                    ? { duration: reduce ? 0 : KB_SECONDS, ease: [0.25, 0.1, 0.25, 1] }
                    : // reset only once the outgoing slide has faded out
                      { duration: 0, delay: reduce ? 0 : FADE + 0.2 }
                }
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  priority={i === 0}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  sizes="100vw"
                  className="object-cover"
                />
              </motion.div>
            </motion.div>
          );
        })}
        </motion.div>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-1/3 bg-gradient-to-t from-black/35 to-transparent" />
        <span className="absolute right-3 top-3 z-[4] rounded-xs bg-paper/85 px-2 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-soft backdrop-blur-sm">
          Symbolbild
        </span>

        {/* Caption */}
        <div className="absolute bottom-0 left-0 z-[4] p-5 text-paper md:p-8 lg:p-10" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.image}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0 : FADE * 0.6, ease: FADE_EASE } }}
              exit={{ opacity: 0, y: -10, transition: { duration: reduce ? 0 : FADE * 0.4, ease: FADE_EASE } }}
            >
              <p className="text-[0.825rem]/[1.2] font-semibold uppercase tracking-[0.14em] opacity-80">{slide.category}</p>
              <p className="mt-2 max-w-[27.6rem] text-[1.222rem] font-medium leading-snug md:text-[1.4375rem]">{slide.caption}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Control bar */}
      <div className="container-site" onPointerEnter={onControlsPointerEnter} onPointerLeave={onControlsPointerLeave}>
        <div className="flex items-center gap-5 border-b border-line py-4 md:gap-8">
          <p className="w-16 shrink-0 text-[0.8125rem] font-semibold tabular-nums" aria-hidden>
            <span className="inline-block min-w-[1.4em]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={index}
                  className="inline-block"
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{ duration: duration.base, ease }}
                >
                  {String(index + 1).padStart(2, "0")}
                </motion.span>
              </AnimatePresence>
            </span>
            <span className="text-ink-soft"> / {String(count).padStart(2, "0")}</span>
          </p>

          <div className="ml-auto flex items-center gap-1">
            {(
              <button
                type="button"
                onClick={() => {
                  // Pressing play is an explicit request: resume even while the button has keyboard focus
                  if (!playing) setKeyboardFocus(false);
                  setPlaying((p) => !p);
                }}
                className="flex size-10 items-center justify-center rounded-xs hover:bg-stone"
                aria-label={playing ? "Automatische Wiedergabe pausieren" : "Automatische Wiedergabe starten"}
              >
                {playing ? <Pause className="size-4" strokeWidth={1.6} /> : <Play className="size-4" strokeWidth={1.6} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => manual(index - 1)}
              className="group flex size-10 items-center justify-center rounded-xs border border-line hover:border-ink"
              aria-label="Vorheriges Bild"
            >
              <ArrowLeft className="size-4 transition-transform duration-(--duration-micro) group-hover:-translate-x-0.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => manual(index + 1)}
              className="group flex size-10 items-center justify-center rounded-xs border border-line hover:border-ink"
              aria-label="Nächstes Bild"
            >
              <ArrowRight className="size-4 transition-transform duration-(--duration-micro) group-hover:translate-x-0.5" strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
