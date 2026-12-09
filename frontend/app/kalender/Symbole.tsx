// Symbole je Terminart (inline SVG, keine Zusatzpakete).

import type { ReactNode } from "react";
import type { Art } from "./typen";

function S({ children, gross = 16 }: { children: ReactNode; gross?: number }) {
  return (
    <svg width={gross} height={gross} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      {children}
    </svg>
  );
}

export function ArtSymbol({ art, gross }: { art: Art; gross?: number }) {
  switch (art) {
    case "VERSTEIGERUNG":
      return <S gross={gross}><path d="M14 14l6 6" /><path d="M5 13l6-6" /><path d="M9 3l8 8" /><path d="M3 21h8" /></S>;
    case "NOTAR":
      return <S gross={gross}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5" /><path d="M9 17c1.5-2 2.5-2 3.5 0s2 2 3 0" /></S>;
    case "BESICHTIGUNG":
      return <S gross={gross}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><circle cx="12" cy="14" r="2.2" /></S>;
    case "BANK":
      return <S gross={gross}><path d="M3 10l9-6 9 6" /><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" /><path d="M3 21h18" /></S>;
    case "HANDWERKER":
      return <S gross={gross}><path d="M14.7 6.3a4 4 0 00-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 005.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z" /></S>;
    default:
      return <S gross={gross}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></S>;
  }
}

export function GoogleLogo({ gross = 18 }: { gross?: number }) {
  return (
    <svg width={gross} height={gross} viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
