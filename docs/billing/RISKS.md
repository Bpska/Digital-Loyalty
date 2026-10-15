# Billing and inventory risks

## Audit correction (2026-10-09)

A Phase 1 billing-core schema and migration are now checked in, while billing runtime remains absent. Risk language below must be read accordingly: **missing** means no usable service/API/workflow unless it explicitly says schema missing. The migration creates RLS policies and useful checks, but enforcement in deployed roles and transaction paths has not been proven.

New immediate risks are: schema getting mistaken for completed functionality; early schema freeze before absent source systems are inspected; cross-tenant references because child `business_id` values are not consistently tied to parent tenant IDs by composite foreign keys; mutable stock-ledger rows; missing atomic document/stock/payment/outbox finalization; nullable uniqueness behavior; and migration drift if the checked-in migration was applied before these Phase 0 decisions are approved.

| Risk | Severity | Evidence/impact | Mitigation/gate |
| --- | --- | --- | --- |
| Required Logisaar and pharmacy/clinic source is absent | Critical | Cannot verify described models, screens, rules or data quality | Supply repositories/schema dumps and rerun Phase 0 before schema freeze |
| RLS not proven end-to-end | Critical | Tenant context and checked-in policies exist, but deployed grants, owner bypass behavior and tests are unknown | Verify deny-unset behavior, app/migration roles and cross-tenant integration tests |
| Decimal corruption through JS numbers | Critical | Legacy uses Float/`parseFloat`; money correctness requirement is strict | Decimal strings end-to-end, shared calculator, lint/review rule forbidding `number` for money, reconciliation deltas |
| Stock oversell under concurrency | Critical | Balance/ledger schema exists, but no atomic posting runtime | Deterministic row locks/conditional updates, same-transaction ledger+balance, two-terminal integration tests |
| `NULL` batch uniqueness regression | High | Migration has partial unique indexes, but Prisma schema cannot express them and future migrations may drop/drift them | Preserve custom SQL and add concurrency/migration regression tests |
| Invoice numbering vs offline/gap-free tension | Critical | Brief requires both gap-free and offline preallocation | CA-approved policy, terminal blocks, void/gap register, locked allocation and recovery tests |
| Tax/legal calculation ambiguity | Critical | No current GST engine; obligations change | Effective-dated data, policy version, provider adapters, CA review of rounding/invoice/report formats |
| Finalized invoice mutation | Critical | New model not implemented | Database/service immutability; corrections only credit/debit notes; audit tests |
| Multiple loyalty sources of truth | High | Six overlapping counter/wallet/ledger models | Select lineage per business, event-level reconciliation, explicit opening adjustments, no blind summing |
| Coupon/loyalty double redemption | High | Legacy standalone redemption is not invoice-linked | Reservation/commit protocol in invoice transaction or compensating saga; idempotency and unique source refs |
| Idempotency primitives not wired | High | Table exists but no universal write pipeline | Shared interceptor/service with hash conflict behavior, response replay and expiry policy |
| Outbox delivery gaps/duplicates | High | Table exists; worker not visible in workspace | Same-transaction writes, SKIP LOCKED publisher, event IDs, consumer dedupe, retry/dead-letter monitoring |
| Pack logic scattered across services | High | Existing `Business.category` is a free string | Central capability resolver and pack schema guard; prohibit category branching in review/lint tests |
| Sensitive health-data leakage | Critical | Proposed patient/prescription links cross billing/clinical boundary | Separate module/schema permissions, minimum invoice snapshot, field encryption where appropriate, read/write audit and retention policy |
| FEFO override/compliance failure | Critical | No batch engine | Expired hard block, FEFO default, permissioned reasoned override, schedule register tests |
| Average-cost errors around negative stock/returns | High | Policy unresolved | Default negative off; approve edge-case formula before implementation; property-based tests |
| Deadlocks/hot rows | High | Stock balances and number series are contention points | Sorted locks, short transactions, retry policy, terminal-specific series, load/concurrency tests |
| Reporting drift from operational totals | High | No reporting model | Reports read immutable snapshots/summaries from same documents; reconciliation tests, no recomputation from mutable masters |
| Legacy tenant identifier mismatch | High | CUID legacy vs UUID NestJS | Durable entity map, never cast/derive IDs, orphan reports |
| Duplicate Sale/Bill/Invoice imports | High | Source semantics unavailable | Source-system keys, equivalence rules, checksums and manual conflict queue |
| Offline conflicts and payment safety | Critical | No sync design implemented | IndexedDB queue with UUID idempotency keys, ordered sync, explicit conflict state; disable network payment methods offline |
| Local print agent security | High | Local WebSocket agent proposed | Origin/token pairing, signed jobs, localhost-only binding, printer allowlist, no arbitrary raw command endpoint |
| Performance at 10k tenants | Medium/High | No operational workloads exist | Cursor indexes, partition only after evidence, k6 profiles, explain plans and per-tenant rate limits |
| Frontend contract divergence | High | Existing UI targets legacy routes and currently uses compatibility fallbacks | Versioned contracts/OpenAPI client; remove fallbacks module-by-module with contract tests |
| Destructive migration/cut-over | Critical | Large model consolidation | Dry run, backups, read-only legacy, per-business feature flag, reconciliation hard gate and rollback runbook |

## Compliance questions requiring a chartered accountant/legal reviewer

1. Approved GST rounding level and cash-rounding behavior.
2. Invoice/credit-note numbering and offline unused-number treatment.
3. Composition bill-of-supply text and restrictions.
4. Current e-invoice/e-way threshold applicability must remain configuration, not inferred law.
5. HSN/SAC and healthcare exemption defaults are suggestions only and must be verified.
6. Financial, prescription and clinical retention periods plus deletion/legal-hold behavior.
7. Pharmacy schedule-register format, drug-licence printing and prescription retention requirements by jurisdiction.

## Phase 1 entry gates

- Missing source repositories supplied or explicitly removed from Phase 1 scope.
- Data model and state-machine ADRs approved.
- CA approves tax/rounding/numbering assumptions.
- PostgreSQL version, RLS role model and deployment migration process confirmed.
- Performance SLOs and supported offline scope agreed.
