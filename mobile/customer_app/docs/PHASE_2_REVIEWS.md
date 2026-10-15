# Phase 2 — Reviews

Status: SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED

Implemented:

- Rating flow with five-star selection.
- API-backed suggested review generation.
- Suggestion selection tracking.
- Clipboard copy without posting on the user's behalf.
- External Google Reviews link with click tracking.
- NestJS-only repository boundary and development fixtures.
- /review?businessId=... route.
- Localized review UI and error copy.
- Repository test coverage.

Required NestJS contracts:

- GET /customer/reviews/business-details/{businessId}
- POST /customer/reviews/generate
- POST /customer/reviews/track-selection
- POST /customer/reviews/track-click

The current backend/OpenAPI does not expose these customer review contracts, so production acceptance is blocked. No Express fallback exists. Review text is never posted automatically.

Verification when Flutter is available: pub get, build_runner, gen-l10n, analyze, test, and Android clipboard/external-link/deep-link tests.
