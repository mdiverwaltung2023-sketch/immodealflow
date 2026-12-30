"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { appLinks, company, legalNav, mainNav } from "@/content/site";
import { ease, viewportOnce } from "@/lib/motion";
import { Logo } from "./Logo";

/**
 * Dark architectural signature footer (shared by every page that shows it).
 * The root stays a direct <footer> child of <body>: the sign-up page hides it
 * with `body:has([data-page="sign-up"]) > footer`.
 * Entrance animations only fade/move content that is always in the DOM, so
 * links are usable immediately; reduced motion removes all movement.
 */

// "MD Baukonzept UG (haftungsbeschränkt)" → two lines, text unchanged.
const legalSplit = company.legalName.indexOf(" UG");
const legalLines =
  legalSplit > 0 ? [company.legalName.slice(0, legalSplit), company.legalName.slice(legalSplit + 1)] : [company.legalName];

const fadeUp = (y: number, duration: number, delay = 0): Variants => ({
  hidden: { opacity: 0, y },
  visible: { opacity: 1, y: 0, transition: { duration, ease, delay } },
});

const columns: Variants = { hidden: {}, visible: { transition: { staggerChildren: 0.075, delayChildren: 0.18 } } };

/** Thin hover underline that grows from the left (300ms) + text brightens to white. */
const link =
  "link-underline-swipe pb-0.5 text-white/80 transition-colors duration-[280ms] ease-premium hover:text-paper focus-visible:text-paper";

function DiagonalArrow() {
  return (
    <ArrowUpRight
      aria-hidden
      strokeWidth={1.6}
      className="size-3.5 shrink-0 transition-transform duration-[280ms] ease-premium group-hover:translate-x-[3px] group-hover:-translate-y-[3px] motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
    />
  );
}

function Heading({ children }: { children: string }) {
  return <p className="mb-2.5 text-[0.6875rem] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-night-soft">{children}</p>;
}

