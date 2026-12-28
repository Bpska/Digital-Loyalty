# Phase 1 review

**Verdict:** approved, with fixes. The architecture is right:
- the flight state lives outside React
- the 3D renders on the GSAP ticker after Lenis
- the landing is time-based
- label snapping works
- the real OSM maps are a big step up

The static 390 and 1440 screens look good.

The fixes below are mostly about **how the signature moment looks mid-flight**. The owner judges this phase on that moment, so fix items 1–5 first. I reviewed the 1440 and 390 screenshots, 8 frames from each pin-flight recording, and the summary.

## Must fix

1. **Ribbon exit ghosting (desktop and mobile).** The ribbon fades by material opacity (`HeroSymbol.tsx` → `porcelain.opacity`). A transparent extrusion shows its inner faces and sorts badly, so it reads as a grey ghost. In the desktop recording it also shows through the translucent header and over the hero text.
   - Keep the porcelain **opaque**, with no opacity fade on the 3D mesh.
   - Exit with the 0.6× parallax plus a gentle scale-down (1 → 0.9). Let the section edge and the header hide it.
   - Make the header background fully **opaque** once scrolled, in both night and paper themes. No blur-through of 3D content.
   - If you need a fade at all, fade the whole canvas layer with CSS `opacity` over the last 10% of the hero, never the material.
2. **Pin reads as a flat blob in flight.** In the manifesto frames it is seen edge-on or from behind (no hole, no thickness). Fix:
   - Keep the pin **front-facing for most of the travel**. Do the one y-turn early (20–45% of travel, `power2.inOut`), then hold at 0° with only the 10° bank.
   - Minimum on-screen pin height of 56px desktop and 44px mobile during travel.
   - Add a soft rim light from behind-left, so the bevel edge catches light and the thickness reads against paper.
3. **Mobile path crosses text.** At 390 the pin flies over "makes every regular count" and over "One app for every". Route it through the right gutter:
   - On mobile, keep the bezier control points at x ≥ 78% of the viewport until the final 160px drop above the café.
   - On desktop, keep the path out of the text column (x ≥ text column right edge + 24px).
4. **Prove the mobile landing.** The last mobile recording frame shows the pin still above the phone's status bar, with no label.
   - Add 3 frames at the end of `pnpm qa:phase1` for 390 and 1440: 0.2s, 0.5s and 1.0s after the pin section starts. They must show the pin seated on the café marker with the label visible.
   - Save them as `land-390-*.png` and `land-1440-*.png`.
5. **Landing label is clipped.** "3 friends have been" is cut off by the phone edge at 390 and 1440.
   - Place the label on whichever side has room: measure on refresh, prefer left if the anchor is in the right 45% of the map.
   - Give it a max width of 150px with wrapping, kept inside the screen with 8px padding.

## Should fix

6. **Rides route zigzags.** The shortest path along the road graph has many short stair-steps, so it reads as noise. Constrain the route to 2–3 arterial roads (primary or secondary), simplify the polyline (Douglas–Peucker with a tolerance of about 6px at render size), and round the joins.
7. **"Made in Bhubaneswar" feels empty** on desktop: there's a large blank right half until the Konark wheel arrives. Use a typographic composition instead:
   - a large outlined "Bhubaneswar" word that fills the column, plus the rollout line drawing from Now → Odisha → states, scrubbed
   - keep it calm, with no new colours
   - swap in the wheel when the asset exists
8. **Lane Vibes footnote** ("Nobody you know has been yet…") sits on the section's bottom edge at 1440 and collides with the preview switch. Give it 48px of space and centre it under the cards.
9. **`Passes.tsx`** reads `getBoundingClientRect()` on every pointer move. Cache the rect on `pointerenter` and resize.
10. **Phone chips row** cuts "Gr…" mid-word. Either fade the right edge with a 24px mask, or use 4 chips that fit.

## Approved departures

- White hero headline (gold stays rare).
- Headline width capped by its column.
- Noto Sans for map labels.
- A mint stay pass. Revisit it once the enamel texture arrives.
- RoomEnvironment instead of a CDN HDR (no external requests: good).

## For the owner (cannot be done by Claude Code)

- **Real-phone test.** Run `pnpm dev -- -H 0.0.0.0`, open `http://<PC IP>:3000` on your phone on the same Wi-Fi, and scroll the homepage slowly, then fast. Report any stutter (which section, which phone).
- Generate the ChatGPT images in `docs/06-ASSET-PROMPTS.md` (category photos first, then the enamel texture, then the Konark wheel). Drop them in `public/images/raw/`.
- Still open: GST, app-store links, contact details, the early-access endpoint and approval of the hook.

## Next

Apply 1–10. Commit as `phase-1-fixes`, re-run `pnpm qa:phase1` (including the new landing frames), re-export both recordings, move the `phase-1-done` tag, and update `SUMMARY.md`. Then stop for re-review before phase 2.

---

## Re-review after phase-1-fixes: approved

Checked:
- **Recordings and landing frames:** the ribbon now exits solid (no ghost). The pin stays front-facing with its hole visible, and on mobile it travels down the right gutter, clear of the text. The 0.2s, 0.5s and 1.0s landing frames show the pin seated on the café with the label inside the phone at 390 and 1440.
- **Rides:** the route follows clean arterials.
- **"Made in Bhubaneswar":** the outlined-word composition works.

Carry into phase 2 (small):
- In the desktop recording, the header looks briefly washed out while it switches from night to paper. Make the theme switch instant (no opacity crossfade on the header background), or crossfade colour only.
- **SVG assets, made by Claude Code (owner decision, replaces the ChatGPT texture and wheel):**
  - `components/art/KonarkWheel.tsx`: a precise geometric SVG of the Konark chariot wheel. That means 8 major and 8 minor spokes, a carved medallion ring and a hub, with clean strokes (1.5px at 520px), ink on paper and an emerald hub. It must be built from real proportions, not clip-art. Use it in the Local section next to the outlined word on desktop, and below it on mobile, rotating with scroll (scrubbed, at most 120°).
  - `components/art/EnamelTexture.tsx`: an SVG `feTurbulence` grain plus a faint lane-ribbon micro-pattern at 4% opacity, applied to the pass cards so they read as a real enamelled object. No moving sheen.
