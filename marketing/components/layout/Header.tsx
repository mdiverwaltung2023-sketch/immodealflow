"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { appLinks, company, mainNav } from "@/content/site";
import { duration, ease } from "@/lib/motion";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "./Logo";

function isActive(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { scrollY } = useScroll();
  const toggleRef = useRef<HTMLButtonElement>(null);

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));

  // Close menu on route change
  useEffect(() => setOpen(false), [pathname]);

  // Lock scroll + Escape to close while the mobile menu is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
      >
        Zum Inhalt springen
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-(--duration-base) ease-premium ${
          scrolled || open
            ? "border-b border-line bg-canvas/90 backdrop-blur-md"
            : "border-b border-transparent bg-canvas/0"
        }`}
      >
        <div className="container-site flex h-(--header-h) items-center justify-between gap-6">
          <Logo shine />

          <nav aria-label="Hauptnavigation" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {mainNav.map((item) => (
                <li key={item.href}>
                  {/* Dot indicator: fades/scales in on hover and keyboard focus, stays on the active page (bold). */}
                  <Link
                    href={item.href}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className="relative pb-1 text-[0.875rem] font-medium text-ink after:pointer-events-none after:absolute after:left-1/2 after:top-[calc(100%-1px)] after:size-[5px] after:-translate-x-1/2 after:scale-50 after:rounded-full after:bg-brand after:opacity-0 after:transition-[opacity,scale] after:duration-200 after:ease-premium after:content-[''] hover:after:scale-100 hover:after:opacity-100 focus-visible:after:scale-100 focus-visible:after:opacity-100 aria-[current=page]:font-bold aria-[current=page]:after:scale-100 aria-[current=page]:after:opacity-100"
                  >
                    {/* The invisible regular-weight copy alone sets the link's width; the visible label is centred
                        over it, so bold (active) text never moves neighbouring items. */}
                    <span className="relative inline-block">
                      <span aria-hidden className="invisible font-medium">{item.label}</span>
                      <span className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap">{item.label}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="hidden items-center gap-6 lg:flex">
            <a href={appLinks.signIn} className="link-underline pb-1 text-[0.875rem] font-medium">
              Anmelden
            </a>
            <ButtonLink href={appLinks.signUp} className="h-10 px-4">
              Kostenlos starten
            </ButtonLink>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className="relative -mr-2 flex size-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Menü schließen" : "Menü öffnen"}
            onClick={() => setOpen((o) => !o)}
          >
            <span aria-hidden className="relative block h-3 w-6">
              <span
                className={`absolute left-0 top-0 h-[1.5px] w-full bg-ink transition-transform duration-(--duration-base) ease-premium ${
                  open ? "translate-y-[5.25px] rotate-45" : ""
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-ink transition-transform duration-(--duration-base) ease-premium ${
                  open ? "-translate-y-[5.25px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-x-0 bottom-0 top-(--header-h) z-40 overflow-y-auto bg-canvas lg:hidden"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: duration.reveal, ease }}
          >
            <nav aria-label="Mobile Navigation" className="container-site flex min-h-full flex-col pb-10 pt-8">
              <ul className="border-t border-line">
                {[{ label: "Startseite", href: "/" }, ...mainNav].map((item, i) => (
                  <motion.li
                    key={item.href}
                    className="border-b border-line"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: duration.reveal, ease, delay: 0.12 + i * 0.05 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={pathname === item.href ? "page" : undefined}
                      className="flex items-center justify-between py-5 text-[1.75rem] font-medium tracking-[-0.03em]"
                    >
                      {item.label}
                      <span aria-hidden className="text-label tabular-nums text-ink-soft">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-auto flex flex-col gap-3 pt-10">
                <ButtonLink href={appLinks.signUp}>Kostenlos starten</ButtonLink>
                <ButtonLink href={appLinks.signIn} variant="secondary" arrow={false}>
                  Anmelden
                </ButtonLink>
                <a href={`mailto:${company.emailContact}`} className="mt-4 text-center text-[0.875rem] text-ink-soft">
                  {company.emailContact}
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
