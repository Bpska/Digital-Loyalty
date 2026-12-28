# Phase 1 summary: customer homepage

Tag: `phase-1-done` (moved to include the review fixes). The fixes alone are `707b797..phase-1-done`; the whole phase is `3bf576a..phase-1-done`.

## Review fixes (`REVIEW.md` items 1–10)

| # | Fix | Where |
|---|---|---|
| 1 | **Ribbon exit.** Porcelain is opaque and never fades. The ribbon leaves with the 0.6× parallax and a 1 → 0.9 scale-down, clipped by a three.js clip plane at the hero's bottom edge. On mobile the clip is 8px above the hero copy, so the ribbon slides behind it rather than over the headline. The header is fully opaque once scrolled (paper and night tokens, no alpha). No canvas-level fade: the canvas also carries the pin. | `HeroSymbol.tsx`, `globals.css` |
| 2 | **Pin reads in flight.** The one y-turn happens at 20–45% of travel (`power2.inOut`), then the pin holds at 0° with only the 10° bank. Minimum on-screen height while travelling is 56px desktop and 44px mobile. A rim light from behind-left (`#fff6e6`, 2.6) catches the bevel. | `HeroSymbol.tsx` |
| 3 | **Path out of the text.** A cubic bezier stays inside its control points' hull, so bounding c1, c2 and p3 bounds the whole path. Desktop: x ≥ text column right edge + 24px + half the pin. The text column is measured on refresh from `[data-flight-avoid]` (manifesto statement block, product copy). Mobile: x ≥ 78% of the width, pushed further right if the product title's actual line ends (Range rects) need it. The move onto the café happens inside the final 160px drop. | `HeroSymbol.tsx`, `HowItWorks.tsx` (`measure`), `Manifesto.tsx` |
| 4 | **Landing proof.** `pnpm qa:phase1` now ends with `land-{1440,390}-{0.2,0.5,1.0}s.png`: a 1.4s approach scroll into the pinned section, then captures timed from its end. It also logs the label's box against the phone screen. | `scripts/qa-phase1.mjs` |
| 5 | **Landing label.** Placement is measured on refresh and font load. It prefers left when the anchor is in the right 45% of the map, and wraps at 150px max (balanced). It stays 8px inside the screen and also avoids the other map labels and the walking route. For this map, left would cover the Salon bubble and the route, so it lands right of the pin with 8px to the screen edge (QA log: `insideRight: 8`). | `phone/screens.tsx` → `CafeMarker` |
| 6 | **Ride route.** Anchors snap to, and the route runs on, arterial roads only. The search penalises turns (`turnCost × (1 − cos θ)` over directed edges), Douglas–Peucker runs at 6px and the joins are rounded (quadratic, r 18px). Result: Nandankanan Road north, one rounded turn, then east. **Deviation:** tertiary is included, because in this frame only Nandankanan Road is primary/secondary; the east–west road is tertiary in OSM. | `scripts/render-maps.mjs`, `content/maps.ts`, `bhubaneswar-dark.png` |
| 7 | **Made in Bhubaneswar.** A large outlined "Bhubaneswar" spans the column (17.4cqi), as an emerald 1.5px outline on paper. The outline is drawn as a 3px stroke under a paper fill (`paint-order`), so the variable font's overlapping contours don't show. A ±12% parallax is scrubbed. The rollout line draws Now → Odisha → states, scrubbed with `clip-path` so the planned dashes don't squash, and each step brightens as it's reached. The wheel replaces the word when `konark-wheel.png` exists. Reduced motion shows everything drawn. | `Local.tsx`, `RolloutSteps.tsx`, `home.css` |
| 8 | **Vibes footnote.** 48px under the cards, centred, with the Illustrative tag under it. | `Vibes.tsx` |
| 9 | **Passes tilt.** The rect is cached on `pointerenter` and resize, in page coordinates, so scrolling while hovering doesn't skew it. Nothing is read per move. | `Passes.tsx` |
| 10 | **Phone chips.** The row fades out over the last 24px (`mask-image`) instead of cutting "Gr…". | `phone/screens.tsx` |

