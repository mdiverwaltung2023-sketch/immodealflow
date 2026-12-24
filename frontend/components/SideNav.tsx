"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { Pfeil } from "@/components/Kacheln";
import { PlanBadge } from "@/components/PlanBadge";
import type { UserPlanT, UserRoleT } from "@/lib/api";
import {
  VIEW_MODE_EVENT,
  defaultModeForRole,
  getAllowedModes,
  readViewModeFor,
  type ViewMode
} from "@/components/viewMode";

type Item = {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
};

type Section = {
  id:
    | "overview"
    | "investor"
    | "financing"
    | "coinvest"
    | "seller"
    | "landlord"
    | "rentSearch"
    | "offmarketSeller"
    | "offmarketInvestor"
    | "account"
    | "admin";
  title: string;
  items: Item[];
};

/* ---------- Mini-Icon-Set (inline SVGs) ---------- */

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}
const IcHome = (
  <Icon>
    <path d="M3 12 12 4l9 8" />
    <path d="M5 10v10h14V10" />
  </Icon>
);
const IcStore = (
  <Icon>
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M4 9v11h16V9" />
    <path d="M9 20v-6h6v6" />
  </Icon>
);
const IcInbox = (
  <Icon>
    <path d="M22 12h-6l-2 3h-4l-2-3H2" />
    <path d="M5 4h14l3 8v8H2v-8z" />
  </Icon>
);
const IcGavel = (
  <Icon>
    <path d="M14 14l6 6" />
    <path d="M5 13l6-6" />
    <path d="M9 3l8 8" />
    <path d="M3 21h8" />
  </Icon>
);
const IcList = (
  <Icon>
    <path d="M8 6h13" />
    <path d="M8 12h13" />
    <path d="M8 18h13" />
    <circle cx="4" cy="6" r="1" />
    <circle cx="4" cy="12" r="1" />
    <circle cx="4" cy="18" r="1" />
  </Icon>
);
const IcPlus = (
  <Icon>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </Icon>
);
const IcUser = (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-7 8-7s8 3 8 7" />
  </Icon>
);
const IcBookmark = (
  <Icon>
    <path d="M6 3h12v18l-6-4-6 4z" />
  </Icon>
);
const IcChart = (
  <Icon>
    <path d="M3 3v18h18" />
    <path d="M7 14l4-4 4 4 5-7" />
  </Icon>
);
const IcSparkle = (
  <Icon>
    <path d="M12 2l1.5 4.5L18 8l-4.5 1.5L12 14l-1.5-4.5L6 8l4.5-1.5z" />
    <path d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z" />
  </Icon>
);
const IcCoin = (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 9.5h4.5a2 2 0 010 4H9.5a2 2 0 000 4H14" />
  </Icon>
);
const IcShield = (
  <Icon>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </Icon>
);
const IcBriefcase = (
  <Icon>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2" />
    <path d="M3 12h18" />
  </Icon>
);
const IcKey = (
  <Icon>
    <circle cx="8" cy="15" r="4" />
    <path d="M11 12l9-9" />
    <path d="M16 7l3 3" />
  </Icon>
);
const IcLock = (
  <Icon>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 018 0v4" />
  </Icon>
);
const IcRadar = (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <path d="M12 3v4" />
  </Icon>
);
const IcCalendar = (
  <Icon>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18" />
    <path d="M8 3v4" />
    <path d="M16 3v4" />
  </Icon>
);
const IcEnvelope = (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 7 9-7" />
  </Icon>
);
const IcBuildings = (
  <Icon>
    <rect x="3" y="9" width="8" height="12" rx="1" />
    <path d="M11 21h10V4a1 1 0 00-1-1h-7a1 1 0 00-1 1v5" />
    <path d="M6 13h2M6 17h2M15 7h2M15 11h2M15 15h2" />
  </Icon>
);
const IcBank = (
  <Icon>
    <path d="M3 10l9-6 9 6" />
    <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
    <path d="M3 21h18" />
  </Icon>
);

