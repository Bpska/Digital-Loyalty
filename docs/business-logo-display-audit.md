# Business logo upload/display audit and fix

Date: 12 December 2026. Finding: **partially working; fixed**.

## Root cause and trace

The existing business-panel field already uploaded through
`POST /branches/upload-media`, wrote a unique file under `uploads/branches`, and
saved its returned relative URL in `branch.metadata.logoUrl` through the normal
tenant-scoped branch update. Editor reload and the nearby-listing API already
read that field. Storage/upload did not need replacing.

The image was lost later in several customer-facing paths:

- `getPlaceProfile` did not project the saved `logoUrl` into its response, and the
  profile category badge always drew a generic café icon.
- Dashboard wallets omitted `logoUrl`. Home's featured loyalty card always drew
  a generic icon, and its compact rows did not pass a URL to their existing avatar.
- Chat status payloads did not supply current branch branding. Their logo slots
  also passed relative upload paths directly to `CachedNetworkImageProvider`,
  bypassing the app's API-origin URL resolution and failed-image fallback.
- The Flutter owner-preview bridge omitted the logo from its profile payload.

## Changes

- Customer profile, dashboard wallets and chat-status responses now carry the
  saved branch logo. Missing, blank and non-string metadata produces null.
- Dashboard branding is read in one batched branch query after the existing
  cached loyalty response. Primary active branches are selected deterministically,
  with the oldest active branch as the fallback. A data refresh sees a newly
  saved logo even if the loyalty payload is still within its 30-second cache TTL.
  No shared cached response is mutated.
- Home and Business Profile bind their existing logo slots to those fields.
  Header/featured logos use `BoxFit.contain`; compact rows reuse `HeyLaneAvatar`.
- Chat status bubbles and viewer headers reuse `HeyLaneAvatar` and its shared
  image loader, including relative upload URL resolution and placeholder handling.
- The business editor's Flutter preview receives the logo separately from Café
  Photo. The existing upload endpoint, permissions and storage process remain.
- Café listing selection is unchanged: saved Café Photo first, then its existing
  cover/legacy-image and logo fallback, then the standard placeholder. Branding
  slots continue to use the saved logo rather than the Café Photo.

## Verification results

### Real local database, storage and image HTTP endpoint

`apps/api/scripts/audit-business-logo.ts` restricts itself to localhost, creates a
dummy business and branch in a transaction, and rolls all database/outbox writes
back. It deletes only the image files it uploaded for this check.

Passed:

- Existing data inspection found four saved logo values. Both local `/uploads/`
  logo URLs returned HTTP 200. Other saved URL values were not fetched externally.
- Three generic logo uploads produced three distinct URLs. Each file's HTTP
  response was 200, had PNG content type, and exactly matched its stored bytes.
- Each uploaded URL survived branch save and a fresh editor/service read, and
  appeared in nearby, profile and cached-dashboard response projections.
- Repeated upload/save/read returned the replacement URL rather than the old one.
- Switching the dummy venue to Café and saving Café Photo produced separate
  `coverUrl` and `logoUrl` values: the listing used Café Photo, branding used logo.
- Clearing dummy media produced null logo values for the standard UI placeholder.
- The dummy business no longer existed after rollback; uploaded test files were
  removed. Existing business records and image files were not modified.

### Business editor in headless Chrome

The isolated fixture uses the real editor with dummy API responses and actual
image file selection, previews, Save Changes and full page reloads.
**18 browser assertions passed**, covering initial upload, replacement/reopen,
unchanged cover photos, Café Photo upload/replacement and the no-photo state.
This is separate from the real PostgreSQL/API-service audit above.

### Automated app/API checks

- **18 API tests passed**: profile/dashboard/status mappings, replacement on a
  dashboard cache hit, unusable metadata, plus Café Photo and Hotel regressions.
- **21 frontend unit checks passed**, including owner-preview logo mapping and
  preserving the separation between business logo and Café Photo.
- **23 Flutter tests passed**: Home renders the correct logo for each business,
  updates those widgets from refreshed data, and restores them after rebuilding
  the screen; profile saved/missing/invalid logos; status-viewer shared loading;
  Café replacement/legacy/empty behavior; category image loading/cache/fallback;
  existing business-hours layout checks.
- API typecheck passed.
- Production frontend build passed, including compiling the actual Flutter owner
  preview. Existing PWA deprecation, PostCSS, mixed-import and chunk-size warnings
  remained.
- `git diff --check` passed for the affected application files.

### Unverified

- A full signed-in business editor → physical customer app walkthrough on
  Android/iOS. `adb devices -l` returned no connected devices.
- A process-level mobile restart with live authentication and its persisted app
  database. Reopening was checked through fresh database reads, browser reloads
  and Flutter screen reconstruction, with the layers tested separately.
- Production storage/deployed app configuration and externally hosted legacy
  images were not exercised.

## Commands

```text
# From apps/api:
node ../../node_modules/ts-node/dist/bin.js scripts/audit-business-logo.ts
# From workspace root:
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/customer/customer.business-logo.spec.ts src/modules/branches/cafe-photo.spec.ts src/modules/branches/hotel-profile-sync.spec.ts
node --test --test-isolation=none frontend/src/modules/settings/utils/mobilePreviewBridge.test.js frontend/src/modules/settings/utils/cafePhotoField.test.js
node frontend/scripts/qa-cafe-photo.mjs
npm run typecheck --workspace=@logisaar/api
npm --prefix frontend run build
# From mobile/customer_app:
flutter test test/screens/business_logo_test.dart test/screens/cafe_listing_photo_test.dart test/screens/category_images_test.dart test/screens/business_hours_readability_test.dart
```

## Files changed for this task

Application:

- `apps/api/src/modules/customer/customer.service.ts`
- `mobile/customer_app/lib/screens/home_screen.dart`
- `mobile/customer_app/lib/screens/place_page_screen.dart`
- `mobile/customer_app/lib/features/chat/status_feature.dart`
- `frontend/src/modules/settings/utils/mobilePreviewBridge.js`

Verification/report:

- `apps/api/src/modules/customer/customer.business-logo.spec.ts`
- `apps/api/scripts/audit-business-logo.ts`
- `mobile/customer_app/test/screens/business_logo_test.dart`
- `frontend/src/modules/settings/utils/mobilePreviewBridge.test.js`
- `frontend/scripts/qa-cafe-photo.mjs` (extended existing Café QA to exercise logos)
- `docs/business-logo-display-audit.md`

Earlier workspace changes, including Café Photo and the hours/review-card fixes,
were preserved.