**Landing frames.** Impact is at about 0.29s and the label pops in about 150ms later (`04-MOTION.md`). So `land-*-0.2s` shows the pin mid-drop, by design. `0.5s` and `1.0s` show it seated with the label visible at both sizes.

**QA tooling.** `QA_ONLY=<parts>` runs now merge into `qa-report.json` instead of overwriting it.

## What was built

All ten sections from `02-COPY.md`, in order, on `app/page.tsx`:

| # | Section | Component | Motion |
|---|---|---|---|
| 1 | Hero, "Your city remembers you" | `sections/customer/Hero.tsx` | CSS line rise (expo.out, 0.12s stagger) and header slide-in, so no JavaScript is needed for LCP. 3D symbol loads lazily after the text, with a flat reverse-symbol fallback |
| 2 | Manifesto | `Manifesto.tsx` + `motion/StatementText.tsx` | SplitText words go from 18% to 100%, scrubbed |
| 3 | "One app for every place you love" | `HowItWorks.tsx`, `phone/*` | Pinned for 3 × 100vh, label snapping, time-based screen changes (0.45s), pass activation; owns the pin flight |
| 4 | "Seven kinds of places. One app" | `Places.tsx` + `CategoryList.tsx` | Desktop: a cursor photo with `quickTo` (0.5s). Touch: the row at the centre turns gold and its photo grows |
| 5 | Lane Vibes | `Vibes.tsx` | The stars card dims to 60% while the friends card rises; avatars pop in |
| 6 | Passes | `Passes.tsx` + `pass/PassCard.tsx` | Fan-out, scrubbed; pointer tilt up to 8°; no sheen |
| 7 | Rides (coming soon) | `Rides.tsx` | Real dark map; the route along real roads draws scrubbed; the vehicle follows with MotionPathPlugin `autoRotate` |
| 8 | "Made in Bhubaneswar. Starting here" | `Local.tsx` + `RolloutSteps.tsx` | Outlined city name (slight parallax) and the rollout line drawing, scrubbed. Typography only until the Konark wheel exists |
| 9 | Finale and early access | `Finale.tsx` + `forms/EarlyAccessForm.tsx` | Wordmark letters rise in order (45ms stagger) |
| 10 | Footer | existing `Footer` | — |

### Pin flight (`docs/04-MOTION.md`)

- **State lives outside React.** `components/three/flight.ts` holds plain numbers. The DOM side (`HowItWorks.tsx`) owns every trigger and timeline; the 3D view (`three/views/HeroSymbol.tsx`) only reads those numbers in its frame. That frame runs on the GSAP ticker after Lenis, so the 3D and the DOM move in the same tick.
- **Geometry.** The ribbon and pin are extruded from the exact brand paths. These are generated into `three/symbol-paths.ts` from `brand/source/letterforms-and-symbol.json`.
  - Bevel size is 0.5 × bevel thickness.
  - The geometry is rotated, not negatively scaled, so face winding stays correct.
  - Materials are porcelain `#F7F3EA` (roughness 0.38) and gold `#F5B321` (roughness 0.3), with neutral tone mapping at exposure 1.25.
- **Ribbon.** It stays a constant size: 38% of the width on desktop, 72% on mobile, capped at 560px and by the stage height.
  - It moves up at 0.6× scroll speed, turns at most 25° and scales 1 → 0.9 as the hero leaves. It never fades: it is clipped at the hero's edge (review item 1).
  - It floats ±6px over 4s and tilts up to 10° with the pointer (desktop only).
  - It follows the **real** scroll position. An earlier build tied it to the smoothed flight progress, which left the ribbon drawn over later sections during fast jumps. That is fixed.
