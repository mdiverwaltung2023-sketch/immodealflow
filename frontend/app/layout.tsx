import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { ClerkProvider, SignedIn, SignedOut } from "@clerk/nextjs";
import { SidebarShell } from "@/components/SidebarShell";
import { ReferralCapture } from "@/components/ReferralCapture";
import { ConditionalShell } from "@/components/ConditionalShell";
import { clerkAppearance, clerkDeutsch } from "@/lib/clerk-stil";

const manrope = localFont({ src: "./fonts/manrope.woff2", weight: "200 800", variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: "Infinity Oikos — KI-gestützte Investmentplattform für Immobilien",
  description:
    "Off-Market-Zugang, KI-Bietlimit, faire Mietsuche und neutraler Verkaufsberater. Verkäufer und Vermieter inserieren kostenlos.",
  icons: { icon: "/brand/emblem.png", apple: "/brand/emblem.png" }
};

export const viewport: Viewport = { themeColor: "#f7f7f5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      appearance={clerkAppearance}
      localization={clerkDeutsch}
    >
      <html lang="de" className={manrope.variable}>
        <body>
          {/* Phase H7: Referral-Capture aus ?ref=... in localStorage */}
          <ReferralCapture />

          {/* Öffentliche Seiten immer ohne App-Shell, auch für eingeloggte User. */}
          <ConditionalShell
            marketingChildren={children}
            defaultChildren={
              <>
                {/* Eingeloggte User: rollenabhängige Sidebar-Shell */}
                <SignedIn>
                  <SidebarShell>{children}</SidebarShell>
                </SignedIn>

                {/* Pre-Auth: Vollbild ohne Shell */}
                <SignedOut>{children}</SignedOut>
              </>
            }
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
