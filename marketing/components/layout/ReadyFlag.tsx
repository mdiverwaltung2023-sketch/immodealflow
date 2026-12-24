"use client";

import { useEffect } from "react";

/** Meldet, dass die Seite lebt. Bleibt die Meldung aus, macht app/layout.tsx alle Inhalte sichtbar. */
export function ReadyFlag() {
  useEffect(() => {
    (window as unknown as { __ioReady?: boolean }).__ioReady = true;
    document.documentElement.classList.remove("io-static");
  }, []);
  return null;
}
