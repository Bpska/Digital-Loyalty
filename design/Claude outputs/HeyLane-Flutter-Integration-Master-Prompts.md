# HeyLane Customer App — Flutter Integration Master Prompts

> **How to use:** Copy the `design/` folder from the Design Handoff into your Flutter app's root. Then paste each phase prompt below into your AI coding tool (Antigravity / Cursor / Claude Code) **one at a time**. Run the app and verify after each phase before moving to the next. Commit and tag after each: `git tag design-phase-0`, `design-phase-1`, etc.
>
> **Pre-requisite:** Add the `CLAUDE.md` file from the handoff folder to your Flutter project root so the AI tool reads it every session.

---

## PHASE 0 · FOUNDATIONS (Tokens, Theme, Fonts, Icons)

```
You are rebuilding the HeyLane customer app UI in Flutter. The design handoff is in `design/` at the project root.

STEP 1 — READ THESE FILES FIRST (do not skip):
- design/CLAUDE.md (non-negotiable rules)
- design/docs/01-design-language.md (the visual language)
- design/docs/02-foundations.md (colour, type, spacing, radius, glass, elevation)
- design/01-design-tokens/tokens.json (the ONLY source of truth for every value)

STEP 2 — CREATE THE THEME LAYER

Create these files from tokens.json. Use ONLY the values in that file — no hardcoded colours, no Material defaults leaking through.

A) lib/theme/heylane_colors.dart
   - An abstract class `HeyLaneColors` with static const Color fields for every token:
     — Brand: night (#0B3328), nightDeep (#071E18), nightSurface (#12332A), nightSoft (#1B4237), emerald (#007F5F), emeraldDark (#00654B), emeraldTint (#E3F0EA), gold (#F5B321), goldTint (#FDF1D3), goldInk (#6B4700), sos (#B53832)
     — Neutral: ink (#0D1714), ink2 (#3E4A45), ink3 (#4A5752), ink4 (#6B746F), paper (#F4F3EE), paper2 (#EFEDE5), segment (#E9E6DC), track (#EDEBE4), line (#E3E1D9), white (#FFFFFF), hairline (rgba(11,51,40,0.10)), hairlineStrong (rgba(11,51,40,0.14))
     — On-dark: text (#F4F3EE), textSoft (#CFE0D8), textMuted (#A9C4B9), hairline (rgba(244,243,238,0.12)), openGreen (#5FE0A8)
     — Status: open (#007F5F), badge (#C8352E), danger (#B53832)
     — Avatar palette: [#007F5F, #8A5A00, #0B3328, #3E4A45, #6B4700]

B) lib/theme/heylane_type.dart
   - Text styles using Google Fonts or bundled fonts:
     — Display font: "Bricolage Grotesque" (display-xl 44/44/700/-3%, display-l 34/38/600/-2%, title-1 28/32/600/-2%, title-2 22/26/600/-1%, title-3 20/24/600/-1%, quote 24/31/500/-1%)
     — Text font: "Geist" (body-l 16/24/400, body 15/22/400, body-s 14/20/400, label 13/18/600, caption 12/16/400, overline 12/16/700/+8%/UPPERCASE, tab 11/14/500 active:600, input 16/22/400)
     — Odia fallback: "Noto Sans Oriya"
   - IMPORTANT: Inputs must NEVER be below 16pt (iOS zoom prevention).

C) lib/theme/heylane_spacing.dart
   - Constants: s1=4, s2=8, s3=12, s4=16, s5=20, s6=24, s8=32, s10=40, s12=48
   - Layout: screenMargin=20, sectionGap=32, sectionGapLarge=40, safeTop=59, safeBottom=34, tabBarHeight=64, tabBarInsetSide=16, tabBarInsetBottom=20, contentBottomPadding=128, minTouch=44

D) lib/theme/heylane_radius.dart
   - xs=8, s=12, m=16, l=20, xl=24, xxl=28, full=999

E) lib/theme/heylane_elevation.dart
   - card: BoxShadow matching "0 0 0 1px rgba(11,51,40,0.10)" — use a Container with a Border instead of a shadow for the hairline
   - raised: hairline + BoxShadow(0,14,32, rgba(11,51,40,0.14))
   - floating: hairline + BoxShadow(0,14,34, rgba(11,51,40,0.20))
   - pin: hairline + BoxShadow(0,6,14, rgba(0,0,0,0.25))
   - passCard: BoxShadow(0,20,40, rgba(11,51,40,0.35))

F) lib/theme/heylane_glass.dart
   - Glass variants as data classes (fill Color, blur double, saturate double, highlight, edge):
     — light: white 62%, blur 24, saturate 1.8
     — lightControl: white 70%, blur 24, saturate 1.8
     — onPhoto: white 22%, blur 20, saturate 1.8, edge white 25%
     — dark: rgba(18,51,42,0.58), blur 24, saturate 1.8, highlight white 14%
     — fallback: rgba(251,250,246,0.96), blur 0 (for Reduce Transparency / low-end Android)
   - A GlassContainer widget that uses BackdropFilter + ImageFilter.blur and ColorFilter.matrix for saturation. Accepts a GlassVariant enum. Checks MediaQuery.accessibleNavigation or a custom "reduce transparency" check to swap to fallback.

G) lib/theme/heylane_motion.dart
   - Durations: instant=100ms, fast=180ms, base=240ms, slow=400ms, splash=1200ms
   - Curves: standard=Cubic(0.2,0,0,1), out=Cubic(0.215,0.61,0.355,1), inOut=Cubic(0.65,0,0.35,1)

H) lib/theme/heylane_theme.dart
   - A ThemeData builder that wires everything above into a Material ThemeData with:
     — scaffoldBackgroundColor = paper
     — colorScheme seeded from emerald but with surfaces overridden to paper/white
     — textTheme using the Bricolage/Geist styles
     — No Material defaults leaking (no purple, no blue, no default teal)

STEP 3 — FONTS
- Add Bricolage Grotesque and Geist to `assets/fonts/` (or use google_fonts package).
- Add Noto Sans Oriya for Odia text.
- Register them in pubspec.yaml.

STEP 4 — ICONS
- Copy `design/04-icons/svg/` into `assets/icons/` (keep the duotone/, outline/, duotone-on-dark/ subfolders).
- Add `flutter_svg` to pubspec.yaml.
- Create lib/widgets/heylane_icon.dart:
  — A widget `HeyLaneIcon(name, {size=24, variant=duotone|outline|onDark})` that loads `assets/icons/svg/{variant}/{name}.svg`.
  — Default variant = duotone.
  — The icon grid is 24×24, stroke 1.75, round caps/joins.
  — Gold fill (#F5B321) is on the meaningful part; stroke is night (#0B3328) for duotone, paper (#F4F3EE) for on-dark, and currentColor for outline.
- Register `assets/icons/` in pubspec.yaml.
- RULE: Never use Material Icons, SF Symbols, or emoji for any concept that has a HeyLane icon. The full list of 39 icons is in design/04-icons/icons.json.

STEP 5 — DEBUG SCREEN
- Create lib/screens/debug_design_system_screen.dart that shows:
  — Every colour token as a swatch with its name and hex
  — Every type style with its name and a sample sentence
  — Every spacing value
  — Every radius on a sample card
  — Every elevation level
  — Every glass variant on a coloured background
  — Every icon (all 39) in duotone variant
- Wire this as a temporary route so you can verify everything before moving on.

STEP 6 — VERIFY
- Run the app. Open the debug screen. Check:
  — paper background is #F4F3EE (warm, NOT pure white)
  — emerald is #007F5F
  — gold is #F5B321
  — Bricolage Grotesque renders for display styles
  — Geist renders for body styles
  — All 39 icons load without errors
  — Glass blur works on a photo background
- Commit and tag: git tag design-phase-0
```

