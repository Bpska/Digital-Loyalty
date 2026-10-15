# Phase 2 — Rewards and Points History

Status: **SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED**

## Implemented

- Separate Freezed reward, points-entry and snapshot domain models.
- NestJS-only repository for the customer rewards and points-history endpoints.
- Dev/test fixture repository selected only by the environment flag.
- Rewards and points tabs, status filters, empty/error/loading states and pull-to-refresh.
- Dashboard navigation to rewards and points history.
- Reward detail route with QR, selectable/copyable fallback code, maximum application brightness and wakelock.
- Direct cache lookup so an already-issued reward code can be opened offline.
- Drift cache with a SQLite3MultipleCiphers build hook and a per-install encryption key held in Android encrypted secure storage.
- Cached snapshot fallback on network failure.
- Localized customer-facing strings.
- Repository fixture tests.

## Production boundary

Production never selects the fake rewards repository; it calls only the NestJS API. The API endpoints and OpenAPI contract do not exist in the current backend, so live production acceptance is blocked. No Express fallback was added.

## Required verification when Flutter is installed

1. Run flutter pub get.
2. Run dart run build_runner build --delete-conflicting-outputs.
3. Run flutter gen-l10n.
4. Run flutter analyze.
5. Run flutter test.
6. Build and exercise the Android release variant on a physical device.
7. Confirm the cipher pragma is present and verify an issued code remains available in airplane mode.
8. Test brightness restoration and wakelock release on back navigation and app lifecycle changes.

The current workstation has neither Flutter nor Dart, and this source tree has no Android runner scaffolding, so code generation, compilation, automated tests and device acceptance could not be executed here.
