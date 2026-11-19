# 11 · Accessibility and QA checklist

## Platform rules we design against

- **Touch targets:** at least 44 × 44 pt on iOS and 48 × 48 dp on Android, with at least 8 pt between targets.
- **Contrast:** body text 4.5:1; large text and icons 3:1. This includes text on glass and on photos (use the gradient scrim).
- **Text:**
  - Minimum 11 pt.
  - Inputs 16 pt.
  - Support Dynamic Type / font scale to 200% without clipping.
- **Safe areas:** top 59 pt, bottom 34 pt, plus Android system insets.
- **Tab bar:** navigation only. 4 tabs, one-word labels. Always visible except in full-screen flows.
- **Screen readers:**
  - Every icon-only button has a label.
  - Decorative images are hidden.
  - Pins read as "Example Café, café, 650 m, open, you have 640 points".
  - The wheel reads as "640 of 1,000 points".
- **Reduce Motion:** no sheen, wheel spin or circle reveal; cross-fades only.
- **Reduce Transparency:** solid fallback for all glass.
- **Colour:** never the only signal. Pair it with text or an icon (e.g. "Open", red badge with a number).

## Release QA

- [ ] Every screen matches its PNG at 390 wide (check spacing against tokens)
- [ ] Small (360 × 640) and large (430 × 932) phones: no clipping, no horizontal scroll
- [ ] Last item on every scroll view clears the floating tab bar
- [ ] Dark mode: map night style plus dark tab bar
- [ ] Odia strings fit (+30% length)
- [ ] Offline, empty, loading (skeletons) and error states exist for every list
- [ ] Location denied: the app still works with a manually chosen area
- [ ] Contacts off: Lane Vibes defaults to Community, with a prompt
- [ ] Map: 60 fps pan on a mid-range Android; attribution visible
- [ ] Cold start to interactive under 2 s; opening animation 1.6 s at most
- [ ] TalkBack and VoiceOver pass on: sign-in, Home, Map, Place, Chat, Passes
- [ ] Copy review against doc 10 (no unconfirmed claims)