---

## PHASE 1 · NAVIGATION & THE FLOATING GLASS TAB BAR

```
READ FIRST:
- design/docs/03-navigation-tab-bar.md
- design/03-components-png/tab-bar-spec-glass-variants.png
- design/03-components-png/tab-bar-home.png, tab-bar-maps.png, tab-bar-chat.png, tab-bar-passes.png

BUILD THE APP SHELL with these exact specs:

1. SCAFFOLD
   - 4 tabs: Home, Lane Maps, Chat, Passes
   - Each tab preserves its scroll position and navigation stack (use a persistent navigator per tab, or AutomaticKeepAliveClientMixin)
   - Profile is NOT a tab — it pushes from the avatar on Home/Map search bar
   - Search is NOT a tab — it pushes from the search field on Home/Map

2. THE FLOATING GLASS TAB BAR (build as a custom widget, not BottomNavigationBar)
   - Shape: full pill (borderRadius: 999), height 64, inner padding 6
   - Position: 16px from left and right edges, 20px above the bottom safe area (home indicator at 34px)
   - Fill: GlassContainer with the "light" variant (white 62%, blur 24, saturate 180%)
   - Edges: inner top highlight rgba(255,255,255,0.9) as a top border, inner edge rgba(255,255,255,0.55), outer hairline rgba(11,51,40,0.08)
   - Shadow: BoxShadow(0, 14, 34, rgba(11,51,40,0.20))
   - 4 items in equal columns:
     — Icon: HeyLaneIcon 24px, above a label (Geist 11/14, weight 500)
     — Gap between icon and label: 2px
     — Active state: emerald #007F5F icon (duotone with gold fill) + label weight 600, inside a lens pill background rgba(0,127,95,0.13) that fills the column
     — Inactive state: outline icon only, colour #3E4A45, label weight 500
   - Red unread badge: #C8352E, height 16, min-width 16 (wider for 2+ digits), 10pt bold white text, positioned top-right of the Chat icon. Show ONLY for unread chat count.
   - Tab icons: tab-home, tab-lane-maps, tab-chat, tab-passes from the icon set

3. TAB BAR VARIANTS
   - Day (over content): light glass as described above
   - Night (over the night map): dark glass rgba(18,51,42,0.58), blur 24, saturate 180%; inactive icons #C9DCD3; active = gold #F5B321 with lens rgba(245,179,33,0.16)
   - Fallback (Reduce Transparency / low-end): paper 96% (#FBF9F4 at 96% opacity), no blur, same geometry and shadows

4. BEHAVIOUR
   - Always visible on tab roots AND on pushed screens (Place page, Vibes, Profile, Rides)
   - Hidden ONLY on full-screen flows: onboarding, sign-in, chat thread, pass at counter
   - Content scrolls UNDER the bar (visible through blur). Every scroll view has 128px bottom padding.
   - Tapping the active tab: scroll to top, then pop to root
   - Tab switch animation: the lens pill slides between tabs (240ms, standard easing Cubic(0.2,0,0,1)); icon fill crossfades; trigger a light haptic (HapticFeedback.lightImpact)

5. SAFE AREAS
   - Top: 59px (Dynamic Island). Nothing tappable above this.
   - Bottom: 34px (home indicator). The tab bar sits 20px above this.
   - On Android: also respect system gesture insets.

6. PLACEHOLDER SCREENS
   - Create a simple placeholder for each tab (just the tab name centred) so you can test navigation.
   - Add push routes for: PlacePage, VibesPage, ProfilePage, RidesPage, SearchPage (tab bar visible), and ChatThreadPage, PassAtCounterPage (tab bar hidden).

7. COMPARE with the PNGs:
   - design/03-components-png/tab-bar-home.png (Home active, day)
   - design/03-components-png/tab-bar-maps.png (Lane Maps active, day)
   - design/03-components-png/tab-bar-chat.png (Chat active with badge)
   - design/03-components-png/tab-bar-passes.png (Passes active)
   - design/03-components-png/tab-bar-spec-glass-variants.png (all 4 variants side by side)

Commit and tag: git tag design-phase-1
```

