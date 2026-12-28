# Motion study: how tasteskill.dev feels, in numbers

Measured with `scripts/study-motion.mjs` (playwright-core and the installed Chrome) on https://www.tasteskill.dev/, at 1440×900 and at 390×844 (touch, 2×). Raw output: `study.json` in this folder.

**What this is and is not.** Timings only: durations, easings, delays, response latency, from computed styles, `document.getAnimations()` and frame sampling. No source, copy, markup or visuals were copied, and none of it is reproduced here. The numbers are used to set HeyLane's own motion scale (`docs/04-MOTION.md` → Motion scale).

## 1. Scroll behaviour

| Finding | Value |
|---|---|
| Smoothing | Yes. The `<html>` element carries the `lenis` class, so a smooth-scroll library drives the wheel. `scroll-behavior` is `auto`. |
| One 500px wheel notch, 1440, 144Hz display | first movement **22ms** after the event · 50% covered at **112ms** · 90% at **333ms** · 99% at **645ms** |
| Curve shape | Exponential ease-out. The page covers half the distance in about a tenth of a second and then settles slowly. The fit is a 1s timed `1 − 2^(−10t)` curve: that curve gives 100 / 330 / 660ms. |
| What that means | The wheel feels instant (the first frame already moves) and the tail is long enough to feel smooth. It is a timed curve, so it does not depend on the refresh rate. |
| Touch (390) | Native scroll. Nothing intercepts the touch. |
| Page length | 18,421px at 390 wide |

## 2. Hover and press

Computed from the transition rules of links, buttons, tabs and cards (the count is how many elements share the rule):

| Interaction | Property | Duration | Easing |
|---|---|---|---|
| Buttons (7) | background, colour, shadow | **200ms** | `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Buttons and links with a press (4) | transform | **90ms** | the same curve |
| Nav and footer links (11 and 23) | colour | **200–300ms** | `cubic-bezier(0.2, 0.8, 0.2, 1)` or `ease` |
| Link underline (6) | `background-size` (the underline draws) | **200ms** | `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Linked cards and images (23 and 12) | transform, shadow | **300ms** | `cubic-bezier(0.25, 1, 0.5, 1)` (a quart ease-out) |
| Link hover lift (measured live, 4 links) | transform | **140ms** | `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| Image grade change (2) | filter | 300ms | `ease` |

Reading: feedback starts on the same frame as the pointer and finishes in 90–200ms for small controls and 300ms for cards. Press is the fastest thing on the page (90ms). One easing family (`0.2, 0.8, 0.2, 1`, a fast-in, long-settle curve) covers nearly every small control.

## 3. Tabs and steppers

| Finding | Value |
|---|---|
| Tab content swap | A keyframe named `tab-swap`, **340ms**, `linear` (the easing is inside the keyframes). It was running on all 18 sampled scroll positions, so the active panel is always animating or has just finished. |
| Tab buttons | background and colour **200ms** with the control curve |
| Smaller swaps | opacity **240ms** `ease`; opacity **420ms** `ease`; a translate of **280ms** `cubic-bezier(0.65, 0, 0.35, 1)` (a power2-style in-out) |

## 4. Entrances (scroll reveals)

| Finding | Value |
|---|---|
| Duration | **900ms**, opacity and transform together |
| Easing | `cubic-bezier(0.16, 1, 0.3, 1)` (the standard expo-out) |
| Stagger | delays rise in **70ms** steps (0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49) |
| Volume | 163 opacity and 154 transform animations started over one top-to-bottom scroll at 1440 (145 and 137 at 390). Reveals are on nearly every block. |
| Ambient loops | Two slow background loops: **16s** and **22s**, `linear` |

Reading: the entrances are long (900ms) but the curve is so front-loaded that most of the movement is over in about 300ms. There are many of them, and each is small.

## 5. Response time

| Measure | Value |
|---|---|
| Event to the second frame after it, on a button or tab | 8–9ms (a rough proxy: it shows the main thread is idle when a control is pressed) |
| Wheel to first scroll movement | 22ms |
| Hover feedback | starts in the next frame (the transition is already running 25ms after the pointer lands) |

## What HeyLane takes from it (numbers, not styling)

1. **Wheel:** a timed expo ease-out near 1s (`duration: 1`) beats a plain `lerp` for the same feel at any refresh rate. Measured against HeyLane's old `lerp: 0.1` in `wheel.json`.
2. **Press:** 90ms down, then a short springy release; 120–200ms for hover and colour.
3. **Underlines:** drawn by `background-size` over 200ms.
4. **Tabs:** about 300ms with content moving a small distance, never a pop.
5. **Entrances:** an expo-out curve, a stagger of about 70ms, and a duration in the 600–800ms range (HeyLane's choice is 700ms rather than 900, so it feels a little snappier).
6. **Restraint:** one easing family, few durations.

HeyLane does not copy the volume of reveals (about 160 per page): the owner's rule is one orchestrated moment per section.
