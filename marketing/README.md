# Infinity Oikos: öffentliche Website (www.infinityoikos.com)

Design: Rahki, Dezember 2026. Next.js 15, Tailwind 4, statisch vorgerendert.
Die Anwendung selbst liegt in `../frontend` und läuft auf app.infinityoikos.com.

- **Texte und Daten:** `content/`, Farben und Abstände: `app/globals.css`, Regeln: `docs/`
- **Weiterleitungen alter App-Links:** `next.config.ts` (`appPaths`). Neue Hauptpfade der App dort ergänzen.
- **Schnell-Schätzung:** `lib/tools/quickEstimate.ts`, rechnet im Browser
- **Verkaufsberater:** `lib/tools/advisorEngine.ts`, Heuristik plus KI-Bericht über api.infinityoikos.com
- **Wohnung finden:** führt mit den Filtern über die Registrierung zur Mietbörse
- **Kontakt:** `app/api/kontakt/route.ts`, Direktversand nach Eidos mit `CONTACT_WEBHOOK_URL` und `CONTACT_WEBHOOK_SECRET`
- **Fotos:** Unsplash, über die eigene Domain ausgeliefert, Nachweise in `docs/bildnachweise.md`

Deploy: Push auf `main` (Vercel-Projekt `infinityoikos-marketing`, Root Directory `marketing`).
