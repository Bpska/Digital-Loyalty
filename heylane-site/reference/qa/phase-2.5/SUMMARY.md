# Phase 2.5 summary: direction v2, product-led homepages

Commits: `docs: direction v2` (the owner's new docs, as delivered), then `phase-2.5: …`, tagged `phase-2.5-done`.

## Setup

- **stageshow** copied to `.claude/skills/stageshow/SKILL.md`. Only SKILL.md was supplied, so the parts were built in `components/demos/` from its rules.
- **taste-skill** (already installed) was used for system discipline, the hover layer and QA. Where it conflicts with the owner, `docs/08` was followed (see "Motion flags" below).
- **Photos:**
  - Renamed as 08 says: `restaurants.png`, `stays-hotel.png` and `cafes-alt.png`.
  - `pnpm photos` (`scripts/grade-photos.mjs`) grades all nine photos the same way (a slight warm tone and a fine grain) and exports AVIF and WebP into `public/images/photos/`.
  - It uses the sharp that Next already installs, so no new dependency.
  - **Sizes are 640, 1280 and 1536, not 1920.** The sources are 1536 px wide, and upscaling would only add weight.
  - Every slot now uses `<Photo>` (`components/ui/Photo.tsx`): AVIF first, then WebP, with srcset.
  - The mock placeholders in `public/images/placeholders/` were removed.

## Demo components (`components/demos/`, all on `/dev/kit` → Product demos)

| Part | What it does |
|---|---|
| `Stage` | Draws at a fixed design size and scales to fit. A `compact` redesign is used below a set width. It plays when at least 40% is in view and pauses out of view, on hover, on focus, in a hidden tab, or with its pause button (a 32 px disc in a 44 px target). Every demo has a `poster` label; reduced motion shows only that frame. `playback={false}` gives a still mode for the pinned tours. |
| `scheduler.ts` | Allows at most two demos to run at once, choosing the most visible. Measured maximum on either page: 1. |
| `Window`, `Phone` (with a home indicator added), `Cursor`, `Touch`, `Toast`, `Row`, `Bar`, `Count`, `Chip`, `Thread`/`Bubble` | The frames and small parts. |
| `choreo.ts` | `moveTo`, `press`, `tap`, `count`, `typeText`, `enter`, `leave`. Targets are measured with `data-target`, never hard-coded. |
| `PinnedSteps.tsx` | Pins the section, with label snapping and 0.45 s time-based beats. Its step list and progress dots are buttons that scroll to their step. Reduced motion: no pin, and the buttons switch steps directly. |

## Customer homepage

1. Hero and Manifesto are unchanged.
2. **One app:** the phone now shows touch taps: on the café pin (then the place opens), on **Message**, then on **Use 1,000 points** before the pass activates. The pin-flight anchor never moves.
3. Places now uses the graded owner photos.
4. **Lane Vibes:**
   - The contrast is kept: the stars card against the friends card, with the scrubbed dim and rise.
   - A new phone demo switches between Your circle and Community by itself (about 9 s loop, pausable).
   - The "Illustrative" tags are now inside the frames.
5. **New: HeyLane Chat for people.** In the phone, a question is typed and sent, the café replies, and a "Café pass active" line shows in the thread. It shows in-app states only, with no notification.
6. **"Come back. It adds up"** replaces the pass fan:
   - A ring runs Visit → Points → Pass → Perks → Next visit, scrubbed as you scroll.
   - The phone pass sits at the centre: points rise, you choose "Use 1,000 points", the pass turns active, a perk shows, and the next visit adds points.
   - The three enamelled passes travel the ring within their gaps.
   - At phone width it is redesigned: a smaller ring with the café pass at the centre.
7. Rides, Local and Finale are unchanged.

## Business homepage

The order is now: Hero → Question → Blue Ocean → Tour → Industries → Return-visit loop → Be found → Chat → Pass builder → Plans → Founding.

1. **Hero:** a billing demo (about 13 s loop) replaces the static dashboard.
   - Two items are added and the total rolls to ₹420. Charge → Paid → a toast: "Ananya R. · 5th visit · +40 pts at your café" → the pass badge lights.
   - The same button then reads "New bill", and pressing it is what resets the loop.
   - The poster frame is the toast. On desktop the window runs off the right edge of the screen.
2. **Blue Ocean (new):** five stop → start rows from the ERRC grid in 08, with the positioning line under them. The one scrubbed moment strikes each old habit and lights the new one.
3. **Product tour (new, pinned):**
   - One window, six steps: Billing → Stock → Customers → HeyLane Chat → Passes → Dashboard.
   - Each step plays its own short beat.
   - The plan each step belongs to is shown inside the window: "Every plan", "From Growth" or "Lane Pro".
4. **Industries:** each tab now shows its photo with a product UI card over the right third: a counter order, a table bill, a reservation, a preorder, stock, enquiries or a client. Each card is labelled "Sample" inside the card.
5. **Return-visit loop (new, pinned, on night):**
   - Four cards: message → bill → points and recognition → next visit (17 → 18).
   - The ring is scrubbed and the active card lights.
6. **HeyLane Chat:** now a stageshow loop. The pointer types each reply and presses Send. The visit count, member badge and Lane Pro tag stay in the header.
7. The old `Dashboard.tsx` and `ChatWindow.tsx` were removed. Their copy is reused by the tour.

## QA (`pnpm qa:phase2.5`, outputs in this folder)

- **Posters:** `posters/`, 10 demos at 1440 and at 390, taken with reduced motion, so each shows its poster frame.
- **Reduced-motion screenshots:** `reduced/`, every new or changed section at 1440 and 390.
- **Recordings:** `recordings/` has `customer-how.webp`, `business-tour.webp` and `business-return-loop.webp`.
  - They were made with the CDP screencast, as in phase 1, because Playwright video needs an ffmpeg download.
  - Each runs about 12.5 s of scrolling through the pin plus about 1.2 s of lead-in, so about 14 s, not quite the 15 s asked for.
- **`checks.json`:**
  - No horizontal overflow at 390.
  - At most one demo was running at any scroll position.
  - No page errors. The only 404s are link prefetches for phase-3 pages that don't exist yet.
- **Section heights at 1440×900:** every new or changed section is at most 2 screens. Vibes is 1080, Chat 968, Loop 928, Blue Ocean 1221 and Industries 1257; the pinned sections are 900.
  - **Plans is 2,204px.** It is unchanged from phase 2 (the plan cards plus the compare table) and is the one section over 2 screens. I didn't restructure the pricing because 08 says to keep its decoy structure exactly. `TODO(owner)`: decide whether the compare table should collapse or move to `/pricing/`.
- **Done-when checks:**
  - Honesty labels sit inside every frame: "Illustrative" in the window or phone chrome, and "Sample" on the cards and passes.
  - Lint, typecheck and build pass.
- **stageshow fault list:**
  - Content moves rather than swaps, and the filler bars sit at the edges.
  - The windows run off an edge (hero, tour), and the phones are full frames.
  - Every reset has a cause ("New bill", or a dimmed rewrite).
  - Every counted value has a fixed width.

### Motion flags (taste-skill vs owner)

Expected by owner decision (08): scroll-linked moments, one per section (Blue Ocean, Vibes, the customer loop), and pinned tours (customer How, business Tour, business Loop).

Also kept by owner decision:
- Demos pause on hover, where taste-skill would restart them.
- Honesty labels sit inside the frames.
- The palette and type are not re-dealt.
- Taste-skill's "no smooth-scroll library" rule is overridden by the stack: Lenis is part of the approved stack.

### taste-skill checker

`consistency.mjs` (headless, with WebGL on the CPU) did not finish on either built page:
- On the business page it was killed after 400 s.
- The customer page run was stopped after more than 10 minutes without a result.

Both pages run the 3D canvas plus several pinned triggers, which the checker's CPU-only Chrome can't settle in time. The equivalent checks were done by hand and by `qa-phase2_5.mjs`: edges, section heights, reduced motion, 390 overflow, the honesty labels, and hover on buttons and tabs (unchanged from phase 2).

## Owner decisions needed (`TODO(owner)`)

1. **New copy needs approval:**
   - Blue Ocean (rows and line)
   - Tour (title "It starts with billing", lead and step lines)
   - Return-visit loop
   - Customer Chat section
   - The Lane Vibes demo strings
   - The loop's step names
2. **Kept but not in 08's blueprint:** "Be found. Stay in their circle" (Connect). It now sits after the loop, where the paper ground alternates. Keep it or drop it?
3. **"+40 pts" on a ₹420 bill:** this is the owner's own hero script in 08 and is shown as illustrative. Note that pairing a bill with a points figure could be read as a rate. The loop's 200 → 240 on the next visit is the same.
4. **Sample bills and menu prices** (café, restaurant, grocery, salon) are illustrative only, labelled "Sample" or "Illustrative".
5. **Plans section height** (see above).
6. **`public/images/raw/`** (21 MB of source PNGs) sits inside `public/`, so it is copied into every static export. Should it move to a non-public folder (for example `assets/raw/`)? The grading script only needs its path changed.
7. **Owner-at-work industry photos** (`*-owner.png`) are still optional, as 08 says. The category photos stand in.

## New dev scripts

- `pnpm photos`: grades and exports the photos.
- `pnpm qa:phase2.5`: this QA run.
- `scripts/shot.mjs`: one-off screenshots, frame series and evals against any URL.
