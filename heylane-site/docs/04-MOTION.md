# 04 · Motion and 3D

The owner wants the mock's choreography, but **smooth, cinematic and identical on mobile**. The mock's pin flight felt jerky, the logo zoomed too much, and the landing didn't "snap". This spec fixes all three.

Two references worth reading:
- [14islands r3f-scroll-rig](https://github.com/14islands/r3f-scroll-rig): one global canvas that tracks DOM elements, plus Lenis.
- Codrops, [Consecutive Scroll Animations with One Element](https://tympanus.net/codrops/2024/11/20/consecutive-scroll-animations-with-one-element): one element travelling between placeholders with GSAP Flip and ScrollTrigger.

## Foundations

- **Lenis** smooth scroll (`duration: 1` with an exponential ease-out, `smoothWheel: true`; leave touch native on mobile; phase 2.6 replaced `lerp: 0.1`, see the Motion scale addendum), driven by the GSAP ticker:
  ```ts
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  ```
- One `MotionProvider` registers the plugins (ScrollTrigger, MotionPathPlugin, SplitText, Flip, CustomEase) and exposes `reduced`. All animations live in `useGSAP` with `scope` for cleanup.
- **Easing vocabulary** (use only these):
  - `expo.out` for entrances
  - `power2.inOut` for travel
  - `none` for scrub
  - one `CustomEase` called `land` for the pin drop: `M0,0 C0.25,0 0.35,1.12 0.6,1.04 0.8,0.98 0.9,1 1,1`
- **Durations:** 0.18s for controls, 0.6–1.2s for entrances, and scrub on everything tied to scroll position.
- **Reduced motion:** no flight, no pinning, no scrubbed text. Content renders in its final state, the pin is already on the map, and the logo is static.

## The 3D logo and pin flight (signature moment)

**Architecture:**
- One `<Canvas>` fixed to the viewport (`position: fixed; inset: 0; pointer-events: none; z-index` above content, below the header), with `eventSource={document.body}`.
- Use a camera whose z = 0 plane maps 1 world unit to 1 CSS px: `z = (h/2) / tan(fov/2)`, with fov 30. Then DOM rects convert directly to world positions.
- DOM **anchors** are ordinary elements with `data-anchor="hero-stage" | "hero-knockout" | "map-cafe"`. A `useAnchor(name)` hook caches each element's page rect on refresh and resize, and derives the screen position from the current scroll. **Never call `getBoundingClientRect` every frame.**
- Geometry is extruded from the exact brand paths in `brand/source/letterforms-and-symbol.json` (`upper-ribbon`, `lower-ribbon`; the pin is the knockout subpath). Use `bevelSize ≤ 0.5 × bevelThickness` to avoid artefacts. See `reference/hero3d.js` for working path data, materials and lights.
- **Materials:** porcelain ribbon (`MeshStandardMaterial`, colour `#F7F3EA`, roughness 0.38) and a gold pin (`#F5B321`, roughness 0.3). Use drei `<Environment preset="studio" />`, tone mapping `NeutralToneMapping` and exposure about 1.25. Optionally add soft `<ContactShadows>` under the pin when it lands.

**Ribbon (fixes "zoomed in too much"):**
- **Constant size:** about 38% of viewport width on desktop and 72% on mobile, capped at 560px. It never scales up on scroll.
- On scroll it parallaxes up at 0.6× speed, turns at most 25° on y, and fades to 0 opacity as the hero leaves. It must never fill the viewport.
- An idle float of ±6px over 4s and a pointer tilt of at most 10° (desktop only).

**Pin flight (fixes "not smooth"):**

1. **Rest:** the pin sits in the knockout and matches the ribbon's transform.
2. **Lift** (scrubbed, first 20%): it rises out of the knockout 80px towards the camera and turns to face the viewer.
3. **Travel** (scrubbed, 20–90%): it follows a **precomputed** `MotionPath` bezier in screen space, from the lifted point to a point 160px above the map anchor.
   - The control points are recomputed only in `onRefresh` (`invalidateOnRefresh: true`).
   - Scale interpolates from the hero size to the map size with `power2.inOut`.
   - It makes exactly one full y-turn and banks 10° into the curve.
   - `scrub: 1.2` gives scroll smoothing.
4. **Land** (time-based, **not scrubbed**): when the product section pins (`onEnter`), play a 0.7s timeline.
   - The pin drops 160px → 0 with the `land` ease, with a squash and stretch (scaleY 1 → 0.86 → 1.04 → 1).
   - A contact shadow grows from 0 → 1.
   - 150ms later, the "Example Café · 3 friends have been" label pops in (scale 0.9 → 1, opacity).
   - `onLeaveBack` reverses it in 0.35s.
   - Time-based landing is what makes it feel physical. A scrubbed bounce always looks jerky.
5. **Parked:** while the product section is pinned, the pin is parented to the map anchor and has no lag.
6. **Exit:** when the phone switches to screen 2, the pin scales to 0 over 0.3s and the map pin highlights in 2D.
- **Mobile:** the same five stages with shorter distances. The anchors handle positions automatically.

## Pinned product section ("snap" fix)

- Pin it for `3 × 100vh`. The three steps are labels in one timeline.
- `snap: { snapTo: 'labels', duration: { min: 0.25, max: 0.6 }, ease: 'power2.inOut', delay: 0.05 }`, so the screen always settles on a full state.
- Screen transitions: the outgoing screen moves −24px and fades out; the incoming one moves 24px → 0 and fades in. Duration 0.45s, time-based, triggered by the label.
- Step 3 plays the pass activation after 0.4s settle: points tween 1,200 → 200, the card turns night green, and the "Active" stamp pops in.
- Mobile uses the same pinned layout: heading → scaled phone → single caption that crossfades.

## Other moments (keep them, polish them)

| Section | Motion |
|---|---|
| Hero text | SplitText lines rise with `expo.out` and a 0.12s stagger; the header slides in |
| Manifesto and business question | SplitText words go from 18% → 100% ink, scrubbed. They start at a readable 18% (the mock started too faint) |
| Places list | Desktop: a cursor-following photo with `quickTo` lag 0.5. Mobile: the row nearest the centre activates (gold name, photo grows) |
| Lane Vibes | The stars card dims to 60% while the friends card rises; avatars pop in sequence |
| Passes | The stack fans out, scrubbed. Pointer tilt at most 8°. No moving sheen |
| Rides | The route draws, scrubbed, and the auto follows it with `MotionPathPlugin` (`autoRotate`) |
| HeyLane Chat | Messages arrive in sequence and the visit count tweens to 12 with a stable width (tabular nums) |
| Pricing | Cards rise in. The "Best value" badge drops in last. The upgrade strip slides in |
| Finale | Wordmark letters rise in order (reuse the timings from the logo animation kit: 45ms stagger) |

## Performance

- Canvas `dpr={[1, 1.5]}`. Use `frameloop="demand"` and `invalidate()` from ScrollTrigger updates and the pointer, so the canvas doesn't render every frame when idle.
- Lazy-load the 3D with `next/dynamic` and `ssr: false` after first paint, with a static SVG fallback in the hero.
- Animate only `transform` and `opacity`. Target 60fps on a mid-range Android; test with 4× CPU throttle.

---

## Motion scale (addendum, phase 2.6)

One written scale for every interaction. It is the source for `motion`, `ease` and `lenisFeel` in `lib/gsap.ts` and for the `--dur-*` variables in `app/globals.css`. Do not add a duration or an easing outside it; if a case does not fit, change the scale here first. The numbers come from a measurement of tasteskill.dev's timings (`reference/qa/phase-2.6/MOTION-STUDY.md`, numbers only) and from HeyLane's own before and after traces (`reference/qa/phase-2.6/SUMMARY.md`).

| Interaction | Target | In code |
|---|---|---|
| Hover and press feedback | 120–180ms (150ms). Press scale **0.97** on down (90ms), release springs back in **160ms**. Links draw their underline in **200ms**. | `.hl-press`, `.link-draw`, `--dur-hover`, `--dur-press-down`, `--dur-press-up`, `--dur-link` |
| Tabs, segmented controls, disclosure | 220–320ms (300ms), `power2.out`. Content cross-moves **12px** and never pops. | `motion.tab`, `motion.tabShift`, `ease.tab`, `--dur-tab`, `<Disclosure>` |
| Demo beats (a state change inside a demo) | 300–450ms (400ms). The cursor crosses in **0.55–0.9s** with `power2.inOut`; a press is **90ms** down and **140ms** up. | `motion.beat`, `motion.cursorMin/Max/Down/Up`, `choreo.ts` (it clamps cursor travel to the range) |
| Section entrance (one orchestrated moment) | 600–800ms (700ms), `expo.out`, stagger **≤ 0.08s** | `motion.entrance`, `motion.entranceStagger`, `ease.entrance` |
| Pinned tours (scrub) | `scrub: 0.7` (the range is 0.6–0.8). Label snap **0.25–0.45s**. Beat transitions stay time-based. | `motion.scrub`, `motion.snapMin/Max`, `usePinnedSteps` |
| Pin flight | `scrub: 1.2` and the time-based landing (unchanged) | `motion.flightScrub` |
| Lenis | `duration: 1` with `easeOutExpo`. Touch stays native. | `lenisFeel` |

### Lenis, chosen by measurement

One 500px wheel notch at 1440, 144Hz (`pnpm qa:wheel`, `reference/qa/phase-2.6/wheel.json`):

| Setting | First move | 50% | 90% | 99% |
|---|---|---|---|---|
| `lerp: 0.1` (before) | 25ms | 134ms | 403ms | 773ms |
| `duration: 1` + `easeOutExpo` (after) | 27ms | 122ms | 353ms | 671ms |
| tasteskill.dev, for reference | 22ms | 112ms | 333ms | 645ms |

The timed expo ease-out is the snappier of the two at the same smoothness: the first frame still moves, and it covers 90% of a notch 50ms sooner. Lenis 1.3 integrates both settings against elapsed time (`damp(…, deltaTime)` for `lerp`), so neither depends on the display's refresh rate. A 60Hz run could not be emulated on the 144Hz test display, so only the native-rate numbers are recorded.

### Rules that go with the scale

- **Transform and opacity only.** Height is allowed in exactly one place, a disclosure, through `grid-template-rows` (0fr ↔ 1fr), so the content keeps its natural height. `will-change` only on elements that are tweening right now.
- **No layout reads in tickers or scrub callbacks.** Measure on refresh and cache (see `data-len` on the return-loop arc). No React state updates per frame: scroll-driven values go through GSAP or refs, and state changes only when the active step changes.
- **CSS press and hover** use the `scale` property (Tailwind v4 scales with `scale`, not `transform`), so transitions must list `scale`. `.hl-press` already does.
- **Demos** pause when off screen (under 40% visible), when `document.hidden`, on hover, on focus and with the pause button, and start within 150ms of reaching 40% visibility. Pausing for the visitor (pointer, focus, button) lets the current beat finish and stops at its end. Pausing because nobody can see it stops at once. Playing always starts on a beat boundary (the end of a busy stretch of tweens), never mid-beat. At most two run at once.
- **Taps:** the target is INP under 100ms, checked at 4× CPU on the industry tabs, the pass builder and the disclosure (phase 2.6 did not reach it in the test setup; see its SUMMARY). CLS 0: fonts and images reserve their space, and the disclosure's default (open on desktop, closed on mobile) comes from CSS so nothing moves when the page hydrates.
- **Reduced motion** is unchanged: the final state, no pinning, no scrub, instant disclosure.