---

## PHASE 2 · CORE COMPONENTS

```
READ FIRST:
- design/docs/04-components.md
- design/03-components-png/ (all files)
- design/02-screens-png/ (scan through to see components in context)

Build each component ONCE in lib/widgets/, with a preview, then reuse everywhere.

BUTTONS (lib/widgets/heylane_button.dart)
- Primary (light surface): night #0B3328 OR emerald fill, white text 17/600, height 56 (52 in sheets), radius 18. ONLY ONE primary button per view.
- Primary (dark surface): gold #F5B321 fill, night text. Used on: Welcome (Get started), Rides (Join early list), booking cards.
- Secondary: white fill, 1px hairline border, ink text, height 48-52. Used for: Go, Save, "Choose my area instead".
- On-dark secondary: rgba(244,243,238,0.1) fill with 1pt light edge. Used on booking cards (Directions).
- Icon button: 44px circle, white with hairline (on light) or glass (on map/photo). For: back, share, save, search.
- Text button: emerald #007F5F, 15/600, min height 44. For: Skip, Edit, Clear, Cancel.
- Destructive: text #B53832. For: Log out only.
- ALL buttons: labels start with a verb ("Send code", not "Submit"). Never use "OK" or "Submit".
- Pressed state: scale to 0.97 over 100ms (use Transform.scale with an AnimatedBuilder).

CHIPS (lib/widgets/heylane_chip.dart)
- Filter chip: height 36-40, full pill, 16-18 icon + 13.5 label.
  Off: glass or white. On: night fill, white text (gold fill + night text on dark surfaces).
- Status chip: height 24, radius 8. Green=Table/Booking, Gold=Preorder, Night+gold text=Member.

SEGMENTED CONTROL (lib/widgets/heylane_segmented_control.dart)
- Track: segment #E9E6DC, height 40-44. Selected segment: white pill with soft shadow. Animate the selection (240ms standard).

CARDS (lib/widgets/)
- ContentCard: white, radius 20-24, hairline, padding 16-20
- BrandPanel: night, radius 24-26, padding 20-22, text in onDark colours
- QuoteCard: alternating night/white, Bricolage 20/27 quote, gold closing quote mark "❞" (this is text, not emoji), place strip at bottom
- PhotoCard (map carousel): 304×118, padding 12, photo 94 square radius 16, category badge, name, meta, social row, points bar
- FeaturedVibe: 430 tall, full photo, gradient to night, glass place bar at bottom
- OfferTicket: gold fill, 104 tall, perforation (24pt paper-coloured circles at top/bottom of dashed divider)
- QuickFactsStrip: white raised card, 76 tall, 3 columns split by hairlines, overlaps hero photo by 36px

INPUTS (lib/widgets/)
- TextInput: height 52-60, radius 16-18, white, text 16+. Visible label above (13/600). Focus: 2px emerald ring + soft emerald shadow.
- PhoneInput: country segment "IN +91 ⌄" + number field. Numeric keyboard.
- CodeInput: 6 boxes, 60 tall, gap 8. Current box has emerald ring + caret. Auto-fill from SMS (use sms_autofill or similar).

LISTS (lib/widgets/)
- ListRow: 52-80 tall, photo/icon tile left, chevron right, inset hairline divider.
- SettingsGroup: white radius-22 container with caps overline header. Rows inside with inset dividers.

AVATARS (lib/widgets/heylane_avatar.dart)
- Initials: use the avatar palette from tokens (5 colours, pick by hash of name).
- Points ring: conic emerald arc showing progress. Full gold when pass is active.
- New-vibe ring: gold-to-emerald sweep. Seen = grey ring.
- Stacked: overlap by -6 to -8, 2px background ring.

SHEETS (lib/widgets/heylane_sheet.dart)
- Radius 28 top, 36×5 handle, padding 20.
- Detents for the map: peek, mid (top at 372), full.

PROGRESS
- ProgressBar: 6-8 tall on track #EDEBE4. Emerald fill on light, gold on dark.

BADGES
- CountBadge: red #C8352E, unread only.
- SoonBadge: gold pill, "SOON". Rides only.
- SampleBadge: small neutral pill, "Sample". On any example data.

SKELETONS & STATES (lib/widgets/)
- SkeletonLoader: shimmer rectangles matching each layout. Show for loads >1s.
- EmptyState: icon + heading + body + single primary button. No colourful illustrations.
- ErrorState: explain what happened, offer retry. Never blame the user.
- OfflineBanner: top banner. Cached content stays readable below it.

EVERY list in the app must have all 4 states: loading (skeleton), empty, error, offline.

Commit and tag: git tag design-phase-2
```

