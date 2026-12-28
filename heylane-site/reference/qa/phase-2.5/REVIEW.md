# Phase 2.5 review and the Phase 2.6 brief (motion polish and fixes)

**Verdict:** approved, a big step up. The demos read as a real product, and the billing hero, the dark return loop and the tour are the strongest new sections. Phase 2.6 is a **feel and finish** pass before the inner pages, so the components that phase 3 reuses are already polished.

## Owner decisions (answers to the summary's TODOs)

1. **New copy:** approved as written (Blue Ocean rows and line, tour, both loops, customer chat, Lane Vibes demo strings, loop step names). The owner may still edit wording after reading it in the browser.
2. **"Be found. Stay in their circle":** **drop it.** It repeats the Blue Ocean section and the tour. Move its one unique fact (offers seen up to 5 km on Growth, 15 km on Pro) into the tour's offers step if it isn't there already.
3. **Points next to a bill amount:** remove the pairing so no rupee-to-points rate can be inferred.
   - The hero toast becomes "Ananya R. · 5th visit · points added".
   - The loop and tour show pass progress (a bar or "close to her pass") instead of 200 → 240.
   - Point balances may still appear on their own on the pass screen (for example, 1,200 pts).
4. Sample bills and menu prices: fine as labelled.
5. **Plans height:** keep the four cards exactly. Put the full comparison table behind a "Compare every feature" disclosure, open by default on desktop and closed on mobile, with an animated height. The section then fits in 2 screens without changing the pricing layout.
6. **Raw photos:** move `public/images/raw/` to `assets/raw/` (outside `public/`) and update `pnpm photos`.
7. Owner photos: not needed.

## Fixes seen in the posters

- **Customer chat phone has a large empty void** between the last message and the composer (a stageshow fault).
  - Either crop the phone so it runs off the bottom edge, with the thread near the composer,
  - or add earlier context: a shared place card from Lane Maps, a day divider, then the conversation and the pass chip.
- **Status-bar time:** use 9:41 in every phone (the chat phone shows 7:12).
- **The Blue Ocean section is visually thin:** two columns of small grey rows read as a spec sheet.
  - Make it a confident comparison: larger type (20–22px rows), each "stop" row struck through as it scrolls into place and its matching "start" row lighting up beside it (one scrubbed moment).
  - Use a lucide icon per row and the positioning line set large underneath.
  - Keep it within 1 screen.
- **Industries:** the product card over the photo is too small to read at 1440. Size it to about 34% of the photo width, keep it on the right third, and give it the same card family as the demos.
- **Business hero:** the toast covers the bill items. Anchor it to the bill's total row, below the line items, sliding up from the total.

## Phase 2.6 · motion feel ("as smooth and snappy as tasteskill.dev")

**Study, don't copy.** Open https://www.tasteskill.dev/ in the local Chrome with `playwright-core`, at 1440 and 390, and capture what makes it feel smooth:
- scroll behaviour (native or smoothed)
- hover and press durations and easings, from `document.getAnimations()` and computed transitions
- tab and stepper transitions
- how quickly things respond to the pointer

Write the findings (numbers, not adjectives) into `reference/qa/phase-2.6/MOTION-STUDY.md`. Never copy their code, copy or visuals.

**Then tune HeyLane to a written motion scale** (`lib/gsap.ts` + `docs/04-MOTION.md` addendum):

| Interaction | Target |
|---|---|
| Hover and press feedback | 120–180ms. Press scale 0.97 on down, release springs back in 160ms. Links underline-draw in 200ms |
| Tabs, segmented controls, disclosure | 220–320ms, `power2.out`; content cross-moves 12px, never pops |
| Demo beats (state changes inside a demo) | 300–450ms. Cursor moves 0.55–0.9s with `power2.inOut`; press 90ms down / 140ms up |
| Section entrance (one orchestrated moment) | 600–800ms `expo.out`, stagger ≤ 0.08s |
| Pinned tours (scrub) | `scrub: 0.6–0.8` (snappier than now). Label snap 0.25–0.45s. Beat transitions stay time-based |
| Pin flight | keep `scrub: 1–1.2` and the time-based landing |
| Lenis | tune so the wheel feels responsive. Compare `lerp` 0.1 with `duration` 1.0 + `easeOutExpo`; pick by feel at 60Hz and 120Hz. Touch stays native |

**Measure and remove jank:**
- Chrome performance trace of a full scroll on both homepages, at 1× and 4× CPU.
- No long tasks over 50ms while scrolling. No React state updates per frame (scroll-driven values go through GSAP or refs only).
- Animate transform and opacity only. Use `will-change` only during active tweens.
- No layout reads inside tickers.
- INP under 100ms on taps (tabs, the pass builder, disclosure).
- Fonts and images must not shift layout (CLS 0).
- **Demos:**
  - pause off-screen (already done)
  - also pause when `document.hidden`
  - start within 150ms of reaching 40% visibility
  - never start mid-beat after resuming (resume at the next beat boundary)

**Deliverables:**
- `MOTION-STUDY.md`
- the motion-scale addendum in `04-MOTION.md`
- before/after trace numbers in `reference/qa/phase-2.6/SUMMARY.md`
- re-recorded tours and the pin flight at 1440 and 390
- updated posters for every changed section

Then commit, tag `phase-2.6-done` and stop for review.

**Next after review:** phase 3 (inner pages), using the polished components.
