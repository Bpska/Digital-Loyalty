# 03 · Design system

## Direction in one line

A warm, confident city brand. A deep "lane green" night sits against a warm paper day, with a turmeric-gold accent. The richness lives in a few product moments: the 3D logo, the phone, the passes and the chat. The surrounding chrome stays quiet.

**Character:** proud, local, generous, a little playful. The product's world is the streets, shops and regular places of Bhubaneswar.

**Signature:** the **map pin** from the logo's "a" counter. It is the one recurring motif: hero → map → finale. Don't add other mascots or motifs.

## Tokens (put these in `@theme`)

| Token | Value | Use |
|---|---|---|
| `--color-night` | `#0B3328` | Dark sections (hero, places, rides), the Pro card |
| `--color-night-2` | `#0F3E31` | Raised surfaces on night |
| `--color-emerald` | `#007F5F` | Logo green; primary buttons on light; ticks |
| `--color-emerald-deep` | `#00684E` | Hover state; emerald text on paper |
| `--color-mint` | `#DDEDE4` | Tags and soft fills |
| `--color-paper` | `#F4F3EE` | Default page background |
| `--color-card` | `#FFFFFF` | Cards and app screens |
| `--color-ink` | `#0D1714` | Primary text |
| `--color-ink-2` | `#4A5651` | Secondary text |
| `--color-ink-3` | `#77817C` | Muted text and captions |
| `--color-line` | `#DEE2DC` | Hairlines |
| `--color-gold` | `#F5B321` | The accent: pin, primary CTA on dark, "Best value" |
| `--color-gold-deep` | `#C98A00` | Gold text on light |
| `--color-sos` | `#B53832` | SOS only |

**Colour rules:**
- Gold is rare: one primary CTA per view, the pin, and Pro highlights.
- No gradients, glows or coloured shadows. Shadows are neutral and soft, and only under floating objects (phone, passes, chat window).

## Type

- **Display:** Bricolage Grotesque (variable; weights 600–700; use `opsz`). Tracking runs from −0.02em to −0.03em on large sizes. **Never tighter than −0.035em**, because letters collided in the mock.
- **Body:** Geist Sans 400/500/600.

| Role | Desktop | Mobile | Line height |
|---|---|---|---|
| Hero h1 | clamp(60px, 7.6vw, 128px) | Mobile: 44–60px, each phrase on one line | 0.92 |
| Section h2 | clamp(40px, 5.2vw, 84px) | 36–44px | 0.98 |
| Statement text (manifesto) | clamp(32px, 4.2vw, 68px) | 30px | 1.1 |
| h3 | 24–32px | 21–24px | 1.15 |
| Lead | 20px | 18px | 1.55 |
| Body | 17px | 16px | 1.6 |
| Label / caption | 13–14px | 13px | 1.4 |

- Sentence case everywhere. No uppercase tracked labels. No italics for emphasis.
- Hierarchy comes from size and colour, not heavy weights.
- Numbers use `tabular-nums`. Rupee format is `₹12,000`.

## Layout

- Container: `min(1320px, 100% − 80px)` on desktop; 20px gutters on mobile.
- 4px spacing grid.
- Section padding is 140–160px on desktop and 96px on mobile. Avoid dead bands: each first screen is composed as a whole.
- Breakpoints: 600 / 960 / 1180 / 1500. Below 960, layouts stack in reading order and the dense UI simplifies (fewer rows) rather than shrinking.
- Radii: controls 12–14, cards 24–32, phone 62, pills 999. Nested radius = outer − padding.

## Logo usage in the UI (fixes the business-header bug)

The brand SVGs include **clear-space padding** in their `viewBox`. That padding made the Business lockup too tall and pushed it off-centre in the header.

- Create `components/brand/Logo.tsx` with variants: `wordmark`, `wordmark-reverse`, `business`, `business-reverse`, `symbol`, `symbol-reverse`.
- Each variant uses a **trimmed viewBox** for UI placement. Compute it from `brand/source/geometry.json` → visible bounds:
  - Wordmark visible bounds: `[0.1268, −0.1329, 1175.0735, 244.0221]`.
  - For the Business lockup, use the lockup bounds from geometry, or measure the paths with `getBBox()` once and hard-code the result.
- Size logos by **visible height**, not width:
  - Header wordmark: 30–34px visible cap height on desktop, 26px on mobile.
  - Header Business lockup: total visible height 44px on desktop, centred on the header's vertical axis.
  - On mobile, the header shows the **symbol and wordmark** (horizontal). The full Business lockup appears in the business hero and footer.
- Keep the guide minimums where practical. Header use below 240px wide is a documented exception for compact headers: note it in `brand/README-UI.md`.
- The header is 80px on desktop and 64px on mobile. The logo and nav share one vertical centre line; check it with a 1px guide in dev.

## Components to build once

- `Header` (transparent on night → solid paper; audience-aware nav)
- `Footer`
- `Button` (gold / emerald / ink / outline)
- `Tag`
- `SectionHeading`
- `Phone` (390×800 design, scaled to fit)
- App screens: `MapScreen`, `PlaceScreen`, `PassScreen`
- `PassCard` (variants: café / salon / stay)
- `ChatWindow`
- `PlanCard`
- `CompareTable`
- `IndustryTabs`
- `PassBuilder`
- `StatementText` (scroll-lit words)
- `CategoryList` (hover-reveal photo on desktop; scroll-active rows on mobile)
- `RolloutSteps`
- `EarlyAccessForm`

## Visual quality bar (the owner's main complaint)

The owner rejected the mock's code-drawn SVGs as "AI-looking". Replace them as follows:

| Mock asset | Problem | Replacement |
|---|---|---|
| Phone map (hand-drawn streets) | Toy-like | A **real Bhubaneswar street map** rendered in a custom HeyLane map style. Export a static image from OpenStreetMap data with MapLibre, or use the ChatGPT prompt in `06`. OSM data requires the attribution "© OpenStreetMap contributors". |
| Rides route map | Generic grid | Same real-map approach. Draw the route on top as an SVG path for animation. |
| Konark wheel | Clip-art | A precise geometric SVG built from the wheel's real proportions (`components/art/KonarkWheel.tsx`, owner decision after phase 1). |
| Pass cards | Flat; the sheen read as cheap | Real material: an SVG enamel grain (`components/art/EnamelTexture.tsx`), an embossed symbol, and a printed micro-pattern of the lane ribbon at 4% opacity. No moving sheen gradient. |
| "4.3 ★" card | Fine. Keep it typographic | — |
| Icons | Mixed | Use one set, `lucide-react`, at 1.5 stroke and 18/20px |
| Category photos | AI look | Regenerate with the documentary prompts in `06`. Grade them consistently with a slight warm tone and real grain. |

**General rules:**
- No decorative blobs, orbs, confetti, sparkles or glassmorphism.
- No emoji in the UI.
- Every illustration must show something true about the product.
- App UI mockups must look like a real, shipped app: real spacing, iOS-like system type sizes and believable data.
- Before calling any section done, put the same screen next to a product name swap. If it still fits another brand, push the design further.
