# InfinityOikos — Typography System

> **Principle:** Only hero headlines should use oversized display typography. All subsequent section headings must follow a consistent, restrained and responsive typography hierarchy that supports compactness, readability and visual breathing room.

Every new or changed section must follow this document together with `docs/spacing-system.md`. Font family: Manrope throughout. Colours and weights stay as defined in `app/globals.css`.

## Hierarchy

| Level | Token / utility | Mobile (375–390) | Tablet (768) | Desktop (1440) | Max | Use |
|---|---|---:|---:|---:|---:|---|
| Hero headline | page-specific (`text-display`, hero clamps) | — | — | — | — | **Heroes only** (h1 of each page). Approved sizes, unchanged. |
| Section heading | `text-section` | 28px | ~32px | **46px** | 46px (fixed from 1200px) | Every non-hero h2, **including closing CTA banners** |
| Card / panel heading | `text-h3` | 20px | ~21px | ~25px | 26px | Card, panel, tool-card, gallery-detail and FAQ-question headings |
| Subheading / lead | `text-lead` or 18–20px | 17–18px | 18–19px | 20px | 20px | Supporting statement under a heading |
| Body | `text-body` | 15px | 15–16px | 16–17px | 17px | Running text |
| Section label | `.eyebrow` (`text-label`) | 12px | 12px | 12px | — | "01 — PFADE" labels |

Tokens (`app/globals.css`, `@theme`):

```css
--text-section: clamp(1.75rem, 1.35rem + 1.3vw, 2.75rem);  /* < 1200px; line-height 1.1, tracking -0.035em */
@media (min-width: 1200px) { :root { --text-section: 2.875rem; } }  /* desktop: exactly 46px */
--text-h3:      clamp(1.25rem, 1.1rem + 0.5vw, 1.625rem);  /* line-height 1.2, tracking -0.02em */
```

Measured values: 28px @375/390 · 31.6px @768 · 34.9px @1024 · **46px at every desktop width ≥ 1200px** (approved Dec 2026; matches the "0 Sales-Pitch" figure on /verkaufen). Tablet and mobile sizes are fluid and unchanged.

## Rules

1. **Heroes are the only display-sized text.** Never reuse a hero clamp or `text-display` for a section heading.
2. **One section-heading size.** Use `text-section` (via `SectionHeading`, or directly on custom headings). Do not add one-off `text-[clamp(...)]` sizes for h2s.
3. **Closing CTAs are section headings.** Banner and split CTA headlines use `text-section`, never hero sizes.
4. **No forced line breaks in non-hero headings.** Pass phrases as an array to `SectionHeading` / `RevealHeadline flow`; they render as inline masked phrases that wrap naturally (`text-balance`). Hero headlines may keep their approved line breaks.
5. **Card headings stay within 20–26px** (`text-h3`). They must remain clearly smaller than the section heading above them.
6. **Do not shrink readable text** (body, labels, inputs, navigation, legal text) to gain compactness.
7. Data figures (prices, statistics, step numerals) are design elements, not headings; they are sized per component and should not be larger than they need to be.

## Exceptions (Dec 2026)

- **Legal pages and 404**: their page titles (h1, `text-h2` token) are the page's hero and keep their approved size; legal h2s stay at 19px.
- **Sign-up page**: approved standalone typography, unchanged.
- **Footer**: the large wordmark is a brand element, unchanged.
- **Kontakt**: the "Lassen Sie uns sprechen." h1 is the page hero.

## Verification

Check at 1920×900, 1440×750, 1280×650, 1024, 768, 390 and 375px wide: hero h1s unchanged, every non-hero h2 uses `text-section`, card headings ≤ 26px, no clipped text or horizontal overflow, no awkward single-word lines, no new console or hydration errors.
