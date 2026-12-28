# 07 · Known issues in mock v3 (fix all of these in the rebuild)

## Reported by the owner

1. **Pin flight not smooth.** It was scrubbed to raw scroll, the bounce was tied to scroll, and it read layout every frame. Follow `04-MOTION.md`.
2. **The 3D logo zooms in too much** while scrolling. It must keep a constant size and parallax away instead.
3. **The pin doesn't snap or land properly** with the phone section. Use a time-based landing and label snapping.
4. **The Business header logo is misaligned.** It is oversized and off-centre because the SVG `viewBox` includes clear-space padding. See the screenshots in `reference/issues/`. Use trimmed viewBoxes and height-based sizing (`03-DESIGN.md` → Logo usage).
5. **Code-drawn SVGs look AI-generated:** the phone map, the ride map, the Konark wheel and the pass sheen. Replace them as described in `03-DESIGN.md` → Visual quality bar.
6. **"Many more design flaws."** Do a full audit of every section against `03-DESIGN.md` before ending phases 1 and 2.

## Found in review

- Headline tracking was too tight (letters touched). Never go tighter than −0.035em.
- The manifesto words started at about 12% opacity, which is unreadable before scrolling. Start at 18% and make sure the full sentence is readable with reduced motion.
- The header theme was decided by polling on scroll. Use ScrollTrigger `toggleClass` per dark section instead.
- The mock switch (People/Businesses) is a review tool only. It isn't on the real site, where the audiences are separate domains (dev preview may keep it behind `NEXT_PUBLIC_SITE_AUDIENCE=preview`).
- Fan cards overflowed on narrow phones. The comparison table needs a sticky first column on mobile.
- On Pro plan items with a multiplier tag, the item text and the tag must stay on one wrapping line.
- The chat comparison table: on mobile, use two compact columns with icons and keep the "Lane Pro" sub-label.
- The scroll cue and "Move your cursor" note: drop them on touch devices.
- The early-access and demo forms currently say "nothing was sent". Keep that honesty until the endpoints exist.
- Image weights: serve AVIF/WebP at 640/1280/1920 with `next/image` (static export: use a loader or pre-generated sizes).
