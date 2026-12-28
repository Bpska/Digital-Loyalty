# Phase 2.6 summary: owner decisions, poster fixes and motion feel

Commit `phase-2.6: …`, tagged `phase-2.6-done`.

## Owner decisions applied

1. **Copy approved.** The `TODO(owner)` markers on the Blue Ocean, tour and loop copy are removed.
2. **"Be found. Stay in their circle" dropped** (`Connect.tsx` and its copy deleted). Its 5 km / 15 km fact now sits in the tour's Passes step ("Local offers reach 5 km on Growth and 15 km on Pro").
3. **No points beside a bill amount.** Hero toast: "Ananya R. · 5th visit · Points added". The business loop shows a progress bar and "Close to her pass". The customer loop's last beat moves the bar only (the 200 → 240 figure is gone). Balances such as 1,200 pts still appear on their own on pass screens. `docs/08` is updated to match.
4. Sample bills and prices: unchanged.
5. **Plans:** the four cards are unchanged. The comparison table sits behind a "Compare every feature" disclosure (`components/ui/Disclosure.tsx`): open by default on desktop, closed on mobile, 300ms animated height. The default comes from CSS, so nothing shifts on hydration.
6. **Raw photos** moved to `assets/raw/`; `pnpm photos` and the docs point there.
7. Owner photos: not needed.

## Poster fixes

- **Customer chat phone:** a day divider and a "Shared from Lane Maps" place card now sit above the question, the thread sits at the composer, and the phone is shorter (390×640). A smaller empty band (about 110px) is left above the divider, like the top of a real thread.
- **Status bar:** 9:41 in every phone.
- **Blue Ocean:** two-column layout with the title and the large positioning line on the left; 20–22px rows, a lucide icon per row, struck-through stop rows and lit start rows, still one scrubbed moment; 941px tall (one screen).
- **Industries:** the card is 34% of the photo width on the right, larger type, same card family.
- **Business hero:** the toast has its own slot above the total and rises from the total row, so it no longer covers a bill line.

## Motion study and scale

- `MOTION-STUDY.md`: numbers only, from `study.json` (playwright-core, local Chrome, 1440 and 390). Nothing copied.
- The scale is in `lib/gsap.ts` (`motion`, `ease`, `lenisFeel`), the `--dur-*` variables and `.hl-press` / `.link-draw` in `globals.css`, and the addendum in `docs/04-MOTION.md`.
- **A real bug found and fixed:** the old press (`active:scale-[0.97]`) animated the `scale` property while the transition listed `transform`, so the press snapped. `.hl-press` transitions `scale`: 90ms down, 160ms back.
- Applied: buttons, tabs, builder segments and the pause button use `.hl-press`; header links draw an underline in 200ms; tabs move content 12px in 300ms with `power2.out`; pinned tours use `scrub: 0.7` and snap 0.25–0.45s; the cursor is clamped to 0.55–0.9s with 90/140ms presses; entrances are 700ms with stagger ≤ 0.08s; the pin flight keeps `scrub: 1.2` and the timed landing.
- **Lenis** (`pnpm qa:wheel`, `wheel.json`, one 500px notch at 1440 on a 144Hz display):

| | first move | 50% | 90% | 99% |
|---|---|---|---|---|
| `lerp: 0.1` (before) | 25ms | 134ms | 403ms | 773ms |
| `duration: 1` + `easeOutExpo` (chosen) | 27ms | 122ms | 353ms | 671ms |
| tasteskill.dev | 22ms | 112ms | 333ms | 645ms |

  Not measured at 60Hz: the display here is 144Hz and a 60Hz emulation crashed the page. Lenis 1.3 integrates both settings against elapsed time, so refresh rate should not matter. "Choose by feel at 60Hz and 120Hz" is therefore not done; the choice rests on these numbers.
- **Demos:** Stage now pauses for the visitor (hover, focus, button) at the end of the current beat, pauses at once when off screen or hidden, and always resumes on a beat boundary. Layout reads were removed from the loop-arc scrub (arc length cached). **Not measured:** the "starts within 150ms of 40% visibility" figure (it runs through an IntersectionObserver and one React effect, with no timer).

## Before and after traces (`scripts/trace-motion.mjs`, files `trace-before.json` and `trace-after.json`)

Full scroll of each page, in headless Chrome with the 3D running on the CPU (SwiftShader): wheel at 1440, touch swipes at 390. Long tasks come from a PerformanceObserver (the same events DevTools lists). A DevTools-loadable trace of each 1440 1× run is in `traces/`. Single runs, and the numbers are noisy.

| Run | Long tasks | Longest | Total long-task time | Frames over 33ms | CLS |
|---|---|---|---|---|---|
| customer 1440 1× | 0 → 0 | 0 | 0 | 11 → 17 | 0 → 0 |
| customer 1440 4× | 3 → 3 | 91 → 65ms | 204 → 171ms | 45 → 78 | 0 → 0 |
| customer 390 1× / 4× | 0 → 0 / 1 → 0 | 61 → 0ms | 61 → 0 | 0 / 1 → 0 | 0 |
| business 1440 1× | 0 → 0 | 0 | 0 | 1 → 2 | 0.0022 → 0.0022 |
| business 1440 4× | 11 → 9 | 122 → 78ms | 712 → 559ms | 64 → 95 | 0.0022 → 0.0022 |
| business 390 1× / 4× | 0 → 0 | 0 | 0 | 0 | 0 |

- Long tasks fell on both pages at 4× CPU, and the longest dropped from 122 to 78ms on business. **At 4× CPU, one or two long tasks still exceed 50ms (65ms customer, 78ms business), so "no long tasks over 50ms" is not met under throttling.** At 1× there are none.
- Frames over 33ms went up at 4× (customer 45 → 78, business 64 → 95). The wheel now has a longer tail (the 1s expo settle), which keeps the page moving for more frames under a throttled, software-rendered 3D canvas. I did not investigate further.
- CLS: unchanged. The 0.0022 on business was already there; it is not from the disclosure.
- **Tap latency at 4× CPU (event duration):**

| Control | Before | After |
|---|---|---|
| Industry tab | 168ms | 208ms |
| Pass builder segment | 120ms | 136ms |
| Compare disclosure | n/a | 104ms |

  **INP under 100ms is not met in this setup**, and a separate earlier "after" run read 184 / 96 / 88ms, so run-to-run noise is about ±40ms. The industry tab is the weakest (it swaps a photo, a card and text). I removed its focus move and smooth scroll on click, but this did not show up in the numbers. Worth profiling on a real device.

## QA (`pnpm qa:phase2.6`, outputs here)

- **Posters:** `posters/`, every changed demo at 1440 and 390, plus the plans section; reduced-motion shots in `reduced/`.
- **Recordings:** `recordings/` has `customer-how`, `customer-pin-flight`, `business-tour` and `business-return-loop`, at 1440 and 390 where the run completed (check the folder for the full set).
- **checks.json:** at most 1 demo running at any scroll position; no page errors (the only 404s are links to phase 3 pages); section heights at 1440×900 are all under 2 screens except **business Plans at 2,272px**. That is the open-by-default table on desktop, as decided. Closed (mobile default) it is much shorter. If you want the desktop section within 2 screens, default the disclosure to closed on desktop too.

## Other

- `.next-qa-before/` (the baseline build) is gitignored and ESLint ignores `.next-qa-*`.
- New scripts: `study:motion`, `qa:trace`, `qa:wheel`, `qa:phase2.6`.
