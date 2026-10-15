# Phase 1 retail core delivery

Date: 2026-10-09

## What was built

- One shared billing schema for retail and future packs; no parallel retail-only invoice or stock tables.
- Retail provisioning creates/enables the RETAIL pack, effective tax profile, piece unit, main stock location and billing terminal for an existing branch.
- Catalogue API lists item/variant/unit/tax/price data and creates items with a default variant.
- Decimal-only server tax calculator supports intra-state CGST/SGST, inter-state IGST, inclusive/exclusive price, cess, exemptions, composition supply and half-up paise rounding.
- Atomic invoice finalization validates tenant-owned terminal/items/units, allocates a terminal/fiscal-year number, calculates all totals server-side, conditionally decrements stock, appends ledger rows, creates payments and writes an outbox event in one transaction.
- Idempotency keys store a request hash; exact retries return the existing invoice and changed payloads return a conflict.
- Cash drawers can be opened and closed; expected cash is calculated from captured cash payments and the variance is recorded.
- Invoice retrieval returns seller tax data, immutable line snapshots, payments and the correct TAX INVOICE/BILL OF SUPPLY label.
- Sales-register and GST-summary v1 endpoints read the finalized invoice snapshots.
- Desktop counter screen supports barcode/name/SKU search, fast add, quantities, terminal/state/payment selection, finalization and browser printing.

## Schema and migration

Existing migration `20261008000100_phase1_billing_core` supplies the core tables. New migration `20261009000100_phase1_integrity_guards` adds:

- one open drawer per business/terminal;
- stock reservation and document total checks;
- append-only stock-ledger trigger;
- finalized-document immutability trigger;
- captured-payment immutability trigger.

The new migration is checked in but was not applied automatically. Prisma attempted to download a Windows schema engine in this restricted environment and could not access the network.

## Endpoints

All routes use the authenticated membership tenant.

| Method | Route | Permission | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/business/catalogue/setup/retail` | `settings:manage` | Provision retail defaults for a branch |
| GET | `/api/v1/business/catalogue/setup` | `catalogue:read` | Units, rates, locations and terminals |
| GET | `/api/v1/business/catalogue/items?search=` | `catalogue:read` | Counter catalogue search |
| POST | `/api/v1/business/catalogue/items` | `catalogue:manage` | Create item and default variant |
| GET | `/api/v1/business/sales` | `billing:read` | Recent sales documents |
| GET | `/api/v1/business/sales/:documentId` | `billing:read` | GST invoice payload |
| POST | `/api/v1/business/sales/finalize` | `billing:create` | Idempotent atomic invoice finalization |
| POST | `/api/v1/business/sales/cash-drawers/open` | `billing:create` | Open drawer |
| POST | `/api/v1/business/sales/cash-drawers/:drawerId/close` | `billing:create` | Close/count drawer |
| GET | `/api/v1/business/reports/sales-register` | `reports:view` | Sales register v1 |
| GET | `/api/v1/business/reports/gst-summary` | `reports:view` | GST totals v1 |

The counter UI is `/dashboard/business/billing` and is linked from the existing business navigation.

## Tests and validation

- API TypeScript typecheck: passed.
- API Nest production build: passed.
- API Jest: 4 suites, 10 tests passed.
- Tax tests cover exclusive intra-state, inclusive inter-state, exempt supply and invalid discount.
- Frontend Vite production build: passed (3,022 modules transformed).
- Repository-wide ESLint is not a passing baseline: it reports 64 errors across existing and new files, primarily mandatory return annotations and the rule rejecting empty Nest module classes. This is recorded rather than hidden.
- Database integration/concurrency tests were not run because a reachable test PostgreSQL instance/schema engine was unavailable. They remain a release gate.

## Exact commands

From the repository root:

```powershell
npm install
npm run prisma:generate --workspace=@logisaar/api
npm run prisma:migrate:deploy --workspace=@logisaar/api
npm run typecheck --workspace=@logisaar/api
npm test --workspace=@logisaar/api -- --runInBand
npm run build --workspace=@logisaar/api
npm run start:dev --workspace=@logisaar/api
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/dashboard/business/billing` after login. Before billing, provision a retail branch through `POST /api/v1/business/catalogue/setup/retail`, create catalogue data and load an opening stock balance/ledger entry for stock-tracked goods.

## CA/compliance decisions still required

- Confirm line-level half-up rounding and invoice round-off policy.
- Confirm composition bill wording and fields.
- Confirm GST report classification rules and filing formats; current endpoint is a summary, not a filing artifact.
- Confirm legal number-series gap/void register and offline allocation policy.
- Confirm retention period, invoice cancellation window and credit-note rules.

## Remaining risks and gates

- Opening-stock, price-list and tax-rate administration screens/APIs are not yet a complete operator workflow; current schema or controlled administration must provide these records.
- The counter screen uses browser printing; ESC/POS/local print-agent support is deferred.
- RLS policies must be tested using the deployed non-owner application role; PostgreSQL owners can bypass RLS.
- The invoice transaction needs container-backed concurrency tests for last-unit sales, first-use number-series races and parallel duplicate idempotency keys.
- Same-tenant relationships are verified in services but still need composite database foreign keys where practical.
- Sales register/GST summary are JSON v1; CSV/XLSX and statutory filing exports are later delivery work.
- Loyalty award/redemption and offline sync are Phase 7 work.
