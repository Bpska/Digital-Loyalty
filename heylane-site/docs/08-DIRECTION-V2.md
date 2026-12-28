# 08 · Direction v2: product-led, strategy-led (owner decision)

This document **extends** 01–07. It does not replace them. Where it conflicts with them on visuals or section plans, this file wins. `01-PRODUCT.md` still wins on facts and prices.

## What changes and why

The owner wants the site to **sell the software, not stock moods**:
- **Fewer AI photos.** Show HeyLane's real features as believable, animated product UI (faux UI demos in the `stageshow` style).
- **Make the problem we solve obvious.**
- **Smoother, richer GSAP and ScrollTrigger motion**, with the quiet polish of tasteskill.dev.
- **Keep everything that already works:** the copy, the 3D pin hero, the pinned phone story and the pricing.

## Skills to use (install in Claude Code)

- **taste-skill** (`/plugin marketplace add Leonxlnx/taste-skill`, then `/plugin install taste-skill@taste-skill`). HeyLane is page type **software**, site-kind **software**.
  - **Use it for:**
    - the system discipline: one button pair, one card family, one radius scale
    - equal edges and one section per screen
    - the hover micro-interaction layer: linked cards lift 2px, photos zoom 1.02–1.03 inside their frames, buttons step and press, underlines draw
    - copy checks, and its checker scripts as an extra QA pass
- **stageshow** (`.claude/skills/stageshow/`): every product demo. Browser and app windows, phones, dashboards, cursor walkthroughs, framed and cropped like a launch page.
- **frontend-design, unslop, impeccable, interaction-design** (owner-supplied, optional): use them as review lenses, not as rules.

**Where the skills conflict with the owner, the owner wins:**

| Skill rule | Owner decision for HeyLane |
|---|---|
| taste-skill: no scroll reveals or scroll-linked motion except one or two dealt moments | **Allowed.** The owner explicitly wants GSAP and ScrollTrigger storytelling. Keep it purposeful: one orchestrated moment per section, never scattered fade-ins on every card. Report the checker's `scroll-linked` / `scroll-reveal` / `pinned` flags as expected. |
| taste-skill: no caption or label under visuals | Honesty labels ("Sample", "Illustrative", "Coming soon") are **required** (`01-PRODUCT.md`). Put them **inside** the UI frame as a small tag, never as a caption line under the visual. |
| taste-skill: dealt palettes and type | **Do not re-deal.** The tokens, fonts and logo in `03-DESIGN.md` are the brand. |
| stageshow: its own looks | Use HeyLane tokens (`03-DESIGN.md`) as the look. |

## Strategy → page mapping

### Purple Cow (already in the copy)

Remarkable, specific lines ("Your city remembers you", "First visit. Fifth visit. Fiftieth.") and the 3D pin. Keep them.

### Blue Ocean: don't compete on discounts, delivery or star ratings

Use the ERRC grid as the business page's argument. **Only state what `01-PRODUCT.md` supports.**

| Eliminate | Reduce | Raise | Create |
|---|---|---|---|
| Switching to WhatsApp to talk to customers | Reliance on strangers' star ratings | Repeat visits and recognising regulars | Contacts-first Lane Vibes |
| Guessing who your regulars are | Blanket discounts to win one-time visitors | Local discoverability (Lane Maps, offers within 5 km or 15 km) | Business-specific member passes customers choose to activate |
| Juggling separate billing, chat and loyalty tools | | | Billing + chat + loyalty in one app, with the visit count inside chat (Pro) |

- **Positioning line (business):** "Not a delivery app. Not a review site. Not just billing. HeyLane is how a local business keeps its regulars."
- **Customer page:** the existing contrast "Strangers give stars. Friends give reasons" is the blue-ocean move. Keep it.
- **Not confirmed — don't publish:** "no commission on your bills". It is not confirmed in `01-PRODUCT.md`. Driver no-commission **is** confirmed.

### Trojan Horse: enter through what they already need

- **Business:** lead with **billing and stock** (every shop needs it; Lane Base). Then show that loyalty, chat and discovery ride inside every bill. The hero demo: a bill is completed → the customer is recognised ("5th visit") → points land → member status shows in chat.
  - Headline support line: "It starts with billing. Every bill quietly builds a regular."
