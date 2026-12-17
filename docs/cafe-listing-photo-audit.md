# Café listing photo audit

Audited and implemented on 12 December 2026.

## Finding: partially working

The business panel already uploaded images through `POST /branches/upload-media`,
saved branch metadata through `PATCH /branches/:id`, and restored that metadata
when the editor reopened. Upload and save already required `settings:manage`;
branch updates were scoped to the signed-in business. The app already had a
fixed-size Café card image slot, `BoxFit.cover`, cached loading, and a placeholder.

The editor called its image field **Business Logo** and saved `logoUrl`. However,
the nearby API and Café card preferred a cover image ahead of that logo. Thus,
replacing the field could leave the previous cover showing on the listing.
Listing data could also remain cached while Home stayed mounted.

A read-only inspection of local stored data found four café businesses, including
existing logo and cover-photo metadata, and no dedicated café-photo metadata.
No existing business images or metadata were changed during verification.

## Changes

- Café editors show **Café Photo**, with upload and replacement controls. Existing
  cover/logo data remains visible until a dedicated photo is published.
- The field saves `metadata.cafePhotoUrl` using the existing branch update flow,
  preserving logo and cover metadata. No database migration is required.
- Café uploads reuse the existing editor resize/compression function (maximum
  width 1200 px, JPEG quality 0.82) and shared server image validation/storage
  (JPEG/PNG/WebP, 5 MB, matching file signature). Each upload gets a unique URL.
  Other branch uploads retain their existing behavior.
- Only businesses classified as Café use the new photo as the nearby API's
  existing `coverUrl`. Existing Café covers, then logos, remain fallbacks; an
  image-free café retains the standard placeholder.
- Café entry and app resume refresh published listing data using saved
  coordinates, without requesting location permission. Existing cards remain
  visible if that background refresh fails. Other category screens do not invoke
  this new refresh.
- The app reuses its current image component and fixed image slot, preserving
  aspect ratio through cropping rather than stretching.

## Verification

| Check | Result |
| --- | --- |
| Real editor in headless Chrome: dummy photo upload, save, full page reload, second photo replacement and reload | Passed with an isolated API adapter; no real account changes |
| Browser upload resize | Passed: both 2400 × 1200 dummy images became 1200 × 600; preview used `object-fit: cover` |
| Existing cover/logo preserved after publishing and replacement | Passed in browser, service tests, and local PostgreSQL audit |
| Local PostgreSQL: actual upload storage → branch save → fresh branch read → nearby listing projection, repeated with replacement | Passed; all dummy branch/outbox writes rolled back and test image files removed |
| Café with no saved image | Passed: API returned null images, editor kept upload/placeholder, Flutter card used fallback |
| Café card at 320 px and 390 px | Passed: correct per-card URL, legacy image, empty fallback, existing 100/124 × 116 slot, `BoxFit.cover` |
| Cached card updated on Café entry and app resume | Passed in Flutter tests; failed background refresh retained current cards |
| Malformed data, invalid signature, SVG and oversized upload rejection | Passed |
| Settings permission declarations and cross-tenant branch save rejection | Passed in automated service/controller checks; live role/session walkthrough unverified |
| Hotel, Salon and Restaurant image behavior | Passed in API tests and editor browser checks; shared image regression tests also passed |
| Physical Android/iOS, real signed-in business editor → running mobile app walkthrough | Unverified; browser, database and Flutter layers were verified separately |

Commands run:

```text
node --test --test-isolation=none frontend/src/modules/settings/utils/cafePhotoField.test.js
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/branches/cafe-photo.spec.ts src/modules/branches/hotel-profile-sync.spec.ts
node frontend/scripts/qa-cafe-photo.mjs
# From apps/api:
node ../../node_modules/ts-node/dist/bin.js scripts/audit-cafe-photo.ts
# From mobile/customer_app:
flutter test test/screens/cafe_listing_photo_test.dart test/cafe_banner_autoplay_test.dart test/screens/category_images_test.dart
npm run typecheck --workspace=@logisaar/api
npm --prefix frontend run build
```

Results: 8 frontend field tests, 11 API tests (including 3 Hotel regressions),
8 Flutter tests, 14 browser assertions, the PostgreSQL audit, API typecheck and
frontend production build passed. The frontend build reported existing PostCSS,
mixed-import and chunk-size warnings. The browser fixture replaces the unrelated
owner preview and APIs; the PostgreSQL audit uses the actual services/storage.

## Files changed for this task

Application:

- `frontend/src/modules/settings/pages/HeyLanePageEditor.jsx`
- `frontend/src/modules/settings/utils/cafePhotoField.js`
- `apps/api/src/common/media-image.ts`
- `apps/api/src/modules/branches/branches.controller.ts`
- `apps/api/src/modules/branches/branches.service.ts`
- `apps/api/src/modules/customer/customer.service.ts` (Café image projection only)
- `mobile/customer_app/lib/features/nearby/presentation/nearby_controller.dart`
- `mobile/customer_app/lib/screens/category/cafe_directory_screen.dart`

Verification and report:

- `frontend/src/modules/settings/utils/cafePhotoField.test.js`
- `frontend/scripts/qa-cafe-photo.mjs`
- `frontend/scripts/fixtures/cafe-photo-fixture.jsx`
- `apps/api/src/modules/branches/cafe-photo.spec.ts`
- `apps/api/scripts/audit-cafe-photo.ts`
- `mobile/customer_app/test/screens/cafe_listing_photo_test.dart`
- `docs/cafe-listing-photo-audit.md`

Pre-existing workspace edits were preserved, including the editor's Website Page
link and earlier API/mobile changes.