/* ---------- Sektionen ---------- */

const SECTION_OVERVIEW: Section = {
  id: "overview",
  title: "Übersicht",
  items: [
    { href: "/dashboard", label: "Dashboard", icon: IcHome, exact: true },
    { href: "/kalender", label: "Kalender", icon: IcCalendar }
  ]
};

const SECTION_INVESTOR: Section = {
  id: "investor",
  title: "Kaufen",
  items: [
    { href: "/marketplace", label: "Marktplatz", icon: IcStore },
    { href: "/inquiries", label: "Meine Anfragen", icon: IcInbox },
    { href: "/empfangene-freigaben", label: "Erhaltene Unterlagen", icon: IcInbox },
    { href: "/auctions", label: "Versteigerungen", icon: IcGavel },
    { href: "/deal-radar", label: "Deal-Radar", icon: IcRadar },
    { href: "/new", label: "Objekt beobachten", icon: IcChart },
    { href: "/bookmarklet", label: "Bookmarklet", icon: IcBookmark }
  ]
};

// --- Phase N — Oikos Capital Layer ----------------------------------
// Eigene Sektion. Die Finanzierung soll als
// eigenstaendige Saeule sichtbar sein, nicht als Unterpunkt.
const SECTION_FINANCING: Section = {
  id: "financing",
  title: "Finanzierung",
  items: [
    { href: "/finanzierung", label: "Finanzierungs-Cockpit", icon: IcBank, exact: true }
  ]
};

// --- Phase Q — Co-Investment Hub -----------------------------------
// Eigene Saeule. Partnersuche fuer Co-Investments
// soll als eigenstaendiger Bereich sichtbar sein, nicht als Unterpunkt.
const SECTION_COINVEST: Section = {
  id: "coinvest",
  title: "Co-Investment",
  items: [
    { href: "/co-investments", label: "Co-Investment-Marktplatz", icon: IcBuildings, exact: true },
    { href: "/co-investments/neu", label: "Gesuch anlegen", icon: IcPlus },
    { href: "/co-investments/meine", label: "Meine Gesuche", icon: IcList },
    { href: "/co-investments/interests", label: "Anfragen & Deal-Rooms", icon: IcInbox }
  ]
};

const SECTION_SELLER: Section = {
  id: "seller",
  title: "Verkaufen",
  items: [
    { href: "/listings", label: "Meine Inserate", icon: IcList },
    { href: "/listings/new", label: "Inserat anlegen", icon: IcPlus },
    { href: "/sales", label: "Verkaufsabwicklung", icon: IcBriefcase },
    { href: "/freigaben", label: "Dokumenten-Freigaben", icon: IcInbox }
  ]
};

const SECTION_LANDLORD: Section = {
  id: "landlord",
  title: "Vermieten",
  items: [
    { href: "/rentals", label: "Mietobjekte", icon: IcKey },
    { href: "/rentals/new", label: "Mietobjekt anlegen", icon: IcPlus }
  ]
};

const SECTION_RENT_SEARCH: Section = {
  id: "rentSearch",
  title: "Wohnung suchen",
  items: [
    { href: "/rental-marketplace", label: "Mietbörse", icon: IcStore },
    { href: "/me/applications-sent", label: "Meine Bewerbungen", icon: IcInbox }
  ]
};

const SECTION_ACCOUNT: Section = {
  id: "account",
  title: "Konto",
  items: [
    { href: "/profile", label: "Profil", icon: IcUser },
    { href: "/coins", label: "Meine Coins", icon: IcCoin },
    { href: "/pricing", label: "Tarife", icon: IcSparkle }
  ]
};

const SECTION_ADMIN: Section = {
  id: "admin",
  title: "Admin",
  items: [
    { href: "/admin/coins", label: "Coin-Dashboard", icon: IcShield },
    { href: "/admin/broker-leads", label: "Makler-Leads", icon: IcInbox },
    { href: "/admin/financing-partners", label: "Finanzierungspartner", icon: IcBank },
    { href: "/admin/financing-leads", label: "Finanzierungs-Leads", icon: IcInbox }
  ]
};