- **Lift (0–20%).** The pin rises 80px towards the camera and turns to face the viewer, while staying attached to the knockout. It then blends into the precomputed path start.
- **Travel (20–90%).** One screen-space cubic bezier. Its control points are recomputed only on refresh and resize. Scale interpolates with power2.inOut, with a floor of 56px (desktop) or 44px (mobile) of on-screen height. The pin makes its one y-turn at 20–45% of travel, then stays front-facing with a 10° bank along the tangent. The path stays out of the text (review item 3). Scrub is 1.2.
- **Land.** Time-based, 0.7s, triggered when the product section pins.
  - It attaches to the live anchor, then drops 160px → 0 with the `land` ease.
  - Squash and stretch on impact: 1 → 0.86 → 1.04 → 1.
  - The contact shadow grows from 0 to 1. The label pops in about 150ms after impact.
  - Scrolling back reverses it in 0.35s.
  - It has its own trigger 2px before the pin starts. Snapping exactly onto the first label (progress 0) counts as "not entered" in ScrollTrigger and would otherwise reverse the landing.
- **Parked.** While pinned, the pin follows the map anchor with no lag. The anchor's offset from the section is measured on refresh only.
- **Exit.** On screen 2 the 3D pin scales to 0 over 0.3s and the 2D map pin pops in. Going back to screen 1 reverses this.
- **Reduced motion.** No flight and no pinning. The symbol is static, the gold pin is already on the map, and the steps become buttons that switch screens.

### Maps (owner decision: MapLibre, dev-only)

- `scripts/render-maps.mjs` (`pnpm maps`) renders OpenFreeMap vector tiles (OSM data) with `maplibre-gl` in the installed Chrome, through `playwright-core`. Both are devDependencies only; no browser is downloaded.
- It outputs `public/images/maps/patia-light.png` (Patia / KIIT Road, zoom 15, phone map area at 3×) and `bhubaneswar-dark.png` (Rides, zoom 14, at 2×).
- `content/maps.ts` holds the anchors and routes. Anchors are snapped to real road nodes. The walking route (phone) and the ride route are shortest paths along real roads, from the rendered road graph.
- The site ships only the PNGs and `content/maps.ts`. No map library is in the bundle.
- "© OpenStreetMap contributors · OpenFreeMap" appears under both map visuals (`ui/MapCredit.tsx`).
- `CLAUDE.md` (stack, dev-only) and `docs/06-ASSET-PROMPTS.md` (what was rendered) are updated.

### New shared components

- `phone/Phone.tsx`: a 390×800 phone scaled to contain its box, plus `StatusBar`.
- `phone/screens.tsx`: `MapScreen`, `PlaceScreen`, `PassScreen`, and `CafeMarker` (the 3D anchor).
- `pass/PassCard.tsx`: café, salon and stay variants.
- `motion/StatementText.tsx` and `motion/RefreshTriggers.tsx`.
- `ui/Img.tsx`, `ui/MapCredit.tsx` and `ui/Avatar.tsx`.
- `forms/EarlyAccessForm.tsx`.
- `HeadingLines` gained a `mask` mode.

## Checks

| Check | Result |
|---|---|
| `pnpm lint && pnpm typecheck && pnpm build` | Pass |
| QA screenshots at 390 and 1440, every section (including all 3 product states) | `reference/qa/phase-1/NN-*.png` |
| 15-second pin-flight recordings, desktop and mobile | `pin-flight-desktop.webp`, `pin-flight-mobile.webp` (animated WebP, 25 fps, real speed) |
| Reduced motion | Complete: 0 pinned sections at 1440 and 390, pin on the map, steps clickable (`reduced-*.png`) |
| No horizontal scroll at 360px | Pass: scrollWidth 360, no unclipped offenders |
| Frame times through the flight (headless Chrome, software WebGL) | Desktop: avg 6.95ms, p95 7.0ms, 0 frames over 33ms. Mobile at 4× CPU throttle: avg 8.47ms, p95 14ms, 0 of 709 frames over 33ms |
| Landing frames, 390 and 1440 | `land-*-{0.2,0.5,1.0}s.png`; label opacity 1 and 8px inside the screen at both sizes |

