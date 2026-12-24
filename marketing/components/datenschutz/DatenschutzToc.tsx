"use client";

import { useEffect, useId, useRef, useState, type MouseEvent } from "react";

/**
 * /datenschutz-only table of contents.
 *  · ≥1024px: sticky sidebar list (below the fixed header + 24px), scrolls on its own if taller
 *    than the viewport, stops with its grid column at the end of the document.
 *  · <1024px: compact expandable list above the document (not sticky); closes after a choice.
 * Links are plain #fragment anchors (native smooth scrolling and scroll-padding from
 * globals.css, instant with reduced motion; URL fragments, direct links and back/forward work).
 * Scroll-spy: rAF-throttled scroll listener — the active section is the last heading that has
 * passed the reading line; a click locks the target until scrolling settles (no flicker).
 */
export type TocItem = { id: string; title: string };

export function DatenschutzToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const [instantClose, setInstantClose] = useState(false);
  const lock = useRef<{ id: string; until: number } | null>(null);
  const uid = useId();
  const listId = `${uid}-list`;
  const labelId = `${uid}-label`;

  useEffect(() => {
    const headings = items.map((i) => document.getElementById(i.id)).filter((h): h is HTMLElement => !!h);
    let frame = 0;
    const update = () => {
      frame = 0;
      const l = lock.current;
      if (l && performance.now() < l.until) return;
      lock.current = null;
      const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) * 16 || 80;
      const line = headerH + Math.min(window.innerHeight * 0.3, 220);
      let current = headings[0]?.id ?? "";
      for (const h of headings) if (h.getBoundingClientRect().top <= line) current = h.id;
      // At the very end of the page the last sections may never reach the reading line.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) {
        const visible = headings.filter((h) => h.getBoundingClientRect().top < window.innerHeight);
        if (visible.length) current = visible[visible.length - 1].id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (items.some((i) => i.id === id)) {
        setActive(id);
        lock.current = { id, until: performance.now() + 900 };
      }
    };
    const onScrollEnd = () => {
      lock.current = null;
      onScroll();
    };
    onHash();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("scrollend", onScrollEnd);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("scrollend", onScrollEnd);
    };
  }, [items]);

  const onSelect = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    setActive(id);
    lock.current = { id, until: performance.now() + 1200 };
    // Mobile/tablet list: collapse instantly first, then navigate, so the collapsing list
    // cannot shift the target while the page scrolls.
    if (open && !window.matchMedia("(min-width: 1024px)").matches) {
      e.preventDefault();
      setInstantClose(true);
      setOpen(false);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (location.hash === `#${id}`) document.getElementById(id)?.scrollIntoView();
          else location.hash = id;
          setInstantClose(false);
        }),
      );
    }
  };

  return (
    <nav aria-labelledby={labelId} className="print:hidden">
      {/* Mobile / tablet toggle */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className="group flex min-h-12 w-full items-center justify-between gap-4 border-b border-line py-2.5 text-left lg:hidden"
      >
        <span id={labelId} className="text-[1.0625rem] font-medium tracking-[-0.01em]">
          Inhaltsverzeichnis
        </span>
        <span aria-hidden className="relative grid size-7 shrink-0 place-items-center text-ink-soft transition-colors duration-200 ease-premium group-hover:text-ink">
          <span className="absolute h-px w-3 bg-current" />
          <span
            className={`absolute h-3 w-px bg-current transition-transform duration-300 ease-premium motion-reduce:transition-none ${
              open ? "scale-y-0" : "scale-y-100"
            }`}
          />
        </span>
      </button>

      {/* Desktop heading (the mobile button carries the same label) */}
      <p aria-hidden className="mb-3 hidden text-[1.0625rem] font-medium tracking-[-0.01em] lg:block">
        Inhaltsverzeichnis
      </p>

      <div
        id={listId}
        className={`grid lg:visible lg:grid-rows-[1fr] ${open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"} ${
          instantClose ? "" : "transition-[grid-template-rows,visibility] duration-300 ease-premium"
        } motion-reduce:transition-none`}
      >
        <div className="min-h-0 overflow-hidden lg:overflow-visible">
          <ol className="space-y-0.5 py-3 lg:py-0">
            {items.map((item) => {
              const isActive = item.id === active;
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => onSelect(e, item.id)}
                    aria-current={isActive ? "location" : undefined}
                    className={`block rounded-r-xs border-l-2 py-1.5 pl-3 pr-2 text-[0.875rem] leading-[1.4] transition-[color,background-color,border-color] duration-[250ms] ease-premium ${
                      isActive
                        ? "border-ink bg-stone text-ink"
                        : "border-transparent text-ink-soft hover:bg-stone/60 hover:text-ink"
                    }`}
                  >
                    {/* Both weights share one grid cell, so the bold active state never re-wraps the item. */}
                    <span className="grid">
                      <span aria-hidden className="invisible col-start-1 row-start-1 font-semibold">
                        {item.title}
                      </span>
                      <span className={`col-start-1 row-start-1 ${isActive ? "font-semibold" : ""}`}>{item.title}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </nav>
  );
}