// --- Phase F (Offmarket-Layer) --------------------------------------
//
// Eigene Sektion — der Begriff "Offmarket" zieht
// sich bewusst durch alle Items als Markenversprechen + Lead-Magnet
// fuer eBay-Verkaufsgespraeche.

const SECTION_OFFMARKET_SELLER: Section = {
  id: "offmarketSeller",
  title: "Off-Market",
  items: [
    { href: "/offmarket", label: "Offmarket-Hub", icon: IcLock, exact: true },
    { href: "/offmarket/leads", label: "Meine Offmarket-Inserate", icon: IcList },
    { href: "/offmarket/leads/neu", label: "Offmarket-Inserat anlegen", icon: IcPlus },
    { href: "/offmarket/investoren", label: "Investoren entdecken", icon: IcRadar }
  ]
};

const SECTION_OFFMARKET_INVESTOR: Section = {
  id: "offmarketInvestor",
  title: "Off-Market",
  items: [
    { href: "/offmarket", label: "Offmarket-Hub", icon: IcLock, exact: true },
    { href: "/offmarket/einladungen", label: "Offmarket-Einladungen", icon: IcEnvelope }
  ]
};

/**
 * Phase L7 — saubere Trennung pro View-Mode. Jede View hat genau EINE
 * Rollen-Sektion (Investor / Verkäufer / Vermieter / Mieter) plus
 * Übersicht + Konto. Verkäufer sieht KEINE Vermiet- oder Miet-Features,
 * Investor ebenso, etc.
 *
 * Multi-Rollen (BOTH, BROKER) wechseln über den TopBar-Toggle zwischen
 * den für ihre Rolle erlaubten Sichten.
 */
function sectionsForMode(mode: ViewMode): Section[] {
  // Offmarket-Sektion wird parallel zum jeweiligen Haupt-Workflow
  // eingeblendet: Investor -> Vorab-Zugang, Verkaeufer -> diskret verkaufen.
  // Vermieter/Mieter sehen Offmarket nicht (passt nicht zum Use-Case).
  switch (mode) {
    case "INVESTOR":
      return [
        SECTION_OVERVIEW,
        SECTION_INVESTOR,
        SECTION_COINVEST,
        SECTION_FINANCING,
        SECTION_OFFMARKET_INVESTOR,
        SECTION_ACCOUNT
      ];
    case "SELLER":
      return [
        SECTION_OVERVIEW,
        SECTION_SELLER,
        SECTION_OFFMARKET_SELLER,
        SECTION_ACCOUNT
      ];
    case "LANDLORD":
      return [SECTION_OVERVIEW, SECTION_LANDLORD, SECTION_ACCOUNT];
    case "TENANT":
      return [SECTION_OVERVIEW, SECTION_RENT_SEARCH, SECTION_ACCOUNT];
  }
}

function getVisibleSections(role: UserRoleT, mode: ViewMode, isAdmin: boolean): Section[] {
  const base = sectionsForMode(mode);
  return isAdmin ? [...base, SECTION_ADMIN] : base;
}

function isActive(pathname: string, item: Item): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

/** Aktive Sicht (Investor, Verkäufer, …) inkl. Umschalten über den Toggle. */
function useViewMode(userRole: UserRoleT): ViewMode {
  const [mode, setMode] = useState<ViewMode>(defaultModeForRole(userRole));
  useEffect(() => {
    // ViewMode aus localStorage initialisieren + auf Toggle-Events hören.
    setMode(readViewModeFor(userRole));
    function onChange(e: Event) {
      const detail = (e as CustomEvent<ViewMode>).detail;
      if (getAllowedModes(userRole).includes(detail)) setMode(detail);
    }
    window.addEventListener(VIEW_MODE_EVENT, onChange);
    return () => window.removeEventListener(VIEW_MODE_EVENT, onChange);
  }, [userRole]);
  return mode;
}

