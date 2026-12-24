"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { BrandLogo } from "@/components/BrandLogo";
import { ViewModeToggle } from "@/components/ViewModeToggle";
import { PlanBadge } from "@/components/PlanBadge";
import { NotificationBell } from "@/components/NotificationBell";
import { NavInhalt } from "@/components/SideNav";
import type { UserPlanT, UserRoleT } from "@/lib/api";

const ROLLE: Record<UserRoleT, string> = {
  INVESTOR: "Investor",
  SELLER: "Verkäufer",
  LANDLORD: "Vermieter",
  TENANT: "Mieter",
  BROKER: "Makler",
  BOTH: "Mehrere Rollen"
};

/**
 * Kopfzeile der App. Unter 1024px trägt sie Logo und Menü, dort gibt es keine Seitenleiste.
 */
export function TopBar({ userRole, plan, isAdmin = false }: { userRole: UserRoleT; plan: UserPlanT; isAdmin?: boolean }) {
  const pathname = usePathname();
  const [offen, setOffen] = useState(false);
  const knopf = useRef<HTMLButtonElement>(null);
  const mehrereRollen = userRole === "BOTH" || userRole === "BROKER";

  useEffect(() => setOffen(false), [pathname]);

  useEffect(() => {
    if (!offen) return;
    const vorher = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOffen(false);
      knopf.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = vorher;
      window.removeEventListener("keydown", onKey);
    };
  }, [offen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md print:hidden">
        <div className="flex h-16 items-center justify-between gap-3 px-4 lg:px-8">
          <Link href="/dashboard" aria-label="Zum Dashboard" className="lg:hidden">
            <BrandLogo size={26} />
          </Link>

          <div className="hidden lg:block">
            {mehrereRollen ? (
              <ViewModeToggle userRole={userRole} />
            ) : (
              <span className="eyebrow">{ROLLE[userRole]}</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex">
              <PlanBadge plan={plan} />
            </span>
            <NotificationBell />
            <UserButton afterSignOutUrl="/" />
            <button
              ref={knopf}
              type="button"
              onClick={() => setOffen((o) => !o)}
              aria-expanded={offen}
              aria-controls="app-menue"
              aria-label={offen ? "Menü schließen" : "Menü öffnen"}
              className="-mr-2 flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <span aria-hidden className="relative block h-3 w-6">
                <span className={`absolute left-0 top-0 h-[1.5px] w-full bg-ink transition-transform duration-300 ease-premium ${offen ? "translate-y-[5.25px] rotate-45" : ""}`} />
                <span className={`absolute bottom-0 left-0 h-[1.5px] w-full bg-ink transition-transform duration-300 ease-premium ${offen ? "-translate-y-[5.25px] -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {offen ? (
        <div id="app-menue" role="dialog" aria-modal="true" aria-label="Menü" className="fixed inset-x-0 bottom-0 top-16 z-30 flex flex-col bg-night lg:hidden">
          {mehrereRollen ? (
            <div className="border-b border-white/10 p-4">
              <ViewModeToggle userRole={userRole} />
            </div>
          ) : null}
          <NavInhalt userRole={userRole} plan={plan} isAdmin={isAdmin} onNavigate={() => setOffen(false)} />
        </div>
      ) : null}
    </>
  );
}
