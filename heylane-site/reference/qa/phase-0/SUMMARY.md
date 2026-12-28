# Phase 0 · Foundation: summary

## What was built

- **Scaffold:**
  - Next.js 16.4.5 (App Router, Turbopack) with TypeScript 5.9 (strict, plus `noUncheckedIndexedAccess`).
  - Tailwind CSS 4.3 and pnpm.
  - Static export (`output: 'export'`, `trailingSlash`).
  - Scripts: `dev`, `build`, `build:customer`, `build:business`, `build:preview`, `lint` and `typecheck`.
  - `.env.example` has the audience, site URL, both form endpoints and the two app-store URLs.
- **Tokens** (`app/globals.css` `@theme`):
  - Every colour from 03-DESIGN. Default Tailwind colours are removed, so nothing else can be used.
  - Breakpoints 600/960/1180/1500, radii, one neutral float shadow and a 4 px spacing grid.
  - A responsive type scale (`text-hero`, `text-h2`, `text-statement`, `text-h3`, `text-lead`, `text-body`, `text-label`).
  - Utilities: `container-hl`, `section-pad` and `nums`.
  - Visible gold focus ring, and a reduced-motion CSS fallback.
- **Fonts:** Bricolage Grotesque (variable) and Geist 400/500/600 via `next/font/local` from `public/fonts/`.
- **Logo:** `components/brand/Logo.tsx`.
  - Ten variants generated from `brand/svg/` by `scripts/gen-logo.mjs`, with trimmed viewBoxes.
  - Sized by `height` or `capHeight`.
  - Notes, including the compact-header exception, are in `brand/README-UI.md`.
- **Motion:**
  - `lib/gsap.ts` registers ScrollTrigger, MotionPathPlugin, SplitText, Flip, CustomEase and useGSAP, and creates the `land` ease.
  - `MotionProvider` runs Lenis on the GSAP ticker (lerp 0.1, native touch) and exposes `reduced`. With reduced motion, Lenis is not started.
- **Layout components:**
  - `Header`:
    - Audience-aware nav: 80 px tall on desktop, 64 px on mobile.
    - The theme comes from ScrollTrigger `toggleClass` on any `data-header-theme="night"` element. There is no scroll polling.
    - On night it is transparent, then turns solid night once you scroll; on paper it is solid paper.
    - Below 1180 px there is a menu button that opens a sheet (Escape closes it, scroll is locked).
    - Skip link.
    - `?guides` draws the 1 px centre line.
  - `Footer` and `SiteShell`.
  - `AudienceSwitch`, which appears only in preview builds.
- **UI:** `Button` (gold / emerald / ink / outline, md 56 px / sm 46 px), `Tag` and `SectionHeading`.
- **3D shell:**
  - `GlobalCanvas` mounts nothing until a page registers a view with `<CanvasView load={() => import(...)}>`. Then it waits for `load` + `requestIdleCallback`.
  - `three` and R3F are only in that lazy chunk, so pages without 3D load no WebGL code.
  - `SceneCanvas`:
    - Fixed canvas with `frameloop="demand"` and `dpr={[1, 1.5]}`.
    - A pixel camera (fov 30, z = (h/2)/tan(fov/2)).
    - NeutralToneMapping with exposure 1.25, and redraws on scroll and resize.
  - `useAnchor(name)` caches page rects on mount, resize and ScrollTrigger refresh, and derives screen and world positions from the scroll position. It never calls `getBoundingClientRect` per frame.
- **Content:**
  - `content/categories.ts`
  - `content/plans.ts` (plans, compare rows, upgrade strip, pricing note and sample pass, checked against 01-PRODUCT)
  - `content/copy/customer-home.ts`
  - `content/copy/business-home.ts`
  - `content/navigation.ts`
  - `lib/site.ts` provides `siteHref()` for cross-site links. In preview, business pages are under `/business/`; in production builds they link to the other domain.
- **Pages:**
  - `/dev/kit` shows colours, type, buttons, tags, headings, every logo variant with its trimmed box, the content data, and a live WebGL outline tracking a DOM anchor.
  - `/` and `/business/` are placeholders with real hero copy. They exist so the header can be checked over a night hero.

## Checks

- `pnpm lint`, `pnpm typecheck` and `pnpm build` all pass.
- `/dev/kit` renders, and the WebGL outline sits on its anchor box while scrolling.
- **Logo centring** was measured in the browser:

  | Width | Header centre | Logo centre | Nav and CTA centre |
  |---|---|---|---|
  | 1440, Business lockup 191.5 × 44 | 40.00 | 39.99 | 40.00 |
  | 390, horizontal 200.6 × 31.7 | 32.00 | 32.00 | menu button 32.00 |

- There is no horizontal scroll at 390 (`scrollWidth` = 390).
- **Screenshots** in this folder:
  - `header-{customer,business}-{1440,1024,768,390}.png`, taken with `?guides`
  - `kit-1440.png` and `kit-390.png`
  - The 390 shots are captured through a 390 px iframe, because headless Chrome has a minimum window width of about 500 px.

