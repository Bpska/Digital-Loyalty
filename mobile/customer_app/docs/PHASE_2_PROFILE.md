# Phase 2 — Profile

Status: SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED

Implemented:

- Cached customer profile view and refresh.
- Name and email editing.
- Gallery avatar selection and multipart upload boundary.
- Support message form.
- Change-password boundary.
- Phone-confirmed account deletion guard.
- Logout action using the existing SessionController.
- /profile route and localized UI.
- Fixture repository test.

Required NestJS contracts:

- GET /customer/profile
- PATCH /customer/profile
- POST /customer/profile/avatar
- POST /customer/support
- POST /customer/change-password
- DELETE /customer/account

The current backend/OpenAPI does not expose these customer contracts. Android image-picker permissions, image crop/compression, local cache wipe on logout/deletion, and device acceptance require the Android runner and live API. No Express fallback exists.

Verification when Flutter is available: pub get, build_runner, gen-l10n, analyze, test, multipart avatar tests, validation tests, logout cache-wipe tests and account-deletion integration tests.
