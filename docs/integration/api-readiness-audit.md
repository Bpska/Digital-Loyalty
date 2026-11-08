# API readiness audit — 6 November 2026

The application is **not ready for production release**. A fresh review on 6 November 2026 expanded the existing smoke runner and reproduced **32 failures in 1,020 HTTP checks**, including missing authentication routes and server errors on malformed requests. Existing fixes in the workspace were preserved; this review changes the audit runner and evidence, not the application implementation.

## Verification

| Check | Result |
| --- | --- |
| Registered HTTP routes, including `/auth` and `/identity` aliases | 247 inventoried |
| HTTP probes using the full Nest/Fastify application | 988 passed, 32 failed, 1,020 total |
| Anonymous requests | All 247 routes checked; all 226 protected routes returned 401 |
| Invalid JWT requests | All 226 protected routes returned 401 |
| Customer access to business/admin reads | 73 denial checks passed |
| Customer access to privileged routes across all HTTP methods | 176 denial checks passed |
| Foreign hotel property queries | 19 checks passed; access denied or a tenant-scoped empty collection |
| Password bypass attempts | All 6 formerly accepted passwords rejected for an unrelated account |
| Default API automated tests | 21 suites / 90 tests passed; 2 suites / 9 database tests skipped |
| Dedicated integration command | 2 suites, 9 tests passed |
| Combined automated test coverage from the two commands | All 23 suites / 99 tests exercised and passed |
| Database migrations in the existing disposable database | All 18 recorded as completed; all 18 file checksums match |
| API TypeScript and production build | Passed |
| Dining client contract tests / component checks | 3 passed / 4 passed |
| API lint | Failed: 1,260 errors, 0 warnings |
| Checked-in OpenAPI coverage | 116 documented paths versus 211 current paths; 122 current method/path operations missing, 0 removed operations |

The HTTP probes also cover registration, correct-password login, business setup, hotel property creation, authenticated reads, empty request bodies, valid staff/module requests, role changes taking effect with an existing token, hotel media/maintenance/inbox/GRC access boundaries, refresh rotation, refresh-token reuse and revoked-session rejection. The expanded checks add customer denial tests for privileged writes/deletes, web authentication route compatibility, malformed read IDs, invalid admin pagination/bodies and a valid hotel night-audit request. Full per-request evidence and contract drift are in [api-audit-results.json](api-audit-results.json).

Tests ran on Windows with Node 24.19.0, PostgreSQL 18.4 and an isolated Redis 5.0.14.1 instance. PostgreSQL and Redis were started on separate local ports for this audit. The dining integration tests also used a non-superuser database role with row-level security enabled. The full HTTP audit used the actual application, database and authentication guards through Fastify injection; it bypassed the network proxy. This is not a production-environment match: the deployment definition uses Node 22, PostgreSQL 16 and Redis 7. Web-panel builds reported in the earlier audit were not rerun during this review.

## Newly reproduced failures

| Failure group | Failed checks | Observed behavior | Required change |
| --- | --- | --- | --- |
| Web authentication routes | 5 | `POST /auth/otp/send`, `/auth/otp/verify`, `/auth/forgot-password`, `/auth/reset-password` and `/auth/google` return 404 | Implement the routes used by the web clients or remove those advertised flows before release |
| Hotel night audit | 1 | A valid authenticated `POST /business/hotel/operations/night-audit/execute` returns 501 | Complete booking/folio reconciliation and audit execution before enabling this feature |
| Malformed UUID reads | 2 | `/customer/orders/not-a-uuid` and `/business/hotel/grc/not-a-uuid` return 500 | Validate UUID route parameters before querying PostgreSQL |
| Admin pagination | 20 | All four list endpoints return 500 for `page=-1`; invalid strings, negative limits and `limit=1000000` are accepted with 200 | Use validated pagination DTOs and enforce a maximum page size |
| Admin mutation bodies | 4 | Empty business/plan creation payloads and invalid business/user status payloads return 500 | Replace inline TypeScript body types with runtime-validated DTOs |

Paths above are relative to `/api/v1`. Admin pagination failures affect `/admin/businesses`, `/admin/users`, `/admin/transactions` and `/admin/audit-logs`. The 32 failures are individual probes, not 32 distinct bugs. Ten produced HTTP 500; other failures were missing routes, unavailable functionality or failure to reject invalid input.

The active web callers are in `frontend/src/modules/auth/api/authApi.js` and `frontend/src/shared/store/authStore.js`. Admin request bodies are currently inline types in `apps/api/src/modules/admin/admin.controller.ts`, so the global validation pipe cannot validate them as DTO classes.

The committed `packages/contracts/openapi.json` also omits 95 current paths and 122 current method/path operations. The audit records the complete operation list under `contractDrift`. Current CI applies migrations and runs the default test command, but does not set `DINING_TEST_DATABASE_URL`, invoke the dedicated integration command, run API lint, or enforce OpenAPI drift. A green pipeline therefore does not currently establish those release gates.

## Existing fixes present in the workspace

The following changes were already present when this review began. Their relevant regression tests and original smoke scenarios pass in the fresh run.