---

## PHASE 3 · PASS CARD & POINTS (THE KONARK WHEEL)

```
READ FIRST:
- design/docs/07-pass-card-and-points.md
- design/03-components-png/pass-card-active.png
- design/03-components-png/pass-card-progress.png
- design/09-source-reference/V4PassCard.dc.html (open in a text editor for exact geometry)

THE KONARK WHEEL — the signature visual of HeyLane.

1. PassCard widget (lib/widgets/pass_card.dart) — 343×216, credit-card ratio
   - Shape: radius 24, clipped
   - Background (active): radial gradient #145A45 → #0B3328 → #082920 (light from top-right)
   - Background (progress): radial #12392F → #0D2A23 → #0A231D
   - Edge: active = 1.5px gold foil #E8B547 + top highlight; progress = 1px white 14%
   - THE WHEEL (use CustomPainter):
     — Centre at (268, 118) relative to the card
     — Outer rim radius 70, inner rim radius 62
     — 24 spokes from r24 to r58, strokeWidth 3, StrokeCap.round
     — Lit spokes: gold #F5B321. Unlit: white at 14% opacity
     — Number of lit spokes = (points / pointsNeeded * 24).round()
     — Start at 12 o'clock, go clockwise
     — Hub: radius 20 with gold edge, centre dot radius 5
     — Active card = all 24 lit
   - Header: place photo 36 circle (gold ring when active), place name 15/600, kind in caps 11.5 ("CAFÉ PASS"), HeyLane symbol top-right white
   - Main text:
     — Active: "MEMBER" (gold, caps, +16% tracking), member name Bricolage 22/700, "Pass active"
     — Progress: "BUILDING UP", points Bricolage 40/700, "of X points"
   - Footer: "BENEFIT" + benefit text. Right: validity (active) or "N to go" (progress)
   - SHEEN (active only): a 70px diagonal light band sweeps across every 3.6s using an AnimationController. DISABLE when MediaQuery.disableAnimations (Reduce Motion).
   - Shadow: passCard elevation from tokens

2. MiniWheel widget (lib/widgets/mini_wheel.dart)
   - Sizes: 56 (lists) or 30 (chat header), on a night disc
   - Same spoke logic, scaled proportionally
   - Used in: chat list avatar ring (conic emerald arc → full gold), passes list rows

3. PASSES TAB (lib/screens/passes_screen.dart)
   - Title "Passes" (display-l) + summary line + "Find places" text button
   - Wallet stack: active card in front, 2 behind at scale 0.97/0.94, offset 56-64px so headers show. Tapping brings a card forward. Tapping the active card opens pass-at-counter.
   - "Tap a card to show it at the counter"
   - "Filling up" section: mini wheel rows with place name, points, progress %
   - "Fill the wheel, get the pass" — 3-step explanation
   - "Recent" timeline
   - Compare with: design/02-screens-png/14-passes.png

4. PASS AT COUNTER (lib/screens/pass_at_counter_screen.dart) — FULL SCREEN (tab bar hidden)
   - Background: nightDeep #071E18
   - A large wheel turns slowly behind the card (24s per rotation, linear). Use a RotationTransition.
   - "Live · hh:mm:ss" chip ticking every second (green dot + emerald chip)
   - The active pass card at 1.04 scale
   - "Show this at billing"
   - Facts: visits count, minimum bill (₹), time left
   - "Message the place" button, "Pass terms" text button
   - Reduce Motion: wheel does NOT spin, sheen is off
   - Compare with: design/02-screens-png/15-pass-at-counter.png

COPY RULES:
- Show only what the business set: points needed, benefit, validity, minimum bill
- Mark example programmes "Sample programme" with a SampleBadge
- NEVER show a rupee-to-points rate
- Say "Points added · 5th visit" (not a conversion rate)
- "Rewards never depend on a positive review"

Commit and tag: git tag design-phase-3
```

---

## PHASE 4 · OPENING, ONBOARDING & SIGN-IN

