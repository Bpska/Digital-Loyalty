# Phase 2 — Coupons

Status: **SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED**

## Implemented

- Available, claimed, redeemed and expired coupon domain states.
- Percentage and fixed-value discount presentation.
- Validity and event start/end messaging; claims are disabled before an event starts or after it ends.
- Coupon list loading, empty, error, refresh and claim states.
- Online-only claim request. The shared Dio client automatically adds an Idempotency-Key to the POST.
- Successful claim persistence to encrypted Drift before the code screen opens.
- Offline claimed-coupon lookup, QR display, selectable fallback code, maximum app brightness and wakelock.
- Dashboard and direct routes for coupon list and code detail.
- Localized customer copy.
- Fixture repository tests for listing, claim transition and retained offline code.

## Production boundary

Production uses the NestJS-only repository and does not select fixtures. The expected customer endpoints are GET /customer/coupons and POST /customer/coupons/{id}/claim. They are not present in the current NestJS application or a checked-in OpenAPI document, so live acceptance remains blocked. No Express fallback was added.

## Required verification when Flutter is available

1. flutter pub get
2. dart run build_runner build --delete-conflicting-outputs
3. flutter gen-l10n
4. flutter analyze
5. flutter test
6. Exercise claim concurrency and idempotent replay against the live API.
7. Verify a claimed code in airplane mode after an app restart.
8. Verify event timezone rules against server-provided Asia/Kolkata timestamps.
9. Test brightness and wakelock restoration on Android lifecycle transitions.

The workstation has no Flutter or Dart SDK and the app has no Android runner scaffolding, so generation, compilation, tests and device acceptance cannot run here.