## Decisions to review

- **Header CTA:** emerald on paper, and an outline on night sections. The hero then keeps the single gold CTA per view (03-DESIGN colour rules). The mock had a gold header CTA next to a gold hero CTA.
- **Header type:** the nav and the "For businesses" link are 15 px. This is above the 12 px label minimum; the mock used 15 px.
- **Headline tracking:** −0.025em on the hero and −0.02em on h2. Bricolage at −0.03em looked crowded at 1440.
- **Restaurants workflow:** "Answer guests in the HeyLane inbox" became "Answer guests in HeyLane Chat" to match the product name.
- **Category lines:** these use the 01-PRODUCT wording without trailing periods. Stays and Salons keep their sub-types in a separate `types` field.
- **Footer:**
  - The legal line now reads "© <year> Logisaar Technologies Pvt Ltd".
  - "Design mock · all data illustrative" became "Sample data on this site is illustrative".
- **Dev dependency:** added `cross-env` so the `build:*` scripts work on Windows. No runtime libraries were added outside the stack.
- **GSAP version:** upgraded to 3.15.1 after review (see below); CLAUDE.md updated.

## TODO(owner)

- Tax treatment for plan prices (`content/plans.ts`).
- App-store URLs (`.env.example`, `lib/site.ts`).
- Support email, phone, address and social handles (`content/navigation.ts`).

## Known gaps, carried forward

- **Icons:** `lucide-react` was approved by the owner after the phase-0 tag. It is installed and wrapped in `components/ui/Icon.tsx`.
- **Static-export prefetch 404s:**
  - Next 16 asks for `/<route>/__next.<route>.__PAGE__.txt`, but the export writes `__next.<route>/__PAGE__.txt`. Navigation still works because it falls back to a full page load.
  - Phase 4 (export and deploy) needs a post-export step or host rewrite.
  - Prefetches of `/about/`, `/privacy/` and `/terms/` also return 404 until those pages exist (phase 3).
- **Per-audience output:** the `out/customer` and `out/business` split, with business routes moved to the root, is phase 4. `/dev/kit` should be excluded from production builds then.
- **Hero 3D:** the static SVG fallback in the hero is phase 1, along with the 3D logo itself.

## Fixes from review (REVIEW.md, "Must fix before phase 1", items 1–7)

1. **3D renders on the GSAP ticker.**
   - The canvas now uses `frameloop="never"`. `TickerDriver` in `components/three/SceneCanvas.tsx` calls R3F `advance(time)` from `gsap.ticker`.
   - Lenis is added to the ticker with `prioritize`, so the page has always scrolled before the 3D draws in the same tick.
   - A frame is drawn only when needed: on Lenis `scroll`, on pointer move (fine pointers only), on resize, on a view load or prop change, while a view reports `frameControl.setAnimating(id, true)`, or when `scrollY` changed since the last tick. The last check covers native touch and reduced motion, and it is a plain read with no layout.
   - The `DemandOnScroll` window listeners are removed.
2. **`CanvasView` registers once per mount.**
   - `load` is kept in a ref; prop changes update the view in place with `sceneStore.update`, without remounting.
   - The JSDoc says loaders should be module-level constants.
3. **Mobile pin stability:**
   - `ScrollTrigger.config({ ignoreMobileResize: true })` in `lib/gsap.ts`.
   - New `h-pin` and `min-h-pin` utilities (100svh, with a 100vh fallback) for pinned sections.
   - `normalizeScroll` is not enabled. A comment notes to test it on iOS Safari only if phase 1 shows jitter.
4. **Hero headlines break by phrase.**
   - `hero.title` is now an array of lines in both copy files. `components/ui/HeadingLines.tsx` renders one unbreakable block per line, tagged `data-line` for SplitText.
   - Below 600 px the hero size is `clamp(40px, 14vw − 6px, 60px)`, so the longest line ("remembers you") always fits.
   - Measured with no overflow: 44.4 px at 360, 48.6 px at 390, 60 px from about 430 up, and 109 px at 1440.
5. **Business mobile header** shows the Business lockup at 36 px height (156.7 px wide). Measured at 360: header centre 32, logo centre 32, menu button centre 32. See `header-business-390.png`. `brand/README-UI.md` and `/dev/kit` are updated.
6. **Lag smoothing:** `MotionProvider` cleanup restores `gsap.ticker.lagSmoothing(500, 33)`.
7. **Dependencies:**
   - Every dependency is pinned to an exact version: `lucide-react` 1.70.0, `@types/*` and `cross-env`.
   - GSAP is upgraded to 3.15.1.

**Owner decision (resolved):** keep each hero phrase on one unbroken line. The mobile hero scales between 44 and 60 px (`clamp(44px, 14vw − 6px, 60px)`), for both the customer and business heroes. 03-DESIGN.md → Type now reads "Mobile: 44–60px, each phrase on one line".
