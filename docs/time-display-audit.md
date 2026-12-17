# Time display audit

Date: 12 December 2026.

## Reproduced issue

The affected screen is **Business Profile**, implemented by `PlacePageScreen`.
The reproduced label is **business hours**, rather than a message timestamp.

The quick-facts strip divided its width among four equal cells and rendered the
whole hours range at 11 px with `maxLines: 1` and ellipsis. At 320 px,
`10:00 AM–11:30 PM` exceeded the allowed line and hid the ending/AM-PM information.
A widget test against the original layout confirmed
`RenderParagraph.didExceedMaxLines == true`.

The same screen's Getting There hours value was an unconstrained trailing text
in a row; the reproduction also reported a 3.8 px horizontal overflow. The weekly
hours sheet used rigid day/time rows, making longer ranges and larger text unsafe.

## Changes

- Moved hours into a full-width, tappable row below the remaining quick facts.
  The label now uses the existing body typography, wraps without a line limit,
  and uses themed foreground/surface colors. The existing Open label and action
  opening the weekly-hours/address sheet remain available.
- Weekly day/time rows can wrap, and the hours sheet can scroll when system text
  makes its content taller than the screen.
- Constrained trailing values in the profile's shared information-row helper so
  the Getting There time range wraps within the available width. Its other uses,
  including the Message action and address row, were exercised by profile tests.
- Added a flexible text constraint to the adjacent Give Vibe action: testing at
  320 px/200% text exposed a separate 12 px overflow there. This allows the same
  profile to remain usable during the required larger-text checks.

No formatter, timestamp conversion, backend, stored hours or time-zone logic was
changed. The existing `formatBusinessHours` function continues to handle the
display conversion.

## Verification

```text
# From mobile/customer_app:
flutter test test/screens/business_hours_readability_test.dart test/screens/business_review_cards_test.dart
```

**28 tests passed**: 11 new time-readability checks and 17 existing review-card
regressions.

- 320 px and 390 px at normal and 200% system text: complete
  `10:00 AM–11:30 PM`, no time ellipsis or layout overflow.
- Both widths/text sizes: opening the weekly-hours sheet, all rendered time
  ranges, and scrolling to Sunday passed.
- Restaurant, Café, Hotel and Salon profiles use the same readable hours strip;
  each was rendered and checked at regular phone width.
- Light and dark themes: the hours row's measured foreground/background contrast
  was at least 4.5:1 and the range remained complete at narrow width/200% text.
- Existing format behavior: `10:00–23:30` rendered as
  `10:00 AM–11:30 PM`; `23:45` formatted as `11:45 PM`; an existing
  `11:45 PM` label was preserved.
- Existing review cards, their photos, and the all-reviews sheet passed regression
  checks after the shared profile layout changes.
- `git diff --check` passed for the changed application file.

Tests use the actual profile widget with dummy values and the app's existing
in-memory owner-preview transport. No account data was changed.

Physical Android/iOS interaction and a deployed app walkthrough remain
**unverified**: `adb devices -l` returned no connected devices. Other timestamp
screens were inspected in source but are not claimed as runtime verified.

## Files changed

- `mobile/customer_app/lib/screens/place_page_screen.dart`
- `mobile/customer_app/test/screens/business_hours_readability_test.dart`
- `docs/time-display-audit.md`

Prior workspace edits, including the existing review-card changes in the profile,
were preserved.
