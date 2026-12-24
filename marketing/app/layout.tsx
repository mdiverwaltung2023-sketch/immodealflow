import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ReadyFlag } from "@/components/layout/ReadyFlag";
import { MotionProvider } from "@/components/layout/MotionProvider";
import { SITE_URL, company } from "@/content/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Infinity Oikos — KI-gestützte Investmentplattform für Immobilien",
    template: "%s · Infinity Oikos",
  },
  description:
    "Off-Market-Zugang, KI-Bietlimit, AGG-konforme Mietsuche und neutraler Verkaufsberater. Verkäufer und Vermieter inserieren kostenlos.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: company.brand,
    url: SITE_URL,
  },
  icons: { icon: "/brand/emblem.png" },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
  width: "device-width",
  initialScale: 1,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: company.brand,
  legalName: company.legalName,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/emblem.png`,
  email: company.emailContact,
  address: {
    "@type": "PostalAddress",
    streetAddress: company.street,
    postalCode: company.zip,
    addressLocality: company.city,
    addressCountry: "DE",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: "setTimeout(function(){if(!window.__ioReady)document.documentElement.classList.add('io-static')},4000)",
          }}
        />
        <noscript
          dangerouslySetInnerHTML={{
            __html:
              "<style>main [style*='opacity:0'],main [style*='translateY('],main [style*='clip-path']{opacity:1!important;transform:none!important;clip-path:none!important}</style>",
          }}
        />
        <ReadyFlag />
        <MotionProvider>
          <Header />
          <main id="inhalt">{children}</main>
          <Footer />
        </MotionProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </body>
    </html>
  );
}
