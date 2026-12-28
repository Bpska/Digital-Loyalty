# Phase 2 summary: business homepage

Tag: `phase-2-done`. Diff to review: `git diff phase-1-done phase-2-done`.

## Carry-overs from the phase-1 re-review

| Item | What changed |
|---|---|
| **Header theme switch** | Instant now. The bar, both logo layers and the header CTA have no colour or opacity transition (`app/globals.css` → header themes, `.header-cta`), so night → paper happens in a single frame. The CTA keeps only its press scale. QA reads `transition: all 0s` on the bar and logos (`qa-report.json` → `header`). Frames: `header-a-night-1440.png`, `header-b-paper-1440.png`. |
| **`components/art/KonarkWheel.tsx`** | A geometric SVG computed from the wheel's proportions. It has 8 broad spokes that flare into the rim, each with a carved 8-petal medallion at mid-span, and 8 slender spokes, each with three beads. The rim has a moulding, a 96-bead course, an inner band and a boss where each broad spoke meets it. The hub has a 36-bead collar, a 12-petal boss and the emerald axle cap. It uses 1.5-unit ink strokes in a 520-unit drawing on paper. In the Local section it sits next to the outlined word on desktop and below it on mobile, and turns with scroll (scrubbed, 90° in total). That stays under the 120° cap, and 90 is a multiple of the 45° symmetry, so it ends looking as it started. With reduced motion the wheel is still. Close-ups: `c-konark-wheel-1440.png` and `c-konark-wheel-390.png`. |
| **`components/art/EnamelTexture.tsx`** | An `feTurbulence` grain plus the lane ribbon (the official `upper-ribbon` path from the symbol) printed at 4% opacity. Both are in one SVG data-URI tile, so the browser rasterises it once, and fanning or tilting never re-runs the filter. Every `PassCard` uses it: the customer fan, the phone pass screen, the business builder and the Connect card. The old CSS `::before` tile is removed. There is no moving sheen. Close-up: `c-pass-enamel-1440.png`. |
| Outlined "Bhubaneswar" | Now 16.9cqi (was 17.4). At 390 the final "r" had touched the right edge (visible in phase-1 `08-local-390.png`). |

## Business homepage (`/business/` in preview builds)

Sections are in the `02-COPY.md` order: Hero → Question → Industries → Builder → HeyLane Chat → Connect → Plans → Founding → Footer. All copy comes from `content/copy/business-home.ts`, `content/plans.ts` and `content/categories.ts`.

New shared components (from the list in `03-DESIGN.md`):
- `components/business/Dashboard.tsx`: the tablet dashboard. Labelled "Illustrative data" and "Sample".
- `components/business/IndustryTabs.tsx`: WAI-ARIA tabs (arrows, Home, End). All seven panels are in the HTML.
- `components/pass/PassBuilder.tsx`: native radio groups as segmented controls, with a live `PassCard` preview (`aria-live`).
- `components/chat/ChatWindow.tsx`: HeyLane Chat on Lane Pro, labelled "Illustrative".
- `components/pricing/PlanCard.tsx` and `CompareTable.tsx`.
- `components/ui/Tick.tsx`: included / not-included marks with screen-reader labels.

Motion (`04-MOTION.md`):
- The hero lines rise in CSS. The dashboard rises after them, its chart reveals left to right and its rows rise in (all CSS, so the hero never waits for JS).
- The question words go 18% → 100%, scrubbed (reuses `StatementText`).
- Changing tab makes the panel rise.
- Changing a builder option turns the card 0.6s with `expo.out`. The card rests at an angle and flattens on hover or focus.
- Chat messages arrive in order and the visit count tweens 0 → 12 in a fixed two-digit, tabular-width box.
- The plan cards rise in, the "Best value" badge drops in last and the upgrade strip slides in.
- With reduced motion, everything renders in its final state (`reduced-*.png`).

## Checks