const ZU_KEY = "oikos_nav_zu";
/** Diese Bereiche sind beim ersten Besuch eingeklappt, damit die Leiste ruhig bleibt. */
const ANFANGS_ZU = ["coinvest", "offmarketInvestor", "admin"];

type NavProps = { userRole: UserRoleT; plan: UserPlanT; isAdmin?: boolean };

/** Navigation auf dunklem Grund: Seitenleiste am Desktop, Menü auf Handy und Tablet. */
export function NavInhalt({ userRole, plan, isAdmin = false, onNavigate }: NavProps & { onNavigate?: () => void }) {
  const pathname = usePathname() || "/";
  const mode = useViewMode(userRole);
  const sections = getVisibleSections(userRole, mode, isAdmin);
  const [zu, setZu] = useState<string[]>(ANFANGS_ZU);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(ZU_KEY) ?? "null");
      if (Array.isArray(saved)) setZu(saved.filter((x) => typeof x === "string"));
    } catch { /* Standard behalten */ }
  }, []);

  function umschalten(id: string) {
    setZu((alt) => {
      const neu = alt.includes(id) ? alt.filter((x) => x !== id) : [...alt, id];
      try { window.localStorage.setItem(ZU_KEY, JSON.stringify(neu)); } catch { /* gesperrt */ }
      return neu;
    });
  }

  // Genau ein Eintrag ist aktiv: der mit dem längsten passenden Pfad
  const aktiv = sections
    .flatMap((s) => s.items)
    .filter((i) => isActive(pathname, i))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="auf-dunkel flex min-h-0 flex-1 flex-col">
      <nav aria-label="Hauptnavigation" className="min-h-0 flex-1 overflow-y-auto px-3 py-3 [scrollbar-color:#41362f_transparent] [scrollbar-width:thin]">
        {sections.map((section) => {
          const enthaeltAktiv = section.items.some((i) => i.href === aktiv);
          const offen = !zu.includes(section.id) || enthaeltAktiv;
          return (
            <div key={section.id} className="border-b border-white/10 py-2 last:border-b-0">
              <button
                type="button"
                onClick={() => umschalten(section.id)}
                aria-expanded={offen}
                className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-night-soft transition-colors hover:text-white"
              >
                {section.title}
                <span aria-hidden className="relative h-2.5 w-2.5">
                  <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
                  <span className={`absolute left-1/2 top-0 h-full w-px bg-current transition-transform duration-300 ease-premium ${offen ? "scale-y-0" : ""}`} />
                </span>
              </button>
              {offen ? (
                <ul className="pb-1">
                  {section.items.map((item) => {
                    const an = item.href === aktiv;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-current={an ? "page" : undefined}
                          className={`flex items-center gap-3 px-3 py-2 text-[0.875rem] font-medium transition-colors duration-200 ${
                            an ? "bg-brand text-white" : "text-white/75 hover:bg-white/[0.07] hover:text-white"
                          }`}
                        >
                          <span className={an ? "text-white" : "text-white/50"}>{item.icon}</span>
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        {plan === "FREE" ? (
          <Link href="/pricing" onClick={onNavigate} className="group block border border-white/20 p-4 transition-colors hover:border-white/50">
            <span className="flex items-center justify-between text-sm font-medium text-white">
              Investor Club
              <Pfeil className="h-4 w-4 transition-transform duration-300 ease-premium group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 block text-xs text-night-soft">Off-Market und KI-Bietlimit, 19 € im Monat</span>
          </Link>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <PlanBadge plan={plan} size="md" asLink={false} />
            <Link href="/profile" onClick={onNavigate} className="text-xs font-medium text-night-soft hover:text-white">
              Verwalten
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export function SideNav(props: NavProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-night lg:flex">
      <Link href="/dashboard" aria-label="Zum Dashboard" className="auf-dunkel flex h-16 shrink-0 items-center border-b border-white/10 px-6">
        <BrandLogo tone="light" size={28} />
      </Link>
      <NavInhalt {...props} />
    </aside>
  );
}
