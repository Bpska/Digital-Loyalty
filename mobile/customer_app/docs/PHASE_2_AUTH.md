# Phase 2 — Authentication

Status: **IN PROGRESS**

## Started

- Separate Flutter package and dev/staging/prod entry points.
- Environment safety: production requires HTTPS and rejects fake repositories.
- Material 3 light/dark theme foundation.
- English ARB localization foundation.
- Secure refresh-token/device-id storage.
- Dio client with request IDs, idempotency keys and single-flight refresh.
- Freezed authentication session models.
- NestJS password login and opaque refresh-token repository using the current DTO contract.
- Development fake repository isolated behind an environment flag.
- Riverpod `AsyncNotifier` session controller.
- GoRouter authentication routes.
- Native password login form and validator tests.

## Blocked or remaining

- Flutter SDK is not installed on the current machine, so project platform scaffolding, generated files, analysis and tests cannot run.
- `openapi.json` is absent; the temporary auth transport mapping must be replaced by generated code when it is checked in.
- NestJS lacks customer registration, phone OTP, email verification, Google login, forgot/reset password, customer `me`, current-device logout and account deletion.
- Register, verification and reset routes currently show an explicit planned-API screen and never call Express.
- Android flavors/application IDs, native Google/Firebase configuration and app links require Flutter/Android scaffolding and environment credentials.

## Commands after Flutter stable is installed

```powershell
cd mobile/customer_app
flutter create --platforms=android .
flutter pub get
dart run build_runner build -d
flutter gen-l10n
flutter analyze
flutter test
flutter run --flavor dev -t lib/main_dev.dart --dart-define=ALLOW_FAKE_REPOSITORIES=true
```

Do not run `flutter create` without reviewing its proposed changes to ensure it does not replace the existing `lib`, `test`, `pubspec.yaml`, or analysis files.
