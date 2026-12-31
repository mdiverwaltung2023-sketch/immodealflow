import type { NextConfig } from "next";

/** Die Anwendung (Login, Dashboard, Inserate) liegt auf eigener Adresse. */
const APP = (process.env.NEXT_PUBLIC_APP_URL || "https://app.infinityoikos.com").replace(/\/+$/, "");

/**
 * Pfade der App. Alte Links auf www (QR-Code im Investor-Brief, Freigabe-Links an
 * Kaufinteressenten, Lesezeichen, Stripe- und Google-Rücksprung) gehen 1:1 samt
 * Parametern in die App. 307 erhält auch POST (Bookmarklet).
 */
const appPaths = [
  "admin", "auctions", "benachrichtigungen", "bookmarklet", "co-investments", "coins", "dashboard",
  "deal-radar", "empfangene-freigaben", "expose", "finanzierung", "freigaben", "inquiries",
  "investor-paket", "kalender", "listings", "marketplace", "me", "new", "objekt", "offmarket",
  "offmarket-fuer-eigentuemer", "onboarding", "profile", "property", "rental-marketplace", "rentals",
  "sales", "sign-in", "sign-up", "zugang",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Fotos holt der Server und liefert sie über die eigene Domain aus. Browser der
    // Besucher bauen keine Verbindung zu Unsplash auf.
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-**" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31_536_000,
  },
  async redirects() {
    return [
      // Empfehlungslinks: Werber-ID muss in der App ankommen
      { source: "/", has: [{ type: "query", key: "ref" }], destination: `${APP}/sign-up`, permanent: false },
      // Rückweg nach der Registrierung: Der Erben-Rechner steht auf der Eigentümer-Seite (?frei=1 bleibt erhalten)
      { source: "/werkzeuge/erben-rechner", destination: "/geerbtes-haus-verkaufen", permanent: false },
      ...appPaths.flatMap((p) => [
        { source: `/${p}`, destination: `${APP}/${p}`, permanent: false },
        { source: `/${p}/:path*`, destination: `${APP}/${p}/:path*`, permanent: false },
      ]),
    ];
  },
  /** Gratis-Rechner kommen aus Eidos (modules/werkzeuge), wie bei Nous und Domos. */
  async rewrites() {
    const api = "https://automatic-leadsystem-production.up.railway.app/api/v1";
    const eidos = `${api}/werkzeuge/oikos`;
    return [
      { source: "/werkzeuge", destination: eidos },
      { source: "/werkzeuge/:slug", destination: `${eidos}/:slug` },
      // Eigentuemer-Seite samt Formular (Eidos, modules/verkauf)
      { source: "/geerbtes-haus-verkaufen", destination: `${api}/verkauf` },
      { source: "/geerbtes-haus-verkaufen/danke", destination: `${api}/verkauf/danke` },
      { source: "/geerbtes-haus-verkaufen/weg/:token", destination: `${api}/verkauf/weg/:token` },
      // Versteigerungen je Stadt (Eidos, modules/versteigerung): fuenf Termine offen, Katalog nach Registrierung
      { source: "/zwangsversteigerungen", destination: `${api}/versteigerungen` },
      { source: "/zwangsversteigerungen/:stadt", destination: `${api}/versteigerungen/:stadt` },
      { source: "/zwangsversteigerungen/:stadt/katalog", destination: `${api}/versteigerungen/:stadt/katalog` },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