export function Footer() {
  const year = 2026;
  const reduce = useReducedMotion();

  const toTop = () => {
    // Same page, same URL, no reload. Immediate jump when reduced motion is preferred.
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    // Move keyboard / screen-reader focus to the start of the page content.
    const main = document.getElementById("inhalt");
    if (main) {
      main.setAttribute("tabindex", "-1");
      main.style.outline = "none";
      main.focus({ preventScroll: true });
      main.addEventListener(
        "blur",
        () => {
          main.removeAttribute("tabindex");
          main.style.outline = "";
        },
        { once: true },
      );
    }
  };

  return (
    <footer className="on-dark bg-ink text-paper">
      <motion.div
        className="container-site pb-4 pt-7"
        initial="hidden"
        whileInView="visible"
        viewport={{ ...viewportOnce, margin: "0px 0px -5% 0px" }}
      >
        {/* 1 — Brand statement + back to top */}
        <div data-foot="top" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <motion.div variants={fadeUp(8, 0.4)} className="flex min-w-0 items-center gap-5 md:gap-6">
            <Logo tone="light" className="shrink-0" />
            <span aria-hidden className="hidden h-9 w-px bg-white/15 sm:block" />
            <div className="min-w-0">
              <p className="text-[clamp(1rem,0.96rem+0.15vw,1.0625rem)] font-medium leading-[1.35] tracking-[-0.01em] text-paper">
                Immobilien mit Perspektive.
              </p>
              <p className="text-[0.8125rem] leading-[1.45] text-night-soft">
                Die KI-gestützte Investmentplattform für Immobilien — für Investoren, Verkäufer, Vermieter und Mieter.
              </p>
            </div>
          </motion.div>

          <motion.div variants={fadeUp(8, 0.4, 0.05)}>
            <button
              type="button"
              onClick={toTop}
              className="group inline-flex h-10 items-center gap-2 rounded-xs border border-white/25 px-4 text-[0.8125rem] font-semibold tracking-[-0.005em] text-paper transition-colors duration-[280ms] ease-premium hover:border-white/60"
            >
              Nach oben
              <ArrowUp
                aria-hidden
                strokeWidth={1.6}
                className="size-3.5 transition-transform duration-[280ms] ease-premium group-hover:-translate-y-[3px] motion-reduce:group-hover:translate-y-0"
              />
            </button>
          </motion.div>
        </div>

        {/* Divider — reveals left → right */}
        <motion.div
          aria-hidden
          className="mt-4 h-px origin-left bg-white/12"
          variants={{
            hidden: { scaleX: 0 },
            visible: { scaleX: 1, transition: { duration: 0.45, ease, delay: 0.08 } },
          }}
        />

        {/* 2 — Navigation & company information (4 columns; 2 on small screens) */}
        <motion.div
          data-foot="columns"
          variants={columns}
          className="mt-5 grid grid-cols-2 gap-x-6 gap-y-6 text-[0.875rem] leading-[1.3] lg:grid-cols-4 lg:gap-x-8"
        >
          <motion.nav variants={fadeUp(10, 0.48)} aria-label="Footer-Navigation">
            <Heading>Plattform</Heading>
            <ul className="space-y-2">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={link}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href="/werkzeuge" className={link}>
                  Kostenlose Rechner
                </a>
              </li>
              <li>
                <a href="/geerbtes-haus-verkaufen" className={link}>
                  Geerbtes Haus verkaufen
                </a>
              </li>
            </ul>
          </motion.nav>

          <motion.div variants={fadeUp(10, 0.48)}>
            <Heading>Konto</Heading>
            <ul className="space-y-2">
              <li>
                <a href={appLinks.signUp} className={link}>
                  Kostenlos registrieren
                </a>
              </li>
              <li>
                <a href={appLinks.signIn} className={link}>
                  Anmelden
                </a>
              </li>
            </ul>
          </motion.div>

          <motion.div variants={fadeUp(10, 0.48)} className="col-span-2 sm:col-span-1">
            <Heading>Unternehmen</Heading>
            <address className="not-italic text-[0.8125rem] leading-[1.55] text-white/70">
              {legalLines.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
              <span className="block">{company.street}</span>
              <span className="block">
                {company.zip} {company.city}
              </span>
            </address>
          </motion.div>

          <motion.div variants={fadeUp(10, 0.48)} className="col-span-2 sm:col-span-1">
            <Heading>Kontakt</Heading>
            <a
              href={`mailto:${company.emailContact}`}
              className="group inline-flex items-center gap-1.5 text-[0.9375rem] text-white/85 transition-colors duration-[280ms] ease-premium hover:text-paper"
            >
              <span className="link-underline-swipe pb-0.5">{company.emailContact}</span>
              <DiagonalArrow />
            </a>
          </motion.div>
        </motion.div>

        {/* 3 — Architectural brand signature (decorative; the logo above carries the name).
            Font size in container units → always spans the content width, never overflows. */}
        {/* Manrope "INFINITY OIKOS" at 500 = 6.93em wide + 13 gaps × 0.42em tracking → 8.0cqw fills ≈ 99% of the width. */}
        <div data-foot="wordmark" aria-hidden className="mt-5 overflow-hidden [container-type:inline-size]">
          <motion.p
            className="select-none whitespace-nowrap text-[length:8cqw] font-medium uppercase leading-[0.8] tracking-[0.42em] text-white/90 [margin-right:-0.42em] pb-[0.02em]"
            variants={{
              hidden: { y: "105%", opacity: 0.4 },
              visible: { y: "0%", opacity: 1, transition: { duration: 0.85, ease, delay: 0.32 } },
            }}
          >
            Infinity Oikos
          </motion.p>
        </div>

        {/* 4 — Copyright & legal */}
        <motion.div
          data-foot="legal"
          className="mt-3.5 flex flex-col gap-2 border-t border-white/12 pt-3 text-[0.75rem] text-night-soft md:flex-row md:items-center md:justify-between"
          variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.38, ease, delay: 0.5 } } }}
        >
          <p>
            © {year} {company.brand}. Alle Rechte vorbehalten.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {legalNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-underline-swipe pb-0.5 transition-colors duration-[280ms] ease-premium hover:text-paper">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/datenschutz#cookies" className="link-underline-swipe pb-0.5 transition-colors duration-[280ms] ease-premium hover:text-paper">
                Cookies: nur technisch notwendige
              </Link>
            </li>
          </ul>
        </motion.div>
      </motion.div>
    </footer>
  );
}
