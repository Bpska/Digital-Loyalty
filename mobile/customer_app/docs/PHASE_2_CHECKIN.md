# Phase 2 — Native Check-in

Status: **IMPLEMENTED AGAINST DEV FIXTURES / LIVE API BLOCKED**

## Implemented

- Native `mobile_scanner` camera scanner.
- Contextual camera permission request and permanent-denial settings recovery.
- Torch control, gallery QR recognition and manual code/link entry.
- Website URL and JSON QR payload parsing with required business, branch and signed-token fields.
- Foreground location permission and high-accuracy position with timeout.
- Freezed check-in payload/result models and typed failure categories.
- Riverpod `AsyncNotifier` check-in workflow.
- NestJS-only repository boundary for `POST /api/v1/checkins`.
- Development fixture with success, daily-limit and out-of-range scenarios.
- Loading overlay, invalid QR, permission, location, limit, range, server and success states.
- Success presentation for earned points/stamps.
- Dashboard invalidation following a successful check-in.
- QR parser tests and localized customer copy.

## Security and behaviour

- The client parses QR data but never treats it as trusted; NestJS must validate the signature, business, branch, cooldown, daily limit and location.
- Check-in is online-only and is never placed in an offline outbox.
- No background location permission is requested.
- No Express fallback exists.

## Acceptance blockers

- NestJS does not implement the customer check-in endpoint or documented error codes.
- The atomic check-in/loyalty-approval workflow is not implemented server-side.
- Flutter SDK and Android scaffolding are absent, preventing generated sources, permission manifests, analysis, tests and emulator camera verification.
- The real OpenAPI response schema is unavailable.

## Verification commands

```powershell
cd mobile/customer_app
flutter pub get
dart run build_runner build -d
flutter gen-l10n
flutter analyze
flutter test
flutter run --flavor dev -t lib/main_dev.dart --dart-define=ALLOW_FAKE_REPOSITORIES=true
```
