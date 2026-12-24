import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Infinity Oikos: Immobilien mit Perspektive.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Vorschaubild für WhatsApp, LinkedIn und Co. */
export default async function Image() {
  const dir = process.cwd();
  const [emblem, font] = await Promise.all([
    readFile(join(dir, "public/brand/emblem-white.png")),
    readFile(join(dir, "public/fonts/manrope-500.woff")),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#171717", color: "#fff", padding: 72, fontFamily: "Manrope" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={`data:image/png;base64,${emblem.toString("base64")}`} width={56} height={58} />
          <div style={{ display: "flex", fontSize: 26, letterSpacing: 5 }}>INFINITY OIKOS</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 112, lineHeight: 1, letterSpacing: -5 }}>
          <span>Immobilien</span>
          <span>mit Perspektive.</span>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#a3a39e", borderTop: "1px solid rgba(255,255,255,.18)", paddingTop: 28 }}>
          KI-gestützte Investmentplattform für Immobilien
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Manrope", data: font, weight: 500 }] },
  );
}