- Removed six hardcoded password alternatives from login. Authentication now requires a successful Argon2 check against the account's stored hash, including when a stored hash is malformed. Added nine regression tests.
- Added business membership and permission checks to setup/staff/module/audit endpoints. Customer sessions can no longer issue queries with an undefined tenant and receive other businesses' data. Staff accounts cannot change modules or invite staff.
- Added validation decorators to staff invitations and module toggles so valid payloads work and invalid payloads are rejected. Required nested setup objects now produce HTTP 400 when absent.
- Enforced hotel property ownership before extranet queries, checked ownership for media deletion, maintenance updates and inbox messages, scoped GRC reads and validated referenced GRC bookings. The operations dashboard now checks property ownership before loading rooms.
- Return HTTP 404 for missing staff memberships and maintenance tickets instead of exposing Prisma failures as HTTP 500.
- Corrected financial DELETE triggers in `20261106000300_allow_draft_document_cleanup`. Draft documents and pending payments can be deleted; finalized documents and captured/refunded payments remain immutable. Added five real-database regression tests. This also fixes teardown of the dining integration fixtures.
- Repaired `npm run test:integration`, which previously referenced a missing Jest configuration file. It now requires a dedicated test database and runs the database integration suites.
- Added `npm run test:api:smoke` and a repeatable, guarded HTTP audit runner.

## Remaining readiness gaps

1. **Lint remains red.** The API has 1,260 existing lint errors across implementation and tests. Passing TypeScript does not resolve these findings.
2. **Some customer APIs return placeholders.** Rewards, coupons and notifications return empty collections. Notification read operations and review tracking acknowledge requests without persisting those actions. See [customer.controller.ts](../../apps/api/src/modules/customer/customer.controller.ts).
3. **Hotel night audit is unavailable.** A valid request reaches an explicit `NotImplementedException` until booking/folio reconciliation is implemented. See [hotel-extranet.service.ts](../../apps/api/src/modules/hotel/hotel-extranet.service.ts).
4. **Push delivery is a stub.** Firebase initialization and send operations remain commented out, even when service-account configuration is present. See [push-notification.service.ts](../../apps/api/src/infrastructure/push/push-notification.service.ts).
5. **Some admin metrics are fabricated fallbacks.** Empty data produces hardcoded revenue/reward numbers, analytics include static sample values, and user loyalty points are randomly generated on each list request. HTTP 200 does not establish metric accuracy. See [admin.service.ts](../../apps/api/src/modules/admin/admin.service.ts).
6. **The root Docker Compose file is stale.** It references `./backend`, `./backend/.env` and a backend `production` build target, while the current API is under `apps/api`. The newer `deploy/compose.production.yml` is a separate deployment definition. The root Nginx config expects `dlv_frontend`, while the production Compose frontend has no explicit matching container name. Confirm which proxy/network arrangement is actually deployed.
7. **Production checks remain unverified.** Container startup and `nginx -t` were not rerun; the earlier audit recorded Docker Desktop as unavailable and no local Nginx binary. TLS certificates, real DNS, live deployment routing, provider payments/webhooks, SMTP delivery, mobile-device behavior and production load were not tested.

These are smoke and regression results, not exhaustive successful workflows for every endpoint. Authenticated happy-path writes are covered for selected flows; admin mutations, every malformed query combination and the complete hotel booking/payment/check-in/checkout lifecycle still need dedicated integration coverage.

The report counts accepted routing/guard/validation responses, including expected 400 and 404 responses. A passing probe does not necessarily mean a successful business operation. No staging load/soak test, live provider transaction or production cutover was performed. Prisma's migration-status command was blocked by the local schema-engine process restrictions; migration state was instead checked directly through PostgreSQL and compared with SHA-256 hashes of all 18 migration files. This run reused the isolated audit database; it did not repeat a fresh-database migration deployment.

## Reproduce

Use disposable services. The HTTP runner refuses a non-local database, a database name without `api_audit`, or Redis on the usual port 6379. The dining suites additionally require `dining_integration` in the database name. The runner creates audit fixtures in that disposable database and leaves them there for inspection; discard the database after use.

`npm run test:api:smoke` currently exits with status 1 because it reproduces the failures above. Keep those checks enabled while fixing the application. The integration tests pass separately.

```powershell
$env:DATABASE_URL = 'postgresql://api_audit@127.0.0.1:55433/api_audit_dining_integration'
$env:DIRECT_URL = $env:DATABASE_URL
$env:REDIS_CACHE_URL = 'redis://127.0.0.1:56379/0'
$env:REDIS_QUEUE_URL = 'redis://127.0.0.1:56379/1'
$env:DINING_TEST_DATABASE_URL = $env:DATABASE_URL
$env:DINING_TEST_RLS = 'true'

npm run prisma:migrate:deploy --workspace=@logisaar/api
npm run typecheck --workspace=@logisaar/api
npm run build --workspace=@logisaar/api
npm test --workspace=@logisaar/api
npm run test:integration
npm run test:api:smoke
node --experimental-vm-modules tools/test-dining-clients.mjs
node tools/test-components.mjs
```

The trigger migration has only been applied to the isolated audit database. Deploy it through the normal migration process when releasing these changes.
