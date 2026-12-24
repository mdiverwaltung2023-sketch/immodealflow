# InfinityOikos — Spacing System

> **Principle:** All existing and future InfinityOikos sections must follow a consistent responsive spacing system. Designs must remain compact, minimal and breathable, with balanced spacing between content groups. Avoid both excessive whitespace and overcrowding.

Every new or changed section must follow this document. Reuse the tokens below; do not add competing spacing systems or one-off section paddings.

## Breakpoints

| Name    | Width          | Notes                                  |
|---------|----------------|----------------------------------------|
| Mobile  | < 768px        | default (no prefix)                    |
| Tablet  | 768 – 1199px   | `md:`                                  |
| Desktop | ≥ 1200px       | tokens switch at 1200px (`min-[75rem]:`) |

## Tokens (`app/globals.css`)

| Token            | Desktop | Tablet | Mobile | Use |
|------------------|--------:|-------:|-------:|-----|
| `--section-gap`  | 96px    | 72px   | 56px   | Total visible space between the content of two adjacent sections |
| `--section-y`    | 48px    | 36px   | 28px   | Half of the gap — the padding `.section` applies top and bottom |
| `--label-gap`    | 20px    | 16px   | 12px   | Section label (eyebrow) → headline |
| `--heading-gap`  | 40px    | 32px   | 24px   | Heading group (label + headline + intro) → main content |
| `--gutter`       | 72px    | 36px   | 20px   | Horizontal container padding (`.container-site`, max 1440px) |

Tailwind usage: `pt-[var(--section-y)]`, `pb-[var(--section-gap)]`, `mb-[var(--label-gap)]`, `mt-[var(--heading-gap)]`.

## Reference values (component level)

| Element | Desktop | Tablet | Mobile |
|---|---:|---:|---:|
| Headline → supporting text (stacked) | 20px | 16px | 16px |
| Between major columns | 48px | 32px | 24px |
| Between cards | 24px | 20px | 16px |
| Internal card padding | 32px | 24px | 20px |
| Between related elements | 16px | 16px | 12px |
| Between text and CTA | 24px | 24px | 20px |

These set the standard rhythm; they are not applied mechanically. Compact navigation, form controls, timelines, connected interactive panels and full-bleed images may deviate when their purpose requires it.

## Section-to-section rules

1. **The gap is shared, never doubled.** A standard section uses `.section` (= `--section-y` top and bottom). Two adjacent `.section`s produce exactly one `--section-gap`.
2. **Background changes** (canvas ↔ stone ↔ night): both sides keep `--section-y`, so the band edge sits in the middle of the gap and neither side looks compressed.
3. **Neighbour without padding** (e.g. the closing banners have no top padding, the footer has no outer margin): the section facing it takes the full gap — `pb-[var(--section-gap)]`.
4. **Compact heroes** keep their approved small bottom padding; the next section takes the remainder — `pt-[calc(var(--section-gap)-<hero padding>)]`.
5. **Measure content to content** (visible text/image edges), not padding to padding. If a component ends with built-in space, compensate on the neighbour (documented in a code comment), never with negative margins.
6. No fixed or viewport heights for spacing; no padding added "just in case".

## Verification

Measure at 1920×900, 1600×750, 1440×750, 1366×700, 1280×650, 1024, 768, 390 and 375px wide. Every content-to-content gap between sections must be 96 / 72 / 56px (±2px), with no horizontal overflow and no new console or hydration errors.

## Intentional exceptions (Dec 2026)

- **Heroes** (homepage, Investor Club, Verkaufen, Mieten, Kontakt, legal pages): approved compact top spacing below the header and approved label spacing are kept.
- **Sign-up**: separate full-height layout without the site footer; unchanged.
- **Closing banners**: the homepage banner has no top padding (the FAQ above supplies the full gap); the Investor Club banner uses `--section-y` on top because the FAQ above it is a stone band. Both keep the full gap to the footer.
- **Labels inside cards, forms and panels** (e.g. "Investor Club" in the pricing panel, "KI-Analyse" in the advisor card) follow component spacing, not `--label-gap`.
- **Interactive panels, card grids, FAQ panels and the timeline** keep their approved internal spacing and proportions.
