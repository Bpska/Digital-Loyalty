# Phase 2 — Customer Dashboard

Status: **IMPLEMENTED AGAINST DEV FIXTURES / LIVE API BLOCKED**

## Implemented

- Freezed dashboard, wallet, reward, coupon and recent-visit models.
- Repository boundary with isolated NestJS and fake implementations.
- NestJS path reserved as `GET /api/v1/customer/dashboard`; no Express fallback.
- Riverpod generated `AsyncNotifier` with pull-to-refresh.
- Material 3 mobile dashboard containing greeting, business/reward summary, loyalty wallet progress, ready rewards, coupons, recent activity, refreshed timestamp, scan action, loading and retry states.
- Dev fixture covers points and stamp wallets, ready rewards, coupons and visit history.
- ARB-localized dashboard copy.
- Repository fixture test.
- Dependency injection selects fake data only when `ALLOW_FAKE_REPOSITORIES=true`; production refuses that flag.

## Acceptance blockers

- NestJS does not implement `/customer/dashboard`, so live parity cannot be verified.
- No OpenAPI document exists, so transport models cannot yet be generated into `lib/core/api/generated`.
- Flutter SDK is not installed, so generation, analysis, widget tests and screenshots could not run.
- Encrypted Drift cache/outbox, full bottom navigation, business custom-icon caching and nearby-map navigation remain Phase 1/shared-foundation dependencies.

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