- **Customer:** lead with free, social discovery (friends' vibes, the map). The pass and points are the value inside.
- **Drivers:** one monthly fee, no per-trip commission, is the hook that brings supply. It appears on the Rides section and the riders page only.

### Hook Model: trigger → action → variable reward → investment

Show the **return-visit loop** as an animated product loop, not as theory. Never mention "Hook Model" on the site.

| | Customer | Business |
|---|---|---|
| Trigger | A friend's vibe, an offer nearby, your pass progress | A customer's message in HeyLane Chat |
| Action | Open the place, chat, visit | Reply; bill them |
| Variable reward | What friends said, offers nearby, points towards a pass | Seeing a regular come back (visit count, member badge) |
| Investment | Points build up at that place, the pass, your own vibes | Their pass programme, customer history |

- **Customer page:** the Passes section becomes "Come back. It adds up". A circular loop visual: visit → points → pass → perks → next visit, animated as you scroll, with the phone pass from step 3 at its centre.
- **Business page:** a new "The return-visit loop" section. A four-step pinned demo: message → bill → points and recognition → the next visit shows in the dashboard.
- **Not confirmed:** notifications and reminders. Never show a push notification promising a reminder feature. Show in-app states only.

## Section blueprint v2

### Customer homepage

1. **Hero:** unchanged (3D pin and copy).
2. **Manifesto:** unchanged.
3. **"One app for every place you love":** keep the pinned phone. Upgrade the three screens to stageshow quality, with a touch indicator for each action (tap the pin → place opens → "Message" → pass "Use 1,000 points"). Real content only where the story is; filler elsewhere.
4. **Seven kinds of places:** keep. Photos are used **only here** (owner's real images, below).
5. **Lane Vibes:** keep the contrast. Add a small stageshow phone demo where the "Your circle" and "Community" tabs switch by themselves every few seconds (pausable).
6. **NEW · HeyLane Chat for people:** a phone thread. Ask about a table → the business replies → a "Pass active" chip shows in the thread. Copy: "Chat with the place, not a stranger's number" (adjust to `02-COPY` tone).
7. **"Come back. It adds up":** the hook loop visual (replaces the plain fan). Keep the three pass cards orbiting the loop, with enamel texture.
8. **Rides:** keep.
9. **Made in Bhubaneswar:** outlined word and Konark wheel SVG.
10. **Finale and early access.**

### Business homepage

1. **Hero:** keep the headline. Replace the static dashboard with a **stageshow window demo** (Trojan horse):
   - Billing screen → cursor adds 2 items → "Charge ₹420" → a toast rises from the total row: "Ananya R. · 5th visit · points added" → the pass badge lights up. (Phase 2.5 review: never pair a points figure with a bill amount; the loop and tour show pass progress instead.)
   - Loop 12–14s, `poster` = the toast frame.
2. **The question** (scroll-lit text): keep.
3. **NEW · Blue ocean:** "Stop chasing strangers. Start keeping regulars." Two columns, *What you stop doing* and *What you start getting*, from the ERRC grid. The items flip in sequence on scroll (one orchestrated moment). The positioning line sits under it.
4. **NEW · Product tour ("It starts with billing"):** a pinned window with six labelled steps: Billing → Stock → Customers → HeyLane Chat → Passes → Dashboard. Each step is a short stageshow beat in the same window, with label snapping as on the customer phone.
5. **Industries:** keep the tabs. Each tab shows a **product UI card for that industry** over the right third of a photo (for example, a café: a counter order; Stays: a reservation; Grocery: a preorder). Use photos from `public/images/raw/` where available.
6. **NEW · The return-visit loop:** the hook loop for business (four steps, pinned, scrubbed).
7. **HeyLane Chat (Pro visit count):** keep and upgrade to stageshow quality. It's the WhatsApp Business alternative message.
8. **Pass builder:** keep.
9. **Pricing:** keep the decoy structure exactly.
10. **Founding CTA.**

### Inner pages (phase 3)

Reuse these demos as components (`components/demos/*`), so every feature page shows the feature working.

## Photos: use few, use real

The owner has generated these in `public/images/raw/`. Normalise the names first:
- `resturants.png` → `restaurants.png`
- `stays-hotel.png.png` → `stays-hotel.png`
- `Coffee and conversation in a sunlit café.png` → `cafes-alt.png`

| Use | File |
|---|---|
| Places list (customer) | cafes, restaurants, stays-hotel, grocery-kirana, pharmacies, clinics, salons-unisex |
| Phone thumbnails | cafes (café), salons-men (salon) |
| Business industry tabs | the same category photos, with a product UI card over the right third |
| Inner category pages | the above plus cafes-alt |

- Grade all of them consistently (slight warm tone, fine grain) and export AVIF/WebP at 640, 1280 and 1920.
- **No new AI photos are needed** beyond these. If the owner adds `*-owner.png` files later, use them in the industry tabs.
- Don't use AI photos anywhere product UI could show the point instead.

## Motion v2 (adds to `04-MOTION.md`)

- **Feel:** smooth and quiet, like tasteskill.dev. One orchestrated moment per section. Lenis smoothing. `expo.out` entrances. No bouncy springs except the pin landing.
- **stageshow demos:**
  - Autoplay when 40% in view and pause when out of view or on hover.
  - Loop length 10–16s, with a `poster` frame for reduced motion.
  - The cursor or touch moves with a cause, and the data never rewinds without a cause.
- **Pinned product tours** (customer phone, business window, return-visit loop): label snapping, time-based beat transitions (0.45s), progress dots that are also buttons (keyboard accessible).
- **Hover layer** (taste-skill): every link, button and linked card answers the pointer. No tilt except the pass fan (already capped at 8°).
- **Performance:** at most 2 demos running at once. Demos are DOM/CSS with GSAP, never video.