```
READ FIRST:
- design/docs/08-motion-and-opening-animation.md
- Open design/08-motion/HeyLane-Opening-Animation.html in a browser to see the target animation
- design/08-motion/logo-layers/ (ribbon + 7 letter layers)
- design/02-screens-png/01-opening-*.png through 06-profile-setup.png

1. OPENING ANIMATION (cold start, new users)
   Timeline — implement with an AnimationController sequence:
   - 0.04–0.59s: Ribbon (logo symbol) reveals from centre with a ClipRect whose heightFactor animates; opacity settled by 0.22s. Easing: inOut Cubic(0.65,0,0.35,1)
   - 0.22–0.92s: H, e, y, L, a, n, e each wipe up from bottom and rise 5pt. Staggered 45ms apart, 0.43s each. Easing: out Cubic(0.215,0.61,0.355,1)
   - 1.25–1.75s: "Your city remembers you." fades up 8pt (new users only). Easing: out
   - 2.20–2.90s: Night-green circle grows from ribbon centre to fill screen. Easing: inOut
   - 2.90–3.40s: Welcome content fades up 16pt. Easing: out
   
   Logo placement: width 280, centred, top 393 on 844 screen. Background: paper #F4F3EE.
   
   Use the vector logo layers from design/08-motion/logo-layers/ as assets.

2. RETURNING USERS: logo build only (~0.9s) → 200ms cross-fade to Home. Preload Home data behind it. Never block >1.6s.

3. REDUCE MOTION: show the final assembled logo instantly → 200ms cross-fade. No circle reveal.

4. WELCOME SCREEN (design/02-screens-png/01-opening-4-welcome.png)
   - Background: night map at 55% opacity under a vertical gradient
   - Language switch: "English · ଓଡ଼ିଆ"
   - White HeyLane symbol
   - "Your city remembers you." — display-l
   - Value proposition line
   - Gold "Get started" button (Primary on dark)
   - Outline "I already have an account" button (on-dark secondary)
   - Tab bar HIDDEN

5. ONBOARDING (design/02-screens-png/02-onboarding.png)
   - 3 swipeable slides with PageView. Back + Skip buttons.
   - Slide 1: places and Lane Maps. Slide 2: "Your circle first" (shown in PNG). Slide 3: points and passes ("Fill the wheel").
   - Illustrations built from real app card widgets, not drawings.
   - Pill page indicator + "Next" button.
   - Tab bar HIDDEN

6. PHONE LOGIN (design/02-screens-png/03-login-phone.png)
   - Symbol, "What's your number?"
   - PhoneInput with IN +91 picker
   - "Send code" primary button
   - "Continue with Google" secondary button
   - Terms & Privacy link (body-s, ink3)
   - Tab bar HIDDEN

7. VERIFY CODE (design/02-screens-png/04-verify-code.png)
   - CodeInput (6 boxes)
   - "Reading the code from SMS…" with a spinner
   - "Resend in 0:24" countdown, then "Resend" text button
   - "Verify" primary button
   - Auto-verify once 6 digits entered (don't wait for button tap)
   - Tab bar HIDDEN

8. LOCATION PERMISSION (design/02-screens-png/05-location-permission.png)
   - Map preview with 5km radius ring
   - "within 5 km, only while the app is open"
   - "Allow location" primary button → triggers system permission dialog
   - "Choose my area instead" secondary button → manual area picker (app stays usable without location)
   - Tab bar HIDDEN

9. PROFILE SETUP (design/02-screens-png/06-profile-setup.png)
   - Progress indicator
   - Name field, photo picker, area dropdown
   - Optional "Find friends on HeyLane" switch (contacts permission) with reason text
   - "Start exploring" primary button
   - Tab bar HIDDEN

Compare every screen with its PNG at 390×844.
Commit and tag: git tag design-phase-4
```

---

## PHASE 5 · HOME SCREEN

