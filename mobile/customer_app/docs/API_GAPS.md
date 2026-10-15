# NestJS API gaps blocking the customer Android app

The Flutter app is required to call only `apps/api` (NestJS). As of this analysis, NestJS exposes identity (partial), tenancy, branches, app config and health. It has no customer feature controllers and no checked-in `openapi.json`.

## Contract/tooling blockers

1. Add generated `openapi.json` to the repository with stable operation IDs, examples, error codes, auth and `x-status`.
2. Add `docs/parity/PARITY.md`; only inventory/report files currently exist.
3. Define dev/staging/prod HTTPS base URLs.
4. Define standard success/error envelopes and pagination cursors.
5. Define mobile idempotency and request-id headers.

## Authentication blockers

- Customer registration.
- Customer realm/audience login.
- Phone OTP send/verify.
- Email OTP send/resend/verify.
- Google token exchange and new-user phone completion.
- Forgot/reset password.
- Current user (`me`).
- Mobile refresh-token rotation/revocation contract.
- Logout current device and logout all devices.
- Customer account deletion/reauthentication.

## Customer feature blockers

- Dashboard aggregate with wallets, businesses, brand assets, rewards, coupons and recent activity.
- Customer profile read/update/avatar/support.
- Check-in submit/history and an atomic loyalty-approval outcome.
- Points/loyalty ledger with pagination/filtering.
- Reward list/detail/redemption and stable offline-presentable codes.
- Coupon list/detail/claim and claimed-code retrieval.
- Nearby customer-safe business/branch directory.
- Customer ads/content endpoint (do not expose `/admin/ads`).
- Notification list/read-one/read-all/clear plus unread count.
- FCM device register/update/unregister.
- Review business details/generation/selection/click tracking.

## Logic that must move server-side

- Reward/coupon eligibility, expiry and inventory decisions.
- Check-in radius, cooldown and daily-limit decisions.
- Check-in plus loyalty approval/request side effects must be atomic/idempotent.
- Monetary/value-bearing loyalty balances and transitions.

## Fake repository policy

Until endpoints become live, each blocked feature may use deterministic fixtures only through a `Fake*Repository` selected by a compile-time feature flag in dev/test. Production builds must fail CI if any fake customer repository is enabled. No fallback may call the Express API.
