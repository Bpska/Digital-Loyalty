# 08 · Motion and the opening animation

References:
- `08-motion/HeyLane-Opening-Animation.html` (open it on a phone)
- `08-motion/logo-layers/` (ribbon plus 7 letter layers, each on the full-logo canvas so they stack exactly)
- `02-screens-png/01-opening-*.png`
- the logo animation kit in the website repo: `reference/logo-animation-kit/`

## Opening timeline (cold start)

| Time | What happens | Easing |
|---|---|---|
| 0.04–0.59 s | Ribbon (symbol) reveals from its centre with a rounded clip; opacity is settled by 0.22 s | inOut |
| 0.22–0.92 s | H, e, y, L, a, n, e each wipe up from the bottom and rise 5 pt, 45 ms apart, 0.43 s each | power3.out `cubic-bezier(.215,.61,.355,1)` |
| 1.25–1.75 s | "Your city remembers you." fades up 8 pt (new users only) | out |
| 2.20–2.90 s | **The pin opens:** a night-green circle grows from the ribbon's centre to fill the screen | `cubic-bezier(.65,0,.35,1)` |
| 2.90–3.40 s | Welcome content fades up 16 pt | out |

**Logo placement:** width 280, centred, top 393 on an 844 screen. The background is paper `#F4F3EE`.

## In the product

- **New users:** the full sequence, then Welcome.
- **Returning users:** logo build only (about 0.9 s), then a 200 ms cross-fade to Home. Never block for more than 1.6 s; preload Home data behind it.
- **Reduce Motion:** show the final logo, then a 200 ms cross-fade. No circle.
- **Never:** sound, loops, or re-playing the animation on every resume.
- **Native implementation:** use the logo layers as vector assets. The timings above are the spec.
  - iOS: Core Animation masks.
  - Android: AnimatedVectorDrawable or Lottie built from these layers.
  - Flutter: `ClipRect` with `Align(heightFactor)` animation.

## App-wide motion

| Pattern | Spec |
|---|---|
| Push / pop | Platform default |
| Tab switch | Lens slides 240 ms standard; content crossfades 180 ms |
| Sheet detents | Spring (damping 0.85, about 350 ms) |
| Pin select | Badge scales into a pill, 180 ms; camera eases 400 ms |
| Card press | Scale 0.97, 100 ms |
| Points added | Spokes light one by one, 40 ms apart, plus a light haptic |
| Pass card sheen | 3.6 s loop, active passes only |
| Counter wheel | 24 s per rotation, linear |

Only animate transform and opacity. With Reduce Motion, replace motion with a cross-fade or nothing.
