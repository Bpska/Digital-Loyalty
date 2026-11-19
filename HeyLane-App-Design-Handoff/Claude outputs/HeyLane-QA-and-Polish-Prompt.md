# HeyLane — Post-Build QA & Polish Prompt

Paste this into your AI coding tool after all 9 design phases are complete.

---

```
You have finished building all 9 design phases of the HeyLane Flutter app. Now run the full QA and polish pass. The design PNGs are in design/02-screens-png/ and the rules are in design/CLAUDE.md.

DO EVERY STEP BELOW. Do not skip any.

═══════════════════════════════════════
PART 1 — SCREENSHOT COMPARISON (most important)
═══════════════════════════════════════

For EACH of these 23 screens, open it in a 390×844 simulator/preview and compare pixel-by-pixel with the matching PNG in design/02-screens-png/:

01. Opening logo → 01-opening-1-logo.png
02. Opening ribbon → 01-opening-2-ribbon-reveal.png
03. Opening letters → 01-opening-3-letter-wipe.png
04. Welcome → 01-opening-4-welcome.png
05. Onboarding → 02-onboarding.png
06. Phone login → 03-login-phone.png
07. Verify code → 04-verify-code.png
08. Location permission → 05-location-permission.png
09. Profile setup → 06-profile-setup.png
10. Home (with booking) → 07-home-with-booking.png
11. Home (no booking) → 07b-home-no-booking.png
12. Lane Maps explore → 08-lane-maps-explore.png
13. Map search → 08b-search.png
14. Map place selected → 08c-place-selected.png
15. Map night → 08d-night.png
16. Place page → 09-place-page.png
17. Lane Vibes → 10-lane-vibes.png
18. Rides → 11-rides-coming-soon.png
19. Chat list → 12-chat-list.png
20. Chat thread → 13-chat-thread.png
21. Passes → 14-passes.png
22. Pass at counter → 15-pass-at-counter.png
23. Profile → 16-profile.png

For each screen, list every difference you find in this priority order:
1. SPACING — wrong margins, padding, gaps, positions
2. TYPE — wrong font, size, weight, line height, letter spacing, colour
3. COLOUR — wrong fill, border, background, opacity
4. SHAPE — wrong radius, size, aspect ratio
5. MOTION — wrong duration, easing, or missing animation

Fix the top 3 most visible differences per screen before moving on.

═══════════════════════════════════════
PART 2 — GREP AUDIT (catch stray values)
═══════════════════════════════════════

Run these searches across the entire lib/ folder and fix every hit:

A) HARDCODED COLOURS — search for any Color(0x...) or Color.fromARGB or # hex that is NOT using a HeyLaneColors constant. Every colour must come from heylane_colors.dart. The ONLY allowed colours in tokens.json are:
   #0B3328, #071E18, #12332A, #1B4237, #007F5F, #00654B, #E3F0EA,
   #F5B321, #FDF1D3, #6B4700, #B53832, #0D1714, #3E4A45, #4A5752,
   #6B746F, #F4F3EE, #EFEDE5, #E9E6DC, #EDEBE4, #E3E1D9, #FFFFFF,
   #C8352E, #5FE0A8, #CFE0D8, #A9C4B9, #FBF9F4
   Plus rgba values from glass and elevation specs.
   ANYTHING ELSE is wrong. Replace it with the nearest token.

B) MATERIAL ICONS — search for Icons. (the Material Icons class). If ANY of the 39 HeyLane icon concepts are using Material Icons instead of HeyLaneIcon, replace them. The 39 concepts are listed in design/04-icons/icons.json.

C) CUPERTINO ICONS — search for CupertinoIcons. Same rule.

D) EMOJI IN UI — search for emoji characters used as icons. Replace with the HeyLane icon equivalent.

E) HARDCODED FONT NAMES — search for fontFamily: outside of heylane_type.dart. All font references must go through the type system.

F) HARDCODED RADII — search for BorderRadius.circular( with a number that isn't from HeyLaneRadius. Every radius must use a token: 8, 12, 16, 20, 24, 28, or 999.

G) FORBIDDEN CONTENT — search for these strings that must NEVER appear in the UI:
   - "star" or "rating" or "★" or "⭐" (no star ratings)
   - "review" followed by a number (no review counts)
   - "wallet" or "balance" (no wallet)
   - "delivery" or "deliver" (no delivery)
   - "notification" or "remind" (no notifications/reminders)
   - "free ride" (no free rides)
   - "rupee" near "point" or "₹" near "point" (no rupee-to-points rate)
   - "Submit" or "OK" as button labels (use verbs: "Send", "Confirm", etc.)

═══════════════════════════════════════
PART 3 — ACCESSIBILITY CHECKLIST
═══════════════════════════════════════

Check and fix each item:

TOUCH TARGETS:
- [ ] Every tappable element is at least 44×44 logical pixels
- [ ] At least 8px spacing between adjacent tap targets
- [ ] Tab bar items fill their equal columns (not just the icon)

CONTRAST:
- [ ] Body text on paper background: at least 4.5:1
- [ ] Body text on white cards: at least 4.5:1
- [ ] Text on glass overlays: at least 4.5:1 (add scrim if needed)
- [ ] Text on photos (place page hero, vibes): at least 4.5:1 with gradient
- [ ] Large text (≥18pt or 14pt bold) and icons: at least 3:1
- [ ] Gold #F5B321 on night #0B3328: check this passes 3:1 for the wheel spokes

TEXT SIZE:
- [ ] No text in the app is below 11pt
- [ ] All input fields use 16pt or larger (prevents iOS zoom)
- [ ] Tab labels are exactly 11pt

SAFE AREAS:
- [ ] Nothing tappable in the top 59px (Dynamic Island area)
- [ ] Tab bar sits 20px above the 34px bottom safe area
- [ ] On Android: system gesture insets are respected

SCREEN READER:
- [ ] Every icon-only button has a Semantics label (e.g., "Back", "Share", "Save")
- [ ] Decorative images have excludeFromSemantics: true
- [ ] Map pins read as: "[Place name], [category], [distance], [open/closed], [points info]"
- [ ] Konark wheel reads as: "[X] of [Y] points"
- [ ] Tab bar reads tab names and indicates selected tab
- [ ] Cards in lists are grouped as single semantic units

REDUCE MOTION (MediaQuery.disableAnimations):
- [ ] Pass card sheen animation: OFF
- [ ] Pass at counter wheel rotation: OFF
- [ ] Opening circle reveal: replaced with 200ms cross-fade
- [ ] Tab bar lens animation: instant switch (no sliding pill)
- [ ] Pin select animation: instant (no grow)
- [ ] All other transitions: cross-fade only, max 200ms

REDUCE TRANSPARENCY (MediaQuery.accessibleNavigation or platform check):
- [ ] Tab bar uses solid fallback (#FBF9F4 at 96%)
- [ ] All glass containers use solid fallback
- [ ] No BackdropFilter rendering at all

═══════════════════════════════════════
PART 4 — STATE COVERAGE
═══════════════════════════════════════

Verify that EVERY list/data screen has all 4 states implemented:

| Screen | Loading (skeleton) | Empty | Error | Offline |
|---|---|---|---|---|
| Home sections | | | | |
| Lane Maps pins | | | | |
| Map card carousel | | | | |
| Map search results | | | | |
| Place page sections | | | | |
| Lane Vibes feed | | | | |
| Chat list | | | | |
| Chat thread messages | | | | |
| Passes list | | | | |
| Profile activity | | | | |

For any missing state:
- Loading: shimmer skeleton matching the layout shape
- Empty: centred icon + heading + body + one primary action button
- Error: "Something went wrong" + what happened + "Try again" button. Never blame the user.
- Offline: banner at top of screen, cached content still visible below

═══════════════════════════════════════
PART 5 — DEVICE SIZE TEST
═══════════════════════════════════════

Test on these 3 sizes:

A) SMALL — 360×640 (old Android):
   - No horizontal overflow or clipping
   - Tab bar doesn't overlap content
   - Category tiles still fit 4 per row
   - Pass card scales down gracefully
   - Text doesn't truncate badly

B) STANDARD — 390×844 (iPhone 14 / design target):
   - Must match the PNGs exactly

C) LARGE — 430×932 (iPhone 15 Pro Max):
   - No stretched elements
   - Content still looks intentional, not sparse
   - Cards don't become too wide

Fix any issues found.

═══════════════════════════════════════
PART 6 — CONTENT & COPY RULES
═══════════════════════════════════════

- [ ] All example/placeholder data has a "Sample" badge or "Sample" label
- [ ] Rides screen shows ONLY "Coming soon" — no booking UI, no fares
- [ ] No button says "OK" or "Submit" — all use verbs ("Send code", "Confirm", "Try again")
- [ ] No exclamation marks in UI copy (! is banned)
- [ ] "Rewards never depend on a positive review" appears on the Vibes screen
- [ ] Feature-flagged items (menu, structured chat cards, live pass) are OFF by default
- [ ] No "unlock", "unlimited", "guarantee", "best", or "seamless" in any copy

═══════════════════════════════════════
PART 7 — FINAL TAG
═══════════════════════════════════════

After fixing everything:

git add -A
git commit -m "QA pass: accessibility, content rules, screenshot match, state coverage"
git tag design-v4-complete

List a summary of:
- Total issues found and fixed
- Any remaining issues that need manual attention
- Screens that match the PNGs most closely and least closely
```