- `pnpm lint && pnpm typecheck && pnpm build`: pass.
- `pnpm qa:phase2` (new: `scripts/qa-phase2.mjs`, run against the QA build on :4174). Results in `qa-report.json`:
  - **Pricing matches `01-PRODUCT.md`** at 390 and 1440:
    - ₹8,500 / ₹10,899 / ₹12,000 / Let's talk, with about ₹23 / ₹30 / ₹33 a day. No mismatches.
    - "Best value", "Only ₹1,101 more than Growth" and the upgrade strip are present.
    - No "most popular" and no strikethrough elements.
    - The 5×, 4× and 3× tags stay on the item's wrapping line (no-break space).
    - The tax and add-on note is under the table.
  - **Pro first on mobile:** the visual order at 390 is Lane Pro, Base, Growth, Custom (`07-plans-pro-first-390.png`). Below 1180px Pro comes first in the 2-column grid too. On mobile the comparison table also puts the Lane Pro column first (`07-plans-c-compare-390.png`).
  - **Tabs:** ArrowRight ×2 selects and focuses "Stays" and shows "Hotels · Guest houses · Homestays". Salons shows "Men's · Women's · Unisex".
  - **Builder:** picking Free dessert, None, 2,000 and 3 mo updates the pass to "Member pass · 3 months / A free dessert every visit / No minimum bill / 2,000 pts" (`04-builder-changed-1440.png`).
  - **360px overflow:** scrollWidth is 360 = clientWidth. This found and fixed a real bug: the sr-only labels in the comparison table were absolutely positioned outside a non-positioned scroller and widened the page to 566px. The wrapper is now `relative`. The one listed "offender" was the upgrade strip at its pre-animation `x: -40`; the Plans section now clips it.
  - **Wheel:** 0° when it enters, about 63–66° when it reaches the top of the viewport, with 90° at the end of its range.
- Screenshots: every business section at 1440 and 390, the reduced-motion set, and the customer Local and Passes carry-overs (`c-*.png`).
- Accessibility:
  - Body text is at least 16px. App-UI labels are 12–14px.
  - Every control is at least 44px: tabs 46, segments 44, buttons 46/56.
  - Focus is visible (the gold outline, including on segments via `:has(:focus-visible)`).
  - The chat comparison is a real table with row headers.
- Audit against `03-DESIGN.md`:
  - Only token colours are used. The flat 8% emerald under the chart is a fill, not a gradient.
  - There are no blobs, glows or emoji. Shadows appear only on the floating dashboard, chat window, Pro card and builder pass.
  - Every visual shows something true about the product: the dashboard, chat, pass, plan data, and the sample programme on the Connect card.

## Decisions to confirm

1. **Hero headline colour.** The mock set "Fiftieth." in gold. I used the approved customer-hero departure instead (gold stays rare): the three lines step from 50% white to 74% to full white, so the headline reads as visits adding up. The gold belongs to "Book a demo". Easy to revert in `app/styles/business.css`.
2. **Founding band** stays gold, with an ink button, as in the approved mock. Plan CTAs and the strip CTA are gold only on the Pro card and the strip, both of which are Pro highlights.
3. **Dashboard numbers** (46 bills, ₹18,420, 18 came back, 31 of 50 members) and the builder outputs ("A free dessert every visit", "Priority booking every visit") come from the mock's markup and script. They aren't in the `02-COPY.md` string list. All are labelled illustrative or sample, and 50 matches the Growth member cap.
4. **Connect card 2** now shows the sample programme as a small mint pass (1,000 pts, 12 months, 10% off, "Sample"). In the mock this card was text only and left an empty half-card at desktop.
5. **Industry photos** use the category placeholders until `public/images/industries/*-owner.jpg` exist. Salons uses the men's salon, so between them the two sites show men's and unisex.

## TODO(owner)

- Approve the hook "Be one of the first businesses on the lane" (`Founding.tsx`).
- Confirm tax treatment ("plus applicable taxes").
- Provide the demo endpoint (`NEXT_PUBLIC_DEMO_ENDPOINT`). The founding CTA links to `/book-demo/`, which is built in phase 3; until then that link 404s in preview. Plan CTAs and the hero CTA go to `#founding`.
- Industry owner photos: `cafes-owner.jpg` … `salons-owner.jpg` (`06-ASSET-PROMPTS.md`).
- Still open from phase 1: GST, app-store links, contact details, the early-access endpoint and the real-phone test.

## Known gaps

- **RSC prefetch 404s on a plain static server.** Next 16 requests `business/__next.business.__PAGE__.txt` but writes `business/__next.business/__PAGE__.txt`. Navigation still works because Next falls back to a full load. This affects `/dev/kit` the same way and isn't new in phase 2. It needs a rewrite rule, or prefetch off, in the phase-4 deploy README.
- **Business production export.** `NEXT_PUBLIC_SITE_AUDIENCE=business` still serves the customer home at `/`, and the business home lives at `/business/`. Splitting into `out/customer` and `out/business` is phase 4, as planned.
- `docs/IMAGES-ONE-BY-ONE.md` (an untracked owner file) is left out of this commit.
