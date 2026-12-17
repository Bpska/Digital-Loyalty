# User Profile → Lane Vibe: submitted-review audit

Audit date: December 12, 2026.

## Finding before changes: partially working

The app already stored and displayed Lane Vibe reviews. However, both Profile's
**Your vibes** row and its **Vibes shared** statistic opened `/vibes`, the public
community feed. Neither selected the signed-in user's history. There was an
authenticated POST `/customer/vibe/my-reviews` but no corresponding personal GET.

The existing public feed read only the first 20 branches across the platform,
merged process-local reviews, and sorted timestamp-shaped IDs. It was unsuitable
as personal history: a person's older persisted reviews could be outside that
branch subset. Read failures in the Flutter screen became an empty list rather
than an error state.

Reviews are stored in PostgreSQL `branches.metadata.vibeReviews`, with userId
on authenticated submissions. A read-only audit of the local database found
nine active branches and one stored review. That review had no userId and no
photo. It cannot safely be attributed to a signed-in account by its display name.
No existing review was reassigned or rewritten.

The Android app process was running on the connected device, but UI inspection
found the lock screen. The local API was reachable on port 4000. No attempt was
made to unlock the device or obtain real account credentials.

## Changes

- Profile's existing Your vibes row now shows **My Reviews** and opens the
  existing VibesScreen in personal-history mode. The Vibes shared statistic uses
  the same destination. Returning refreshes profile data; reopening fetches
  history again. A Material wrapper also fixes a profile-group ListTile assertion
  exposed by the navigation test on the installed Flutter SDK.
- Added authenticated GET `/customer/vibe/my-reviews`. The only identity input
  comes from CurrentPrincipal; no client-supplied account ID is used. PostgreSQL
  selects matching stored JSON, and individual reviews are checked again for
  ownership. The personal query does not inherit the public feed's branch cap.
- Responses include place/branch names and existing photos. New reviews store
  createdAt; legacy timestamp-shaped IDs provide a historical date where
  available. Results are newest first. Existing review cards/photo UI are reused.
- Account switches/logout clear the old history, and response revision checks
  prevent an earlier account's delayed response from replacing the new one.
- Loading, empty, signed-out and error/retry states are distinct. Failure to
  fetch nearby places does not suppress existing personal reviews.
- Submitting refreshes personal history through the existing submission flow.
  Authenticated submission no longer reports success when no valid branch can
  persist the review. Database lookup/write failures propagate for retry.

This uses the existing JSON storage and its existing retention/deletion behavior;
it introduces no data migration. Anonymous historical reviews remain anonymous.

## Checks and limits

| Check | Result |
| --- | --- |
| Audit existing profile routing, API and stored data before editing | Passed |
| Two real PostgreSQL dummy-account records see only their own stored reviews | Passed, rollback-only integration audit |
| Anonymous and other-account reviews excluded, including matching display names | Passed |
| New review read from a fresh service instance, newest first | Passed against local PostgreSQL |
| All dummy database writes rolled back | Passed; temporary users absent afterward |
| Profile row navigates to personal history; returning/reopening fetches again | Passed, widget test |
| Two UI account fixtures switch without retaining another account's history | Passed, widget test |
| Delayed response from the previous account cannot overwrite the next account | Passed, widget test |
| Existing details, rating, date and attached photo reference render | Passed with fixtures; no real stored photo was available |
| Loading, empty, error, retry and signed-out states | Passed, widget tests |
| Newly submitted review refreshes the existing personal screen | Passed, widget test with isolated API transport |
| Existing camera/gallery submission regressions | Passed |
| Unauthenticated live GET of personal endpoint | HTTP 401; nonexistent comparison route HTTP 404 |
| Backend type checking | Passed |
| Full signed-in, two-account walkthrough in the running mobile app | **Unverified: device locked** |
| Authenticated end-to-end HTTP sessions for two real accounts | **Unverified**; tested through local PostgreSQL service and UI fixtures instead |
| Native iOS walkthrough | **Unverified** |

Totals: **26 Flutter tests**, **13 backend tests**, plus the rollback-only local
PostgreSQL audit and backend type checking passed. The PostgreSQL photo check
uses a dummy stored photo path; widget tests use a generated image to exercise
the preview. It does not claim that an existing uploaded file was downloaded.

## Files changed for this task

- `mobile/customer_app/lib/screens/profile_screen.dart`
- `mobile/customer_app/lib/screens/vibes_screen.dart`
- `apps/api/src/modules/customer/customer.controller.ts`
- `apps/api/src/modules/customer/customer.service.ts`
- `mobile/customer_app/test/screens/my_reviews_test.dart` (new)
- `apps/api/src/modules/customer/customer.my-reviews.spec.ts` (new)
- `apps/api/scripts/audit-my-vibe-reviews.ts` (new, explicitly local and rollback-only)
- This report.

## Re-run checks

From `mobile/customer_app`:

```powershell
flutter test --no-pub test/screens/my_reviews_test.dart test/screens/vibe_camera_test.dart
```

From the repository root:

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/customer/customer.my-reviews.spec.ts src/modules/customer/customer.vibe-photo.spec.ts src/common/auth/access-security.spec.ts
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`, against a local development database only:

```powershell
npx --no-install tsx scripts/audit-my-vibe-reviews.ts
```
