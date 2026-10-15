# Phase 2 — Visit History and Loyalty History

Status: **SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED**

## Implemented

- Visit-history entries with business, branch, date, status and earned-value summary.
- Loyalty approval entries with pending, approved and rejected states plus requested/approved points and stamps.
- Visits and Loyalty History tabs.
- Business filter applied consistently to both datasets.
- Independent cursor pagination for visits and loyalty activity.
- Pull-to-refresh and explicit load-more actions.
- Encrypted Drift snapshot with network-failure fallback.
- Dashboard History navigation plus direct /history and /loyalty-history routes.
- Development fixtures and repository tests for data, filtering and end-of-pagination behavior.
- Localized loading, empty, filter and status copy.
- No continuous 60-second background polling; the native screen refreshes on entry and user refresh.

## Required NestJS contracts

- GET /customer/checkins/history?limit=25&cursor=...&business=...
- GET /customer/loyalty-history?limit=25&cursor=...&business=...

Both responses must return items and nextCursor. Stable server-side ordering and opaque cursors are required. These endpoints and their OpenAPI schemas are absent, so production acceptance remains blocked. No Express fallback exists.

## Verification still required

Run flutter pub get, code generation, localization generation, flutter analyze, flutter test, then Android device tests for pagination, offline restart, timezone rendering and large histories. Flutter/Dart and Android runner scaffolding are unavailable on this workstation.