```
READ FIRST:
- design/docs/05-screens.md §7 (Home)
- design/09-source-reference/HomeV3.dc.html (open in a text editor for exact layout values)
- design/02-screens-png/07-home-with-booking.png
- design/02-screens-png/07b-home-no-booking.png

Build lib/screens/home_screen.dart with these sections IN THIS EXACT ORDER:

1. HEADER
   - Left: HeyLane symbol (small, paper stroke on white)
   - Centre: "Showing places near" caption + "Patia, Bhubaneswar ⌄" (tappable, opens area picker)
   - Right: profile avatar (tappable, pushes to Profile screen)

2. GREETING
   - "Good evening, Chinmay" (title-1 Bricolage). Time-based: morning/afternoon/evening.
   - "What's good around Patia tonight?" (body, ink3)

3. SEARCH ENTRY
   - A tappable fake search field: search icon + "Try "filter coffee" or a place" placeholder
   - Tapping opens the Search screen (pushed, tab bar stays visible)

4. CATEGORY TILES — 2 rows × 4 columns
   - Each tile: 64px white square with hairline, radius 20, category icon (30px duotone) centred, label below (caption)
   - Categories: Cafés, Restaurants, Stays, Grocery, Pharmacies, Clinics, Salons, Rides
   - Rides tile: night fill, paper stroke icon, "SOON" gold badge top-right
   - Tapping a category navigates to Lane Maps with that filter pre-applied

5. UPCOMING (CONDITIONAL — only when a real booking exists)
   - Section header: "Upcoming" title-3 + "All bookings" emerald text button
   - A BrandPanel card (night) with:
     — Date badge (day name + number, gold accent)
     — Booking type icon + "Stay reservation · in 5 days"
     — Place name (title-2 on-dark), details, confirmed status
     — "Message" primary-on-dark button + "Directions" secondary-on-dark button
   - If NO booking exists: do NOT render this section at all. No placeholder, no empty state.

6. YOUR POINTS & PASSES
   - Section header: "Your points & passes" title-3 + "at N places" ink3
   - "CLOSEST TO A PASS" overline
   - First place: photo, name, pass type, points (Bricolage 28/700 emerald) + "/X", progress bar, explanation line
   - 2 more places as compact list rows with mini wheels or point counts, status chips (Member/progress)
   - "View all points & passes >" emerald text button

7. AROUND YOU
   - Section header: "Around you" title-3 + "within 5 km" ink3
   - A small map preview (radius xl, 180px tall) showing nearby pins
   - Below the map: a tappable strip "Open Lane Maps · N places with your points nearby" with an emerald circle arrow
   - Tapping opens Lane Maps tab

8. FROM YOUR CIRCLE
   - Section header: "From your circle" title-3 + "Lane Vibes" emerald text button
   - Horizontal scroll of photo vibe cards:
     — Large photo with place name overlay at bottom
     — Below: avatar + "Name · your contact/area" + the quote text (body-s)
   - Tapping opens Lane Vibes

STATES:
- Loading: show skeletons matching each section's layout
- Error: error state with retry
- Offline: banner at top, cached content still visible

Bottom padding: 128px so the last vibe card clears the tab bar.
Compare with BOTH PNGs (with and without booking).
Commit and tag: git tag design-phase-5
```

---

## PHASE 6 · LANE MAPS

```
READ FIRST:
- design/docs/06-lane-maps.md (the full map spec)
- design/07-maps/heylane-map-day.style.json and heylane-map-night.style.json
- design/05-map-pins/ (all SVGs and PNGs)
- design/03-components-png/map-pin-system.png
- design/02-screens-png/08-lane-maps-explore.png, 08b-search.png, 08c-place-selected.png, 08d-night.png

DEPENDENCIES: Add maplibre_gl (or maplibre_flutter_gl) to pubspec.yaml.

1. MAP SETUP
   - Use MapLibre GL with the custom style JSONs from design/07-maps/
   - Day style by default; switch to night when system dark mode is on
   - Copy the style JSONs into assets/maps/
   - Tiles: OpenFreeMap vector tiles (OpenMapTiles schema)
   - Attribution: "© OpenStreetMap contributors" bottom-left, above the card carousel
   - Settings: no 3D buildings, max zoom 18, pitch locked to 0
   - Cache Bhubaneswar area tiles for offline
   - Target: 60fps pan/zoom on mid-range Android

2. PINS (draw as native marker views, not map symbols, so they can animate)
   Use the SVGs from design/05-map-pins/:
   - Zoom ≤13: dot (12pt, emerald; gold if user has points/pass), 2pt white edge
   - Zoom 14-16: badge pin (40pt white rounded square radius 14, category icon 24, short tail, ground shadow). Touch area 44pt.
   - Has points/pass variant: gold 2.5pt ring, gold tail, night medallion with gold star
   - Friends-went variant: 22pt avatar bottom-left. Max 2 extra marks per pin.
   - Selected: grows into night pill (photo 36 with gold ring, name 14/600, "650 m · Open"). Ground ring. 180ms animation.
   - Cluster: 48pt night circle, gold number, 4pt white ring. Merge radius 48pt. Tap zooms to fit.
   - "You" puck: gold-ringed night puck with heading cone. NOT Google's blue dot.
   - Only render pins within viewport + 20%

3. GLASS CONTROLS
   - Search bar: glass lightControl, height 52, radius 18. Search icon + "Search Patia" + profile avatar. Positioned at safeTop (59px).
   - Filter chips: glass, height 40, horizontal scroll. "Open now", "Circle's picks", "My passes", then one per category. Active = night fill.
   - Top scrim: gradient behind controls for readability
   - Map controls: 44px glass circles (layers, locate), right side, above cards
   - List button: glass pill "List · N places", left side, above cards

4. PHOTO CARD CAROUSEL
   - Cards: 304×118, horizontal snap scroll, 12px above tab bar
   - Each card: photo 94px square radius 16, category badge, place name, meta line, social row (stacked friend avatars + "N people you know"), points progress bar
   - Synced with pins: swiping a card selects its pin and pans to it; tapping a pin scrolls to its card

5. PLACE SELECTED STATE
   - Camera eases so selected pin sits ~30% from top
   - Dotted emerald walking route from "you" to place
   - Sheet rises to mid detent (top at 372):
     — 2 photos + "N photos" link
     — Name, area, "Open till ..."
     — Share + Close buttons
     — Chips: walk time, your points
     — Actions: "Message" (emerald primary), "Go" (secondary), "Save" (secondary)
     — Friend quote below

6. SEARCH SCREEN (pushed, tab bar visible)
   - Focused field with emerald ring + "Cancel"
   - Quick chips: Open now, Circle's picks, My passes
   - RECENT: clock icon, query, area, "Clear" text button
   - PICKED FOR YOU: photo, name, distance, and a REASON ("Ananya and 2 others have been", "Your circle's favourite this week", "220 points here already")
   - BROWSE: scrolling row of category tiles
   - As-you-type: autocomplete with bold matched portion, live results

Compare with all 4 map PNGs. Commit and tag: git tag design-phase-6
```

