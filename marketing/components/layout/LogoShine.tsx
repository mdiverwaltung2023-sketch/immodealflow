import type { CSSProperties } from "react";

/**
 * Header-only "signature diagonal silver shine" over the existing logo (opt-in via <Logo shine />).
 *
 * The logo itself is untouched: this is an aria-hidden, pointer-events-none overlay with two layers
 * that share one gradient box (the whole logo link), so a single diagonal band travels continuously:
 *   · emblem layer   — masked by the original emblem PNG (alpha), so light only lands on the emblem
 *   · wordmark layer — an invisible copy of the INFINITY OIKOS text with background-clip: text
 *
 * Timing (pure CSS, no JavaScript): 500ms initial delay, then an endless 3.2s cycle —
 * 1.2s shine (0 → 37.5%) followed by a 2s pause (37.5 → 100%). During the pause the band rests just
 * outside the logo, and the jump back to the start happens while it is out of view, so every cycle
 * begins and ends on the exact original logo. Hover does not affect it. Reduced motion: overlay not
 * rendered (display: none).
 */
const css = `
@keyframes io-logo-shine {
  0% { background-position: 100% 0; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  37.5% { background-position: 0% 0; }
  100% { background-position: 0% 0; }
}
.io-logo-shine-layer {
  background-image: linear-gradient(110deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0) 44%, rgba(222,225,230,0.5) 47.5%, rgba(255,255,255,0.92) 50%, rgba(222,225,230,0.5) 52.5%, rgba(255,255,255,0) 56%, rgba(255,255,255,0) 100%);
  background-size: 250% 100%; /* band travels from just left of the emblem to just past the wordmark */
  background-repeat: no-repeat;
  background-position: 100% 0;
  animation: io-logo-shine 3200ms linear 500ms infinite both;
}
.io-logo-shine-text { color: transparent; -webkit-background-clip: text; background-clip: text; }
@media (prefers-reduced-motion: reduce) { .io-logo-shine { display: none; } }
`;

const emblemMask: CSSProperties = {
  WebkitMaskImage: "url(/brand/emblem.png)",
  maskImage: "url(/brand/emblem.png)",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
  WebkitMaskPosition: "left center",
  maskPosition: "left center",
  WebkitMaskSize: "28px 28px", // = the rendered emblem (size-7)
  maskSize: "28px 28px",
};

export function LogoShine() {
  return (
    <span aria-hidden className="io-logo-shine pointer-events-none absolute inset-0">
      <style>{css}</style>
      <span className="io-logo-shine-layer absolute inset-0" style={emblemMask} />
      {/* Same layout and type as the Logo wordmark, so the clipped glyphs sit exactly on top */}
      <span className="io-logo-shine-layer io-logo-shine-text absolute inset-0 flex items-center gap-2.5">
        <span className="size-7 shrink-0" />
        <span className="flex flex-col text-[0.8125rem] font-bold uppercase leading-[1.02] tracking-[0.16em]">
          <span>Infinity</span>
          <span className="font-medium">Oikos</span>
        </span>
      </span>
    </span>
  );
}
