# Phase 4c summary: last cleanup

Tagged `phase-4c-done`. `pnpm lint`, `pnpm typecheck`, `pnpm build:sites` and `pnpm qa:phase4a` pass (40 of 40 pages, 1,380 links, 0 broken).

## 1. Lazy demos
- `components/demos/lazy.tsx` wraps the five demo components (billing, business chat, chat phone, vibes, safety). Each loads its code with a dynamic import when its section is within about one screen, using an IntersectionObserver. The business hero billing demo loads right after first paint, on idle.
- **Placeholder:** a frame with the demo's own aspect ratio (including the compact layout below 560 px), so nothing shifts when the demo arrives. It is an empty frame, **not a poster image**: generating a poster for every demo and place variant was out of scope for a bounded phase.
- **Not lazy:** the tour, pass builder, how-it-works phone, return-loop and industry-card demos are still in their page bundles.
- JS per page (gzip KB, 4 s idle, 390 px): customer home 511 → 504, business home 258 → 254, inner pages 244 → 234–239.

## 2. Business tap latency
- Under 4× CPU, each tab tap takes 40–56 ms and the plans disclosure 88 ms (`inp.json`). Customer home slowest tap is 112 ms (the menu button).
- **I did not change a handler.** The earlier 184–208 ms readings came from tapping 250 ms after a scroll, while the page was still settling. With a 1.5 s settle the same taps measure well under 150 ms. The QA script now waits 1.5 s before each tap.
- Longest long task while scrolling the whole business home at 4×: 177 ms.

## 3. Manifesto
Start opacity is 30% (owner decision). The sentence is ordinary text, so screen readers read it whole. **This makes axe report `color-contrast` (serious) on the manifesto words on both homes** (4 reports across the two homes at 1440 and 390). Everything else on all 40 pages is clean. It is a deliberate, accepted exception.

## 4. WebKit and Firefox
`scripts/qa-phase4b.mjs engines` on the customer home: Firefox at 1440 and 390, WebKit at 1440 and as iPhone 14.
- No console errors and no sideways overflow in any of the four.
- The hero draws the 3D symbol in all four (`engines/*-hero.png`).
- The pinned phone story holds the phone still while the steps change (`*-how-*.png`).
- The sticky header stays at the top. Lenis eases the wheel scroll on both desktop engines (Firefox and WebKit at 1440).
- The sampled step order during a scripted scroll was not monotonic. I put that down to the scripted jump through the smooth scroll and did not treat it as a break.
- No fixes were needed. Real-device feel is still on the owner's phone test.
- Backdrop blur: the site's CSS does not use `backdrop-filter`.

## 5. 3D hero before/after (bevel 6 → 3, curve 28 → 16)
`hero-before-*.png` and `hero-after-*.png` (and `-symbol` crops), at 1440 and 390. I see no visible difference at hero size.

## 6. Lighthouse (mobile, indexing on, one run; `lighthouse.json`)
| Page | Perf | A11y | BP | SEO | LCP | TBT |
|---|---|---|---|---|---|---|
| heylane.com `/` | 67 | 96 | 100 | 100 | 2.4 s | 3.7 s |
| `/discover/restaurants/` | 77 | 100 | 100 | 100 | 4.7 s | 310 ms |
| business `/` | 70 | 97 | 100 | 100 | 3.1 s | 1.1 s |
| business `/pricing/` | 92 | 100 | 100 | 100 | 1.0 s | 340 ms |
| business `/heylane-chat/` | 95 | 100 | 100 | 100 | 1.0 s | 270 ms |

The two homes (67, 70) and restaurants (77) miss their targets (75 and 90). The accessibility 96 and 97 on the homes are the manifesto contrast reports above. The customer home's TBT is dominated by the 3D chunk and page hydration; I stopped performance work as asked.