---

## PHASE 7 · PLACE PAGE & LANE VIBES

```
READ FIRST:
- design/docs/05-screens.md §9 (Place) and §10 (Vibes)
- design/09-source-reference/V4Place.dc.html, V4Vibes.dc.html
- design/02-screens-png/09-place-page.png, 10-lane-vibes.png

1. PLACE PAGE (lib/screens/place_page_screen.dart) — tab bar VISIBLE
   Sections top to bottom:
   
   a) HERO: 500pt photo with glass back/share/save buttons (icon buttons, glass onPhoto variant), category eyebrow, place name (display-xl Bricolage), photo dots indicator
   
   b) QUICK-FACTS STRIP: white raised card, 76 tall, 3 columns split by hairlines, overlapping hero by 36px. Columns: walk time (walk icon + "8 min"), Open status (green dot + "Open till 11 pm"), your points (gold + "640 your points")
   
   c) FRIEND PULL-QUOTE: Bricolage quote style, friend avatar + name + "your contact · 2 weeks ago". Below: "3 people you know have been" with stacked avatars.
   
   d) YOUR PASS HERE: the PassCard widget (progress state) + "Fill the wheel, get the pass" explanation
   
   e) PEOPLE ORDER (menu): BEHIND A FEATURE FLAG. If flag is off, skip this section entirely.
   
   f) OFFER TICKET: gold OfferTicket card with the perforation pattern
   
   g) GETTING THERE: small map preview, walking route, hours table, address with copy button
   
   h) FLOATING ACTION DOCK: a second glass pill, 12px above the tab bar, same glass recipe, height 64. Contains:
      — "Message <place>" emerald primary button (fills most of the width)
      — Directions: 44px night-green circle button with directions icon
   
   Compare with: design/02-screens-png/09-place-page.png

2. LANE VIBES (lib/screens/vibes_screen.dart) — pushed from Home, tab bar VISIBLE
   Sections:
   
   a) Title "Lane Vibes" (display-l) + "Share a vibe" text button
   
   b) Segmented control: "Your circle" / "Community" with a "3 new" count badge
   
   c) Friends row: horizontal scroll of avatars with new-vibe rings (gold-emerald sweep). Tapping opens their vibe.
   
   d) Featured photo vibe: FeaturedVibe card (430 tall, full photo, gradient, glass place bar)
   
   e) Alternating quote cards: QuoteCard (night / white alternating), Bricolage 20/27 quote text, gold closing quote mark, place strip at bottom (photo + name + distance)
   
   f) "Your circle keeps going back": horizontal photo row of places
   
   g) Trust line: "Rewards never depend on a positive review" — centred, body-s, ink3
   
   Compare with: design/02-screens-png/10-lane-vibes.png

Commit and tag: git tag design-phase-7
```

---

## PHASE 8 · CHAT

```
READ FIRST:
- design/docs/05-screens.md §12 (Chat list) and §13 (Chat thread)
- design/09-source-reference/V4Chats.dc.html, V4Thread.dc.html
- design/02-screens-png/12-chat-list.png, 13-chat-thread.png

1. CHAT LIST (lib/screens/chat_list_screen.dart) — tab bar VISIBLE
   
   a) Title "Chat" (display-l) + search icon button + new-chat icon button (top-right)
   
   b) YOUR PLACES row: horizontal scroll of place avatars with points rings (conic emerald arc, gold when pass active). Tapping opens that chat.
   
   c) Segmented control: All / Unread / Bookings
   
   d) Chat rows (ListRow style):
      — Place photo (with points ring)
      — Place name (label weight), time (caption, ink3, right-aligned)
      — Last message preview (body-s, ink3, single line)
      — Unread: blue dot left of the message OR count badge
      — Status tag chip: "Table · Tonight 8:00" (green), "Preorder ready" (gold), "Member" (night+gold)
   
   e) States: loading skeletons, empty ("Message a place from its page or the map" + "Find places" button), error, offline

2. CHAT THREAD (lib/screens/chat_thread_screen.dart) — FULL SCREEN (tab bar HIDDEN)
   
   a) Glass header: back button, place avatar with points ring, place name, "Open" status dot, info button. Glass light variant.
   
   b) Pinned points bar: "640 / 1,000 points here · 360 to your Café pass" with a MiniWheel (30px)
   
   c) Message bubbles:
      — User bubbles: night #0B3328 fill, paper text, right-aligned, radius 20 (top-right sharp)
      — Place bubbles: white fill, hairline, left-aligned, radius 20 (top-left sharp)
      — Shared place card: photo + name + "From Lane Maps" tag
   
   d) STRUCTURED REPLY CARD (BEHIND FEATURE FLAG):
      — "Table held" card with: party size, time, "held till" time
      — "Directions" and "Running late" action buttons
   
   e) Quick replies: horizontal chip scroll ("Thank you!", "Make it 5 people", "Is parking nearby")
   
   f) Composer: input field with send button, same input style as other fields (16pt+, emerald focus ring)
   
   g) Bottom safe area: respect keyboard insets, no tab bar

Compare with both PNGs. Commit and tag: git tag design-phase-8
```

