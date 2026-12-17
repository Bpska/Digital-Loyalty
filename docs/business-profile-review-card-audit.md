# Business Profile review-card layout audit

## Before changes

The Business Profile already had an inline Lane Vibe review card and an
all-reviews sheet. Both reused `VibeReviewPhoto`.

Already working:

- Review text was not line-limited and could wrap fully.
- Empty photo lists returned a zero-height widget with no image gap.
- Single photos used contain-fit rather than cropping.
- The all-reviews sheet already included rating, author, date, tags and replies.

Confirmed problems before editing production code:

- The photo component selected only `firstOrNull`, hiding additional photos.
- Every nonempty photo field reserved a fixed 200-pixel image area plus
  12 pixels of spacing, irrespective of card width.
- Rendered Business Profile fixtures overflowed horizontally at both 320- and
  390-logical-pixel widths in the Lane Vibe section header. Narrow all-reviews
  layouts also could not accommodate long date/heading text in a single row.
- The embedded-image branch of the shared image loader supplied both decode
  dimensions with exact resizing, which could distort non-square images before
  contain-fit was applied. The network-image branch already preserved ratios.

The baseline audit ran the actual PlacePageScreen with short and long review
text and zero, one or three generated photos at both widths, plus a narrow
all-reviews-sheet case. The original suite reproduced the overflow and hidden
photo failures before the production changes.

## Changes

- Updated the existing cards rather than adding a separate card implementation.
- Reduced card padding from 14 to 12 pixels. Reduced all-reviews list padding
  from 20 to 16, inter-card spacing from 12 to 8, photo spacing from 12 to 8,
  and several internal gaps/reply paddings. Body text sizes remain unchanged.
- Section controls wrap when space is limited. The all-reviews heading and
  subtitle use the available width, and review dates wrap beneath authors.
  Inline author names can wrap rather than being ellipsized.
- The existing shared photo component displays every supplied nonempty photo
  URL. A single photo has a width-responsive 16:9 frame capped at 180 pixels.
  Multiple photos use wrapping square frames with 8-pixel gaps: two columns
  at the tested phone widths, one on very tight layouts and three on wide ones.
- Photos use contain-fit within fixed frames and rounded clipping. Portrait,
  landscape and square image content remains uncropped. The embedded-image
  decoder now uses the same aspect-preserving resize policy as network images.

The shared gallery is also used by community and personal review cards; the
review-history and camera/gallery submission regressions were checked.

## Checks completed

**17 layout/image tests passed**, covering:

- Short and long review text × zero/one/three photos × 320/390-pixel widths.
- Zero image height for cards with no photos.
- No line truncation of review text.
- Narrow all-reviews sheet with a long author, date, full-length review, tags,
  three photos and a reply reachable by scrolling.
- All photo frames within gallery bounds; a third photo wraps to the next row.
- Image ratios of 2:1, 1:2 and 1:1 preserved after decoding.
- Equal image frame rectangles before and after asynchronous decoding.
- No Flutter layout exceptions in these cases.

The broader suite passed **60 tests**, including personal review history,
camera/gallery submission and existing image/list optimizations. The strengthened
17-test layout suite was rerun afterward and passed again.

These checks use generated image fixtures and the Flutter widget renderer.
Physical-device visual inspection, native iOS rendering and real remote-image
network timing were not verified.

## Files changed for this task

- `mobile/customer_app/lib/screens/place_page_screen.dart`
- `mobile/customer_app/lib/features/vibes/vibe_photo.dart`
- `mobile/customer_app/lib/widgets/heylane_image.dart`
- `mobile/customer_app/test/screens/business_review_cards_test.dart` (new)
- This report.

Run from `mobile/customer_app`:

```powershell
flutter test --no-pub test/screens/business_review_cards_test.dart test/screens/my_reviews_test.dart test/screens/vibe_camera_test.dart test/core/image_and_list_optimization_test.dart
```
