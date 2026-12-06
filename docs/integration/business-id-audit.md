# Permanent Business IDs and business audit history

Each business retains its internal UUID and receives a permanent, unique nine-digit
`businessCode` in the range 100000000–999999999. Both panels display this code
before the current business name. The code grants no permissions.

## Deployment

From the repository root, with the intended database configured in the API environment:

```powershell
npm run prisma:migrate:deploy
npm run prisma:generate
npm run build --workspace=@logisaar/api
npm --prefix frontend run build
npm --prefix super-admin run build
```

Restart the API after deploying the migrations and generated client. The migrations are:

- `apps/api/prisma/migrations/20261203000200_business_id_and_audit_logs/migration.sql`
- `apps/api/prisma/migrations/20261204000100_durable_business_audit/migration.sql`

The first migration backfills existing businesses without changing UUIDs or foreign
keys. It enriches reliably linked historical events without creating past events.
Historical source and outcome remain `UNKNOWN` when those fields were not available.
The allocation ledger survives business deletion and prevents reuse. Database
constraints and triggers enforce format, uniqueness, immutable IDs, and append-only
business audit history. Replaying both migration SQL files preserves IDs and event counts.

## API

`GET /api/v1/admin/businesses/:businessCode/audit-logs?page=1&limit=15&action=`

This route requires an authenticated, active super administrator. It validates the
exact nine-digit code, resolves the business in the database, and queries only that
business's events. Results include `business`, `items`, `total`, `page`, and `limit`.
Events sort by server timestamp and ID descending. The limit is capped at 100.
Invalid IDs return 400; unknown businesses return 404; a known business without
events returns an empty list. Event details accompany the paginated rows for the
Master Panel inspector.

`GET /api/v1/admin/audit-logs?businessId=482731650` uses the same exact lookup.
`GET /api/v1/admin/businesses/:id` accepts a code or the existing internal UUID.
`GET /api/v1/tenancy/current` derives the business from the verified membership and
returns its code and current name. Request parameters cannot select another tenant.

## Durability and coverage

The Prisma adapter sets transaction-local audit context from the authenticated
request. Standalone writes, interactive transactions, batch transactions, and raw
SQL all preserve that context. The row triggers append safe before/after snapshots,
changed field names, actor and role, originating panel/process, affected record ID,
stable business code, outcome, and server timestamp in the change's transaction.
A failed audit insert aborts the associated write. Semantic service events may
accompany individual row events.

Triggers cover tables with `business_id` and their foreign-key children, including
legacy salon and kirana tables outside Prisma. Shared user updates are recorded
for each affected business membership. The startup paths that create legacy tables
refresh trigger installation. New schema migrations should call
`SELECT install_business_audit_triggers()` after adding tenant tables. Changes that
cannot be reliably linked to an existing business or allocation ledger are not
attributed to an invented business.

Secrets and document contents are redacted at the audit boundary and on API reads.
Loyalty QR credentials now use `branch_loyalty_credentials`; historical credentials
are copied there without changing the original audit record. Newly generated QR
events contain no credentials. Configuration-only platform rows that historically
use the audit table remain compatible; business audit rows cannot be modified.

Exports/downloads and supported authentication actions also produce semantic
events. Accepted in-memory business actions await a durable backend audit event
before the response; database changes already have atomic row events. Offline
sale replay uses the existing operation and sale idempotency rules;
receipt polling and terminal heartbeat changes do not create duplicate audit events.
Database writes outside authenticated requests use `SYSTEM` attribution. Historical
actions that were never recorded cannot be reconstructed. This does not add durable
storage to existing features that only maintain in-memory state.

## Verification (4 December 2026)

- 218 API unit tests passed; database-dependent suites skip without a test URL.
- 27 integration tests passed against an isolated PostgreSQL database.
- Four Master Panel API-client tests passed.
- API typecheck/build, both panel builds, Prisma schema validation, and diff whitespace checks passed.
- Real HTTP coverage includes simultaneous owner registration, duplicate registration,
  authenticated rename, tenant-scoped responses, unauthenticated/business-user rejection,
  exact Master Panel search, and offline sale acceptance/replay.
- Database coverage includes concurrent Master Panel creation, collision/idempotency
  allocation tests, standalone/batch/transaction/raw SQL attribution, child record
  logging, create/update/delete snapshots, rollback, immutable IDs/logs/ledger,
  pagination, and database-generated IDs when scripts omit the code.
- A legacy business and historical-event fixture were migrated successfully;
  the event received the correct code and retained unknown source/outcome. Replaying
  migration SQL left the business-ID checksum and total audit count unchanged.
- Repository-wide ESLint remains failing with thousands of findings across the
  codebase, including the feature worktree. No broad lint cleanup was attempted.
- Panel verification used production builds; interactive browser visual QA was not performed.

To repeat integration verification, set `DINING_TEST_DATABASE_URL` to a dedicated
database whose name contains `dining_integration`, apply migrations, and run:

```powershell
npm run test:integration
node --test --test-isolation=none super-admin/test/api.test.mjs
```

## Changed files

Database and common infrastructure:

- `apps/api/prisma/schema.prisma`
- The two migration files listed above
- `apps/api/src/app.module.ts`
- `apps/api/src/database/prisma.service.ts`
- `apps/api/src/database/audited-client.ts`
- `apps/api/src/common/utils/business-code.ts`
- `apps/api/src/common/audit/audit-context.ts`
- `apps/api/src/common/audit/audit-sanitizer.ts`
- `apps/api/src/common/audit/audit.service.ts`
- `apps/api/src/common/audit/audit.module.ts`
- `apps/api/src/common/audit/business-audit.interceptor.ts`

Backend flows:

- `apps/api/src/modules/admin/admin.controller.ts`
- `apps/api/src/modules/admin/admin.service.ts`
- `apps/api/src/modules/admin/admin-staff.service.ts`
- `apps/api/src/modules/branches/branches.service.ts`
- `apps/api/src/modules/customer/customer.service.ts`
- `apps/api/src/modules/hotel/hotel.service.ts`
- `apps/api/src/modules/identity/identity.service.ts`
- `apps/api/src/modules/identity/identity.types.ts`
- `apps/api/src/modules/phase7/phase7.service.ts`
- `apps/api/src/modules/sales/sales.service.ts`
- `apps/api/src/modules/salon/salon.service.ts`
- `apps/api/src/modules/tenancy/tenancy.service.ts`

Business Panel:

- `frontend/src/modules/settings/pages/BusinessProfilePage.jsx`
- `frontend/src/shared/components/layout/BusinessIdFooter.jsx`
- `frontend/src/shared/components/layout/AppShell.jsx`
- `frontend/src/shared/components/layout/AppTopNav.jsx`
- `frontend/src/shared/components/layout/CafeOwnerTopBar.jsx`
- `frontend/src/shared/components/layout/PosLayout.jsx`
- `frontend/src/shared/store/authStore.js`

Master Panel:

- `super-admin/src/app/audit-logs/AuditLogsPage.jsx`
- `super-admin/src/app/businesses/BusinessesPage.jsx`
- `super-admin/src/app/dashboard/DashboardPage.jsx`
- `super-admin/src/services/adminService.js`

Tests and handoff:

- `apps/api/src/common/audit/business-id-audit.spec.ts`
- `apps/api/src/modules/phase7/loyalty.integration.spec.ts`
- `apps/api/test/business-audit.integration.spec.ts`
- `apps/api/test/dining.integration.spec.ts`
- `apps/api/test/financial-immutability.integration.spec.ts`
- `docs/integration/business-id-audit.md`
