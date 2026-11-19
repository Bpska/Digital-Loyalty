# 12 · Claude Code playbook: rebuild the app, phase by phase

## Setup (once)

1. Copy this whole folder into the app repo as `design/` (or keep it next to the repo and adjust the paths).
2. Copy `CLAUDE.md` from this folder to the repo root, and fill in the framework line.
3. In Claude Code, run `/clear` between phases. Everything Claude Code needs is in files, not in chat history.
4. After each phase: run the app, take screenshots at 390 wide, compare them with `design/02-screens-png/`, fix, commit, and tag `design-phase-N`.

## Phase 0 · Foundations

```
Read CLAUDE.md, design/README.md, design/docs/02-foundations.md and design/01-design-tokens/tokens.json.
Create the theme layer from tokens.json (colours, type styles with Bricolage Grotesque + Geist, spacing, radii, elevation, glass recipes incl. the Reduce-Transparency fallback, motion durations/easings). Add the fonts from design/06-brand/fonts. Import the icon set from design/04-icons (svg/duotone, svg/outline, svg/duotone-on-dark) behind one Icon component (name, size, variant). Build a debug "Design system" screen that shows every token, type style and icon. Do not touch feature screens yet.
```

## Phase 1 · Navigation and the glass tab bar

```
Read design/docs/03-navigation-tab-bar.md and look at design/03-components-png/tab-bar-*.png and tab-bar-spec-glass-variants.png.
Build the app shell: 4 tabs (Home, Lane Maps, Chat, Passes), the floating glass pill tab bar exactly as specified (64 high, 16/20 insets, lens, red unread badge, night variant, fallback), safe areas (59 top / 34 bottom), 128 bottom padding helper for scroll views, push routes for Place, Vibes, Profile, Rides, Search, and full-screen routes for Chat thread and Pass at the counter (tab bar hidden). Haptics on tab change.
```

## Phase 2 · Core components

```
Read design/docs/04-components.md. Build these reusable components, each with a preview: Button (primary light/dark, secondary, icon, text, destructive), Chip, StatusTag, SegmentedControl, Card variants, Input + PhoneInput + CodeInput (6 boxes, SMS autofill), ListRow + SettingsGroup, Avatar (+ points ring, new-vibe ring, stacks), ProgressBar, Badge (count, SOON, Sample), Sheet with detents, Skeleton, EmptyState. Match the PNGs in design/02-screens-png.
```

## Phase 3 · Pass card and points

```
Read design/docs/07-pass-card-and-points.md and design/09-source-reference/V4PassCard.dc.html (exact geometry). Build PassCard (active / progress) with the Konark wheel (24 spokes, lit = round(points/needed*24)), gold foil edge, sheen (disabled under Reduce Motion), and MiniWheel (56 and 30). Build the Passes tab (wallet stack, Filling up, How it works, Recent) and Pass at the counter (turning wheel, live clock, facts). Compare with 14-passes.png and 15-pass-at-counter.png.
```

## Phase 4 · Opening, onboarding and sign-in

```
Read design/docs/08-motion-and-opening-animation.md and open design/08-motion/HeyLane-Opening-Animation.html. Implement the opening exactly to the timeline using design/08-motion/logo-layers (cold start only; returning users get logo-only 0.9 s; Reduce Motion fallback). Then Welcome, Onboarding (3 slides), Phone login (+91), Verify code (auto-verify), Location permission (with "Choose my area instead"), Profile setup (contacts switch optional). Screens 01–06 in design/02-screens-png.
```

## Phase 5 · Home

```
Read design/docs/05-screens.md §7 and design/09-source-reference/HomeV3.dc.html. Build Home with the exact section order; the Upcoming card renders only when a booking exists (no placeholder). Points card shows the place closest to a pass. Compare with 07-home-with-booking.png and 07b-home-no-booking.png.
```

## Phase 6 · Lane Maps

```
Read design/docs/06-lane-maps.md. Integrate MapLibre with design/07-maps/heylane-map-day.style.json and -night.style.json (switch with system dark mode). Implement pins as native views from design/05-map-pins (dot ≤ z13, badge z14–16, points ring, friend avatar, selected pill, cluster r48, "you" puck), glass search + chips, controls, List button, synced photo-card carousel, place-selected sheet with route, and the Search screen (recent, picked-for-you with reasons, browse). Compare with 08*.png.
```

## Phase 7 · Place page and Lane Vibes

```
Read design/docs/05-screens.md §9–10 and the sources V4Place.dc.html, V4Vibes.dc.html. Build the place page (hero, quick-facts strip, pull-quote, Your pass here using PassCard, menu [behind a feature flag], offer ticket, Getting there, floating action dock above the tab bar) and Lane Vibes (circle/community tabs, new-vibe rings, featured vibe, alternating quote cards, places row, trust line).
```

## Phase 8 · Chat

```
Read design/docs/05-screens.md §12–13 and V4Chats.dc.html, V4Thread.dc.html. Build the chat list (places row with points rings, All/Unread/Bookings, rows with status tags) and the thread (glass header, pinned points bar with MiniWheel, bubbles, shared place card, structured reply card [feature flag], quick replies, composer). Tab bar hidden in the thread.
```

## Phase 9 · Profile, Rides, polish and QA

```
Build Profile and Rides (coming soon) from 16-profile.png and 11-rides-coming-soon.png. Then run the whole checklist in design/docs/11-accessibility-and-qa.md and the copy rules in design/docs/10-content-and-honesty-rules.md. Fix everything, then list anything that differs from the PNGs and why.
```

## Review loop

After each phase, ask Claude Code for screenshots of the changed screens at 390 × 844 next to the matching PNG, plus a list of differences. Fix the largest visible difference first: spacing, then type, then colour, then motion.
