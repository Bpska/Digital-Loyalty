# Phase 2 — Nearby Branches

Status: **SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED**

## Implemented

- List-first nearby branch discovery with cached fallback.
- Location permission is requested only when refreshing nearby data; denied or unavailable location still shows the server/cache list.
- Haversine distance calculation and nearest-first sorting.
- Map/list toggle using flutter_map and OpenStreetMap tiles.
- Business/branch branding, category, address and distance presentation.
- Phone intent and Google Maps directions intent.
- Empty, loading, error, pull-to-refresh and permission-degraded states.
- Dashboard navigation and /nearby route.
- Encrypted Drift nearby snapshot and fixture tests.

## Map decision

flutter_map was selected over Google Maps because it is pure Flutter, avoids a Google Maps API key and billing dependency for this customer discovery screen, and preserves a list-first fallback. The current tile URL is OpenStreetMap for development; production must use an approved tile provider and comply with its attribution/rate-limit policy. This choice uses flutter_map 8.3.2 and latlong2 0.10.1 from pub.dev.

## Required NestJS contract

GET /customer/nearby-branches with optional latitude, longitude and a stable customer-safe branch response containing coordinates, branding, phone and business identity. The endpoint/OpenAPI schema is absent, so production acceptance remains blocked. No Express fallback exists.

## Verification still required

Run flutter pub get, build_runner, gen-l10n, flutter analyze and flutter test. On Android, configure location permissions, test denied/permanently-denied settings flows, verify map attribution/tile provider, call and directions intents, and validate branch coordinates/timezone behavior.
