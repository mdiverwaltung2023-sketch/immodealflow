"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal, RevealHeadline } from "@/components/ui/Reveal";
import { appViews } from "@/content/preview";
import { appLinks } from "@/content/site";

const TOUR_MS = 6000;

/** App-Tour: große, echte Ansichten der App, die von selbst weiterblättern. */
export function AppTour() {
  // Erst nach dem Laden auswerten, damit Server- und Browserfassung übereinstimmen.
  const prefersReduced = useReducedMotion();
  const [reduce, setReduce] = useState(false);
  useEffect(() => setReduce(!!prefersReduced), [prefersReduced]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const running = playing && visible && !reduce;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % appViews.length), TOUR_MS);
    return () => window.clearTimeout(t);
  }, [running, index]);

  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.9, 1]);
  const phoneY = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 140, 0]);

  const select = (i: number) => {
    setPlaying(false);
    setIndex(i);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const n = (index + step + appViews.length) % appViews.length;
    select(n);
    tabs.current[n]?.focus();
  };

  return (
    <section className="on-dark overflow-hidden bg-night py-[var(--section-gap)] text-paper" aria-labelledby="tour-title">
      <div className="container-site">
        <header className="grid grid-cols-12 items-end gap-x-6 gap-y-6">
          <div className="col-span-12 lg:col-span-8">
            <Reveal>
              <p className="eyebrow mb-[var(--label-gap)]">Einblick in die App</p>
            </Reveal>
            <RevealHeadline
              id="tour-title"
              lines={["Vom Gerichtstermin", "zum fertigen Gebot."]}
              flow
              className="text-section font-medium text-balance"
            />
          </div>
          <Reveal delay={0.15} className="col-span-12 lg:col-span-4 lg:justify-self-end">
            <ButtonLink href={appLinks.signUp}>App kostenlos testen</ButtonLink>
          </Reveal>
        </header>

        <div className="mt-[var(--heading-gap)] flex items-stretch gap-3">
          <div
            role="tablist"
            aria-label="Ansichten der App"
            onKeyDown={onKeyDown}
            className="grid flex-1 grid-cols-2 gap-x-4 gap-y-1 sm:gap-x-6 lg:grid-cols-4"
          >
            {appViews.map((v, i) => {
              const on = i === index;
              return (
                <button
                  key={v.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tour-tab-${v.id}`}
                  aria-selected={on}
                  aria-controls="tour-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => select(i)}
                  className={`relative min-h-12 border-t-2 border-paper/20 py-3 text-left text-[1.0625rem] font-semibold transition-colors ${
                    on ? "text-paper" : "text-night-soft hover:text-paper"
                  }`}
                >
                  {on && (
                    <span
                      key={`${index}-${running}`}
                      aria-hidden
                      className={`absolute inset-x-0 -top-0.5 h-0.5 bg-brand-hell ${running ? "tour-progress" : ""}`}
                      style={{ "--tour-ms": `${TOUR_MS}ms` } as CSSProperties}
                    />
                  )}
                  {v.tab}
                </button>
              );
            })}
          </div>
          {!reduce && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Tour pausieren" : "Tour abspielen"}
              className="flex size-12 shrink-0 items-center justify-center rounded-xs border border-paper/25 hover:border-paper"
            >
              {playing ? <Pause className="size-4" strokeWidth={1.6} /> : <Play className="size-4" strokeWidth={1.6} />}
            </button>
          )}
        </div>

        <div id="tour-panel" role="tabpanel" aria-labelledby={`tour-tab-${appViews[index].id}`}>
          <p className="mt-4 min-h-[4.5rem] max-w-2xl text-lead text-night-soft sm:min-h-[3.75rem]">{appViews[index].text}</p>

          <div ref={stage} className="relative mt-6 lg:mt-8 lg:pb-14 lg:pr-24">
            <motion.div
              style={{ scale }}
              className="relative hidden aspect-[1360/850] origin-bottom overflow-hidden rounded-sm bg-canvas shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)] sm:block"
            >
              <Views index={index} kind="desktop" sizes="(min-width: 1440px) 1200px, 92vw" />
            </motion.div>
            <motion.div
              style={{ y: phoneY }}
              className="relative mx-auto aspect-[390/760] w-full max-w-[21rem] overflow-hidden rounded-[2rem] border-[6px] border-ink bg-canvas shadow-[0_30px_70px_-20px_rgba(0,0,0,0.8)] ring-1 ring-paper/25 sm:hidden lg:absolute lg:bottom-0 lg:right-0 lg:block lg:w-[17%] lg:min-w-[13rem]"
            >
              <Views index={index} kind="mobil" sizes="(min-width: 1024px) 260px, 336px" />
            </motion.div>
          </div>
          <p className="mt-6 text-[0.8125rem] text-night-soft">Echte Ansichten der App mit erfundenen Beispieldaten.</p>
        </div>
      </div>
    </section>
  );
}

/** Alle Ansichten liegen übereinander; nur die aktive ist sichtbar und zoomt langsam heran. */
function Views({ index, kind, sizes }: { index: number; kind: "desktop" | "mobil"; sizes: string }) {
  return appViews.map((v, i) => (
    <Image
      key={v.id}
      src={`/app/${v.id}-${kind}.webp`}
      alt={kind === "desktop" ? v.alt : `${v.tab} auf dem Handy`}
      aria-hidden={i !== index}
      fill
      sizes={sizes}
      className={`origin-top object-cover object-top transition-[opacity,transform] duration-700 ease-premium ${
        i === index ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
      }`}
    />
  ));
}
