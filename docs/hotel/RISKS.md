# Hotel booking risks

## Critical correctness risks

### Overbooking

Cause: concurrent holds/bookings read the same availability, inconsistent lock ordering, incomplete date ranges or counters released twice.

Controls:

- One row per room type/stay date with database checks.
- Canonical ascending lock order inside one transaction.
- Conditional/versioned updates and exact hold-night records.
- Unique idempotency responses and terminal-state predicates.
- Concurrency test: 50 contenders for the last room; exactly one succeeds.

### Payment/hold race

Cause: capture webhook arrives after hold expiry or release.

Controls:

- Webhook inbox deduplication.
- Lock payment intent, hold and inventory.
- Re-check inventory; confirm only if capacity still exists.
- Otherwise create an automatic-refund obligation, notify guest/hotel and alert operations. Never silently create a booking.

### Price drift

Cause: client totals, changing rates/policies/taxes, inconsistent rounding or billing recalculation.

Controls: one pricing engine, signed stored quotes, version fingerprints, `PRICE_CHANGED`, immutable confirmed snapshots, and billing from persisted line breakdowns.

### Date/timezone boundary errors

Cause: treating stay dates as UTC timestamps or computing cancellation deadlines in device timezone.

Controls: PostgreSQL `date`, property IANA timezone, explicit local check-in/out policies, boundary tests and conversion to instants only for operational events/deadlines.

## Financial and policy risks

- Incorrect cancellation/refund at deadline boundaries: preview and confirm from the same policy snapshot/version; lock booking/version.
- Duplicate gateway webhooks/refunds: unique provider event and refund idempotency keys.
- Partial captures/modifications: explicit payment/refund obligations and reconciliation states.
- GST misconfiguration: dated advisor-approved configuration, audit trail and no hard-coded rates.
- Option B settlement/commission liability: legal/tax approval, double-entry-style settlement ledger and operational exception queues.
- Folio/invoice mismatch: post immutable charge references and verify folio balance before checkout.

## Security, privacy and compliance

- Identity-document exposure: envelope encryption/KMS, short-lived signed access, least privilege, audit every view and automatic retention deletion.
- Excess guest-data collection: configurable fields by purpose/jurisdiction and recorded consent.
- Tenant leakage: RLS plus explicit business predicates, customer ownership checks and isolation tests.
- Public projection leaks: separate DTO/select paths; never serialize admin property or guest records.
- Form C/foreign guest reporting: capture/export behind configuration; no automatic submission without validated integration/legal approval.
- Quote tampering/replay: HMAC, expiry, customer/session binding and one-time/terminal quote/hold states.

## Availability and operational risks

- Hold-expiry worker outage can strand held stock. Monitor oldest active expired hold; reconciliation worker repairs counters from source rows.
- Outbox worker outage delays notifications/cache invalidation. Monitor lag/dead letters and make consumers idempotent.
- Room out-of-order changes can oversell future dates. Apply date-range OOO impact transactionally and warn if existing sold count exceeds revised capacity.
- Physical room conflicts at assignment despite type inventory. Enforce non-overlapping assignment constraints and offer unassigned capacity workflows.
- Staff mistakes in bulk ARI updates. Preview affected cells, persist audit record and support inverse/undo with version conflict detection.

## Search and scale risks

- N+1 availability pricing will miss p95 target. Use one set-based candidate/availability/min-rate query.
- Hot ARI tables: indexes on room type/date, bounded horizons, set-based writes; consider yearly partitioning only after measurement.
- Stale cache can advertise sold inventory. Short TTL plus outbox invalidation; quote/hold always bypasses cached availability.
- Geo scans without PostGIS/Redis GEO will degrade. Enable PostGIS or Redis GEO before broad marketplace launch.
- Large admin calendar DOM will freeze browsers. Virtualize rows/columns and paginate property scope.

## Product/integration risks

- Channel-manager absence means external OTA sales can overbook platform stock. Launch guidance must require manual inventory allocation until an adapter exists.
- iCal is not real-time ARI and cannot guarantee no overbooking; label its limitations.
- Legacy Express and NestJS split-brain: hotel authority must be NestJS/PostgreSQL only, with explicit migration/cutover.
- Existing loyalty/notification/review features are not complete in NestJS. Hotel transactions emit events but must not block on unavailable consumers.
- Current web app is Vite React, not Next.js; estimates and architecture must reflect the actual client.

## Delivery risks and gates

| Gate | Required evidence |
|---|---|
| Phase 1 | Tenant isolation tests; property/policy audit history |
| Phase 2 | ARI invariant tests; bulk update/undo tests; worker monitoring |
| Phase 3 | Pricing tables and snapshot golden tests; tamper tests |
| Phase 4 | 50-way last-room concurrency test; hold-expiry correctness |
| Phase 5 | Flutter offline voucher/widget tests and ownership E2E |
| Phase 6 | Owner payment decision, legal/tax sign-off, webhook/refund/reconciliation tests |
| Phase 7 | Folio-to-invoice/loyalty E2E and sensitive-ID access audit |
| Phase 9 | Load results at required scale and documented tuning thresholds |

## Search-index trigger

Stay with PostgreSQL/PostGIS while measured p95 city search remains below 500 ms at target concurrency and indexing/partitioning are manageable. Evaluate OpenSearch when load tests show sustained target breaches, complex text/facet ranking dominates database load, or independent search scaling is operationally justified. The booking/quote source of truth remains PostgreSQL.
