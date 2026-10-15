# Payment model decision — owner approval required

No hotel payment implementation may begin until one option is selected.

## Option A — pay at hotel, optional guarantee/advance

Flow:

- Platform creates a short inventory hold and confirms a pay-at-hotel booking under property policy.
- Hotel collects the balance through existing billing at check-in/out.
- A configurable small advance or guarantee may later use a platform adapter, but full accommodation funds are not held by the platform.

Consequences:

- Lowest legal, tax, settlement, reconciliation and refund complexity.
- Fastest path to a correct booking/PMS product.
- Higher no-show risk, handled through policies, optional guarantee/advance and hotel cancellation controls.
- Existing FOLIO/invoice direction fits naturally.
- Platform commission initially requires subscription/invoicing or a separate agreed commercial mechanism rather than net settlement from guest funds.

Recommendation: **select A for the initial release**. Design payment interfaces and ledgers so B can be added later without changing booking/inventory state machines.

## Option B — platform prepaid with split settlement

Flow:

- Platform creates gateway orders, accepts full guest money, splits/settles to linked hotel accounts and retains commission.

Consequences:

- Best customer conversion and enforceable cancellation collection.
- Requires a provider product such as linked accounts/routes, onboarding/KYC, settlement and commission ledgers, webhook inbox, reconciliation, disputes, partial refunds and operational tooling.
- May create Indian e-commerce operator GST/TCS, invoicing, consumer-protection and refund-liability obligations. Legal and tax sign-off is mandatory.
- Payment-after-hold-expiry races require automated reavailability/refund workflows and alerting.
- Significantly expands Phase 6 and ongoing finance operations.

Do not choose B based only on API availability; obtain written commercial, legal and accounting design first.

## Option C — each hotel's payment gateway account

Flow:

- Every property connects its gateway credentials/account; guest payments settle directly to the hotel.

Consequences:

- Platform avoids holding full stay funds and some marketplace settlement burden.
- Credential/connect-account onboarding, per-property webhook routing, support and capability differences become complex.
- Refund reliability and reporting vary by property/provider.
- Platform commission is not automatically deducted unless supported by provider-specific arrangements.
- Multi-provider adapters and security/compliance scope are larger than A.

## Common requirements for every option

- Gateway webhooks are authoritative; browser/app callbacks are never sufficient.
- Store a deduplicated webhook inbox and process idempotently.
- Never silently confirm after an expired hold. Re-lock/re-check inventory; confirm if available, otherwise trigger a refund and notification.
- Refunds use the sold policy and price snapshots.
- Reconcile captured/refunded amounts nightly.
- Never store card details.
- Display total payable, taxes, fees, payment schedule and cancellation terms before confirmation.

## Decision record

Owner decision recorded on 2026-10-09:

- Selected option: **A - pay at hotel**.
- Advance: **20% percentage advance**.
- Phase 1 stores this as the default versioned payment-policy snapshot and rate-plan advance percentage.

Before Phase 6, the owner must still record:

- Cancellation collection/no-show policy for pay-at-hotel bookings.
- Initial gateway/provider, if any.
- Who bears gateway fees, promotions and refunds.
- Legal/tax approval reference and effective date.

Until selected, Phases 1–5 may define provider-neutral interfaces, but Phase 6 payment implementation is blocked.

The selection requirement above is now satisfied by Option A with a 20% advance. Only the remaining provider and operating details must be finalized before Phase 6.
