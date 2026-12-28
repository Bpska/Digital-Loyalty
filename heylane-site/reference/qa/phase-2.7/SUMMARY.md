# Phase 2.7 summary: small fixes

Commit `phase-2.7: …`, tagged `phase-2.7-done`. Numbers come from `pnpm qa:phase2.7` (`numbers.json`) and `scripts/trace-motion.mjs` (`trace.json`), against a QA build served on port 4174. Single runs in headless Chrome with the 3D on the CPU (SwiftShader), so they are noisy; a real phone still decides.

## What changed

1. **Plans:** "Compare every feature" is closed by default at every width (`components/ui/Disclosure.tsx` lost its desktop logic). The Plans section is **1,427px tall at 1440** (was 2,272), inside two screens.
2. **Industry card and faces:** from 960px the photo fills the left 66% of the frame and the card sits in the right 34%, so it never lies over a face. `INDUSTRY_FRAME` in `content/images.ts` holds one `objectPosition` per industry (desktop crop is a horizontal band, mobile 4:3 trims the sides). All 7 tabs checked at 1440 and 390 (`industries/`). On mobile the card still rises over the bottom 80px of the photo, where no face is.
3. **Industry-tab INP:**
   - All 7 panels stay mounted in one grid cell. Inactive ones are `inert`, `aria-hidden` and `invisible`, so a tap changes visibility only (no `hidden` toggle).
   - The state change runs in `startTransition`.
   - Hovering or focusing a tab calls `img.decode()` on its photo.
   - Only transform and opacity animate.
4. **Frames over 33ms:** the canvas now draws only from the top of the page to one screen past the end of the pinned section, and skips scroll changes under 0.5px (`components/three/SceneCanvas.tsx`). The business page has no 3D at all, so its frames come from the pinned tour and loop, not the canvas.

## Numbers

| Measure | Before (phase 2.6) | After |
|---|---|---|
| Industry tab tap, 4× CPU (trace taps) | 208ms | **56ms** |
| Industry tab tap, 1× CPU (8 taps, Event Timing) | n/a | **under 16ms** (below the API's threshold) |
| Industry tab tap, 4× CPU (8 taps, median / worst) | n/a | **40 / 48ms** |
| Compare disclosure tap, 4× CPU | 104ms | 88ms |
| Pass builder segment tap, 4× CPU | 136ms | 104ms (untouched; run-to-run noise) |
| Frames over 33ms, customer 1440 4× | 78 | **29** |
| Frames over 33ms, business 1440 4× | 95 | **25** |
| Total long-task time, business 1440 4× | 559ms | 246ms |
| Longest task, business 1440 4× | 78ms | 85ms (4 tasks; not better, within noise) |
| Long tasks at 1× and on mobile | 0 | 0 |

**Who owns the slow frames** (`numbers.json → frames4x`, wheel scroll at 4×, frames over 33ms by the section in the middle of the viewport):

- Customer: `how` (the pinned phone) 10, `places` 7, `passes` 4, other 3.
- Business: `tour` (the pinned tour) 12, `loop` 3, `plans` 2, other 3.

The pinned tours own the most; nothing else stands out. At 1× there are 12 (customer) and 3 (business) in a full page scroll.

## Not done or not verified

- "No long task over 50ms" is still not met at 4× CPU on business (one task of 85ms). I did not profile the pinned tour's long task further.
- Real-device smoothness and INP need the owner's phone test described in the review.
- Photos for all 7 industry panels are now requested when the section nears the viewport (lazy images in an invisible panel still load), so the section fetches about seven images instead of one on first view.