---

## PHASE 9 · PROFILE, RIDES, POLISH & QA

```
READ FIRST:
- design/docs/05-screens.md §16 (Profile) and §11 (Rides)
- design/docs/11-accessibility-and-qa.md (the full checklist)
- design/docs/10-content-and-honesty-rules.md
- design/02-screens-png/16-profile.png, 11-rides-coming-soon.png

1. PROFILE (lib/screens/profile_screen.dart) — pushed from Home avatar, tab bar VISIBLE
   - Avatar (large, with initials or photo), name, area, "Member since Nov 2026"
   - 3 stat tiles in a row: "Places visited", "Active pass", "Vibes shared"
   - YOUR ACTIVITY section (SettingsGroup): Saved places, Your vibes, Points history — each as a ListRow with chevron
   - SETTINGS section: Language (English), Contacts on HeyLane (On/Off), Location (While using), Phone number (+91 ****4821)
   - HELP section: Support, Terms & Privacy
   - "Run a business?" link to HeyLane Business
   - "Log out" destructive text button
   - Version line at bottom (caption, ink4)

2. RIDES (lib/screens/rides_screen.dart) — pushed from Home category tile, tab bar VISIBLE
   - Night background with gold auto-rickshaw icon (cat-ride, duotone-on-dark, large)
   - "COMING SOON" (gold, overline style)
   - "Rides are coming to Bhubaneswar" (title-1, on-dark text)
   - "Autos and cabs from drivers who pay one monthly fee, not a cut of every trip" (body-l, on-dark textSoft)
   - Trip-share note with plan icon
   - "Join the early list" primary-on-dark (gold) button
   - DO NOT show any booking UI, fare calculator, or ride interface

3. FULL QA CHECKLIST — go through every item:
   
   ACCESSIBILITY:
   - [ ] Touch targets: ≥44pt iOS / ≥48dp Android, ≥8pt spacing between targets
   - [ ] Contrast: body text 4.5:1, large text/icons 3:1 (including text on glass and photos)
   - [ ] Minimum text: 11pt; inputs: 16pt
   - [ ] Dynamic Type / font scale to 200% without clipping
   - [ ] Safe areas: 59 top, 34 bottom, Android gesture insets
   - [ ] Every icon-only button has a semantic label
   - [ ] Decorative images marked semanticsLabel: null / excludeFromSemantics: true
   - [ ] Pins read as "Example Café, café, 650 m, open, you have 640 points"
   - [ ] Wheel reads as "640 of 1,000 points"
   - [ ] Reduce Motion: no sheen, no wheel spin, no circle reveal — cross-fades only
   - [ ] Reduce Transparency: solid fallback for all glass
   - [ ] Colour is never the only signal (always paired with text or icon)
   
   LAYOUT:
   - [ ] Every screen matches its PNG at 390 wide
   - [ ] Small phone (360×640): no clipping, no horizontal scroll
   - [ ] Large phone (430×932): no clipping
   - [ ] Last item on every scroll view clears the floating tab bar (128px bottom padding)
   - [ ] Dark mode: night map + dark tab bar variant
   
   CONTENT:
   - [ ] No star ratings, review counts, or "best" claims anywhere
   - [ ] No wallet balance, rupee-to-points rate, delivery, notifications, reminders, or free rides shown
   - [ ] "Rides" shows only "Coming soon"
   - [ ] All example data has a "Sample" badge
   - [ ] All proposed features (menu, structured chat cards, live pass) are behind feature flags
   - [ ] Copy uses verbs ("Send code" not "Submit"), no "OK", no exclamation marks in UI
   - [ ] Odia strings: plan for +30% length
   
   PERFORMANCE:
   - [ ] Cold start to interactive: <2s
   - [ ] Opening animation: ≤1.6s
   - [ ] Map: 60fps on mid-range Android
   - [ ] Location denied: app works with manual area selection
   - [ ] Contacts off: Vibes defaults to Community with a prompt
   
   SCREEN READER PASS:
   - [ ] TalkBack and VoiceOver work on: sign-in, Home, Map, Place, Chat, Passes
   
   GREP for stray values:
   - Run a project-wide search for any hardcoded hex colour not in tokens.json
   - Run a project-wide search for MaterialIcons or CupertinoIcons usage for concepts that have HeyLane icons
   - Report any findings

Compare Profile and Rides with their PNGs.
Commit and tag: git tag design-phase-9
```

---

## AFTER ALL PHASES

Once all 9 phases are tagged, do a final review:

1. Run through every screen on a 390-wide simulator/device
2. Take screenshots and compare side-by-side with every PNG in `design/02-screens-png/`
3. List any remaining differences and fix the largest ones first: spacing → type → colour → motion
4. Final commit and tag: `git tag design-v4-complete`