**Frame-time caveat.** These numbers come from headless Chrome with SwiftShader and no vsync. They show there is no per-frame layout work or long tasks; they are not a real-device measurement. "60fps on a throttled mobile profile" is still not proven on a real phone: p95 at 4× throttle is now 14ms in this headless run. A check on a real mid-range Android is still needed.

**Recording format.** The recordings are animated WebP, not MP4. Playwright's own video capture needs an ffmpeg download, so frames come from the CDP screencast and are assembled by `scripts/frames-to-webp.py` (Pillow).

**How to re-run QA.**

1. Build the QA export: `NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build`.
2. Serve `.next-qa/` (`.claude/launch.json` → `static-qa`, port 4174).
3. Run `pnpm qa:phase1`.

`NEXT_PUBLIC_QA=1` exposes `window.__lenis` and `window.ScrollTrigger` for the script. Development builds always expose them; production builds don't.

## Deviations (and why)

- **Hero headline is white, not gold.** `03-DESIGN.md` limits gold to one CTA per view, the pin and Pro highlights. The 3D gold pin is the accent.
- **Hero h1 on desktop** is also capped at 14.2cqi of its column (`--fs-hero`), so "remembers you" never runs into the 3D symbol. The stage column is exactly ribbon-wide.
- **Product title on mobile** is 36px in the pinned layout. This is the bottom of the 36–44px range, chosen so heading, phone and caption fit on one screen.
- **Map labels** use Noto Sans from OpenFreeMap's glyphs, not Geist: Geist isn't available as map glyphs. Size and colour follow `06`.
- **Phone map size** is the phone's map area at 3× (1086×1812), not 1600×2000, so it isn't scaled down 4×.
- **Reflections** use three's `RoomEnvironment` instead of drei `<Environment preset="studio">`, which fetches an HDR from a CDN at runtime.
- **Contact shadow** is a DOM ellipse under the map anchor, not drei `ContactShadows`. It is cheaper and lives in the same plane as the map.
- **The approved mock's stay pass colour** (`#EAD7A9`) isn't a token, so the stay card uses mint.
- **Places rows aren't links yet.** `/discover/<slug>/` pages arrive in phase 3.

## TODO(owner)

- Real category photos (`cafes.jpg` … `salons-unisex.jpg`) and `salons-men.jpg`. The mock-v3 placeholders are in `public/images/placeholders/` and are the photos the owner called AI-looking.
- `pass-enamel.png` texture (slot: `.pass-material`).
- `konark-wheel.png` engraving. Until it arrives, "Made in Bhubaneswar" is typography only.
- Early-access endpoint (`NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT`), approval of the "Get early access" hook, and the confirmation and error wording (`content/copy/customer-home.ts`).
- Still open from phase 0: GST treatment, app-store links, support contacts and social handles.

## Known gaps

- **Placeholder photo weight.** Each placeholder is about 150 KB at 1200×900 and is used even for 56px thumbnails. AVIF/WebP size sets are phase 4.
- **Prefetch 404s.** The static export still 404s on `__next.*.txt` prefetches for `/business/` and `/dev/kit/` (deferred to phase 4 in the phase 0 review).
- **Pass screen whitespace.** On desktop there is empty space between the fine print and the "Use 1,000 points" button. It is true to real wallet apps, but the reviewer may want it filled.
- **Ride route length.** The arterial-only route is short (two roads, one turn) because the frame has few arterials. Widening the map frame or zoom would give a longer ride if the owner wants it.
- **Pin over the hero lead during lift (mobile).** For the first 20% of the flight the pin is attached to the knockout at about 77% of the width, so it briefly passes the right end of the hero lead's lines. It is in the gutter the review set; the manifesto and product title stay clear.
- **iOS Safari.** Pin jitter is untested; there is no iOS device here. `normalizeScroll` stays off as instructed.
- **Real-device performance.** Not measured (see the frame-time caveat).
