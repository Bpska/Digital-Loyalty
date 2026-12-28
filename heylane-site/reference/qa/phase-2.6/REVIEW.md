# Phase 2.6 review

**Verdict:** approved.
- The motion scale is written down and applied, and the press-scale bug is fixed.
- Demos resume on beat boundaries.
- Blue Ocean, the billing toast and the chat phone now read well.

Before phase 3, do a short **phase 2.7** in the same session as the start of phase 3a.

## Phase 2.7 · small fixes (Claude Code)

1. **Plans:** put "Compare every feature" **closed by default on desktop too**, so the section fits in 2 screens. The four cards carry the decision; the table is for people who want detail.
2. **The industry card covers faces.** On the Cafés tab, the order card sits on the man's face. Give each industry an `objectPosition` and card placement in `content/` so no face is covered. If a photo can't avoid it, the card moves to the bottom-right with the photo shifted left. Check all 7 tabs at 1440 and 390.
3. **Industry-tab INP** (208ms at 4× CPU):
   - Keep all 7 panels mounted and switch visibility with `aria-hidden` + `inert`, so no React subtree remounts on click.
   - Wrap the state change in `startTransition`.
   - Pre-decode the next photo on hover or focus (`img.decode()`).
   - Animate only transform and opacity.
   - Re-measure. The target is under 100ms at 1×, and as low as practical at 4×.
4. **Frames over 33ms went up under throttling.** Find which section owns them (performance trace grouped by section in view). If it's the 3D canvas rendering during the Lenis tail, render only while the hero or pin is on screen and skip frames when the scroll delta is under 0.5px.
5. Re-run `pnpm qa:phase2.6` (or extend it) and record the numbers in `reference/qa/phase-2.7/SUMMARY.md`. Commit and tag `phase-2.7-done`.

## Owner action (needed for INP and smoothness sign-off)

The emulated 4× CPU numbers are noisy, so a real phone decides. Run `pnpm dev -- -H 0.0.0.0`, open `http://<PC IP>:3000` and `/business/` on your phone over the same Wi-Fi, scroll both pages and tap the industry tabs, pass builder and pricing disclosure. Report anything that feels slow or stutters.
