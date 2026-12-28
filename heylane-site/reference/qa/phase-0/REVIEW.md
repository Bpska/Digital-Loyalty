# Phase 0 review

**Verdict:** approved, with fixes. The foundation is strong:
- clean token system
- correct trimmed-viewBox logo
- the business header is centred (verified on the 1440 guide screenshot)
- the lazy global canvas
- `useAnchor` caching
- honest content data

Apply items 1–7 before starting phase 1. They are small, but 1–3 decide whether the pin flight feels smooth.

## Must fix before phase 1

1. **Render 3D on the same tick as scrolling.** This is the root cause of the "not smooth" pin in the mock.
   - Today R3F renders on its own rAF (`frameloop="demand"` with window `scroll` listeners), while Lenis moves the page from the GSAP ticker. The DOM and the 3D can land one frame apart, which reads as jitter.
   - Fix:
     - Use `frameloop="never"` and drive rendering from `gsap.ticker`: `gsap.ticker.add(() => { if (needsFrame) advance(performance.now()) })`.
     - Set `needsFrame` while Lenis is moving (`lenis.on('scroll')`), while any registered view reports it's animating, on pointer move (desktop) and on resize.
     - Remove the `DemandOnScroll` window listeners.
   - Views read the scroll position from Lenis (`lenis.scroll`, or `window.scrollY` inside the same tick), never in a separate rAF.
2. **`CanvasView` re-registers when `load` changes identity.**
   - An inline `load={() => import(...)}` makes a new function every render. The effect then removes and re-adds the view, which remounts the 3D and can flash.
   - Fix: keep `load` in a ref, register once per `id`, and update only the props. Document in a JSDoc comment that loaders should be module-level constants.
3. **Mobile scroll stability for pinned sections:**
   - Call `ScrollTrigger.config({ ignoreMobileResize: true })` once in `lib/gsap.ts`.
   - Use `svh`-based heights in pinned sections, so the iOS and Android address bar showing or hiding doesn't re-layout mid-pin.
   - Test `ScrollTrigger.normalizeScroll(true)` on iOS Safari only if phase 1 shows pin jitter. Don't enable it globally by default.
4. **Hero headlines break by phrase, never mid-phrase.**
   - On the business hero at 1440, "First visit. Fifth / visit. Fiftieth." breaks badly.
   - Store hero titles as arrays of lines in `content/copy/*` (`['First visit.', 'Fifth visit.', 'Fiftieth.']` and `['Your city', 'remembers you']`). Render each line as its own block.
   - This also gives SplitText clean lines for the entrance.
5. **Business site header on mobile:** it currently shows the plain horizontal logo, so a visitor can't tell it's HeyLane Business. Use the `business` lockup at about 36 px height on mobile; it's about 155 px wide and fits beside the menu button. Re-check centring at 390 and add a screenshot.
6. **Restore GSAP lag smoothing on cleanup** in `MotionProvider` (`gsap.ticker.lagSmoothing(500, 33)`) so hot reloads don't leave it off.
7. **Dependency hygiene:**
   - Pin `lucide-react` to an exact version, like every other dependency.
   - Upgrade GSAP to the latest 3.x (all plugins are free). Update the version in CLAUDE.md, because nothing depends on 3.13 yet.

## Decisions: approved as proposed

- Header CTA: outline on night, emerald on paper (one gold CTA per view).
- Nav at 15 px. Headline tracking −0.025em (hero) and −0.02em (h2).
- "HeyLane Chat" replaces "inbox" in the Restaurants workflow.
- Category lines without trailing periods; `types` field for Stays and Salons.
- Footer "© <year> Logisaar Technologies Pvt Ltd". Owner to confirm the exact legal name in phase 4.
- `cross-env` dev dependency; static-export prefetch fix deferred to phase 4.

## Nice to have (any time before phase 4)

- Move `packageManager` from pnpm 8 (end of life) to pnpm 10.
- `/dev/kit`: add a motion test strip, with a button that plays the `land` ease on a 2D pin, so the ease can be tuned before the 3D exists.

## Phase 1 reminders (from this review)

- The pin flight must follow `docs/04-MOTION.md` exactly. In particular, the landing is time-based and not scrubbed, and the product section snaps to labels.
- Record the 15-second desktop and mobile videos of the flight. The owner will judge phase 1 mainly on that moment.
- Real map images come from MapLibre. Use placeholders for photos until the owner's ChatGPT images arrive in `public/images/raw/`.

## Owner TODOs (still open)

GST treatment for plan prices · app-store links · support email, phone, address and social handles.
