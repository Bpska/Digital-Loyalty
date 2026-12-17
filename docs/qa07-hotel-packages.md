# QA-07: Stays packages server error

Status: source/migration/UI fixes implemented and verified locally, including production frontend build and Chrome interaction checks. **Not deployed to beta.** The exact reported beta exception remains unconfirmed because failed-request server logs, demo sessions and deployment access are unavailable.

## Trace and findings

`GET /api/v1/business/hotel/packages` exists. The controller takes the authenticated principal's active business and optional selected `propertyId`. `HotelExtranetService` opens a tenant transaction and resolves a property with both that business ID and the explicit property ID. With no query parameter, the existing default owned-property selection remains in effect. A nonexistent/foreign explicit property returns 404 rather than selecting another hotel.

The service queries Prisma `HotelPackage`, backed by `hotel_packages`. The initial local read-only probe found the generated delegate and all table columns present; the original read returned success with zero rows. This did **not** reproduce the beta 500 on the already-provisioned local database.

However, the repository had **no migration creating `hotel_packages`**, despite using the Prisma model. A migration-only deployment can therefore lack the table. A controlled local audit temporarily hid the table inside a savepoint, called the actual service, and captured Prisma **P2021 (missing table)**. It then restored the table and rolled back all fixtures. This confirms a deployment defect that produces the server error, while the exact beta cause still needs log/schema confirmation.

Two additional source defects affected the visible feature:

- Package request failures were caught as `[]`, so genuine server/access errors looked like an empty property.
- The UI displayed/submitted `packagePrice` and `minStayNights`, while the existing API/model use `price` and `durationNights`. Saved amounts could display as NaN, and the creation request did not match its DTO.

## Changes

- Added `20261212000300_hotel_packages/migration.sql` matching the existing model. It creates the missing table, property FK and index, preserves pre-provisioned tables, and adds optional metadata/service columns missing from older shapes. No existing price or package row is overwritten.
- Replaced package Prisma `any` casts with typed delegates. An outdated generated client is now caught during compilation.
- Preserved workspace/property predicates and existing toggle/delete ownership checks. Missing workspace context is rejected before a query, malformed selected IDs return 400, and foreign/missing properties retain 404. Default-property resolution remains scoped to the active business.
- Package reads safely normalize absent/null/invalid legacy service lists to renderable string arrays. Optional descriptions, category references and validity dates remain nullable. New service entries must be strings; this avoids introducing more malformed service-list records.
- Added a shared package display used by Room Pricing and the existing Discounts & Packages view. It displays canonical saved prices/durations, optional services/dates, **“No packages yet.”**, loading, and genuine errors with retry. Existing management controls remain available in the management view.
- Fixed the existing form's outgoing keys to `price` and `durationNights`; the label now describes the existing API's package duration. This aligns the UI with the current model rather than changing package pricing policy.
- Reads now preserve failures instead of turning them into empty results. Property changes clear old packages; the section's request-revision guard prevents older responses from overwriting the newly selected property's data.

## Checks completed

| Check | Result |
| --- | --- |
| Initial local probe | Delegate/table present; original service returned 0 rows successfully |
| Controlled server-error reproduction | Actual service raised Prisma P2021 when the table was temporarily absent; original table restored via savepoint |
| Migration | Clean creation, legacy optional-column repair, repeat execution, and existing price/row preservation passed |
| Real PostgreSQL saved packages | Created through the existing service, reread canonical prices/durations, and handled null optional descriptions/dates/services safely |
| Legacy JSON service metadata | JSON null, object-shaped values and mixed arrays did not crash reads; only valid service strings displayed |
| Empty and switching | A/saved → empty → C/saved → A/saved stayed property-scoped; default owned-property read worked |
| Workspace isolation | Foreign property, toggle and delete access denied |
| Cleanup | All database fixtures and temporary DDL/schema changes rolled back; dummy business removal checked |
| API tests | **27 passed** across packages, seasonal pricing, rate plans and existing access controls |
| API states | Saved/empty 200; signed out 401; foreign property 404; malformed ID 400; a genuine query failure remained 500 |
| Frontend tests | **8 passed**: selected-property request params, error/empty distinction, canonical create payload, saved-price/duration markup, optional/malformed metadata, exact empty text, loading/retry states, existing management controls |
| API TypeScript | Passed |
| Changed JS/JSX syntax and tracked-file whitespace | Passed |
| Production frontend build | Passed on the completion pass; existing PostCSS/import/chunk warnings remain |
| Production API build | Passed (`nest build`) on the completion pass |
| Chrome interactions | **9 assertions passed**: saved fields with optional metadata absent, selected-property empty state, switching, delayed-old-response protection, real error/retry states, successful retry, canonical form submission, save/reload, no runtime exceptions |
| Live Stays demo / failed-request backend logs / deployed migration state | **Unverified**: no deployment/demo access |

The HTTP tests exercise the actual Nest/Fastify controller/service and authentication/permission guards with real JWT verification and fixture repositories. The rollback audit separately tests real PostgreSQL records, migrations and Prisma calls. The completion-pass Chrome test uses the actual Room Pricing component with a fixture Axios adapter and local-storage persistence. It holds an older request while switching properties, injects a 500, retries, submits a package and reloads it. This is browser UI verification, not a live backend/demo-account walkthrough. No beta package or deployment was changed.

On the completion pass, a fresh credential-free beta check still returned HTTP 200 for `/hotel/room-pricing` without a redirect, and HTTPS port 443 refused the connection. QA-01 TLS and the live migration/deployment remain pending server access.

## Files changed

- `apps/api/prisma/migrations/20261212000300_hotel_packages/migration.sql`
- `apps/api/src/modules/hotel/hotel-extranet.controller.ts`
- `apps/api/src/modules/hotel/hotel-extranet.service.ts`
- `apps/api/src/modules/hotel/dto/hotel-extranet.dto.ts`
- `apps/api/src/modules/hotel/hotel-packages.spec.ts`
- `apps/api/scripts/probe-hotel-packages.ts`
- `apps/api/scripts/audit-hotel-packages.ts`
- `frontend/src/modules/hotel/api/hotelApi.js`
- `frontend/src/modules/hotel/pages/PricingRevenueSuitePage.jsx`
- `frontend/src/modules/hotel/components/HotelPackages.jsx`
- `frontend/src/modules/hotel/utils/packages.js`
- `frontend/src/modules/hotel/utils/packages.test.js`
- `frontend/scripts/qa/packages-render.test.mjs`
- `frontend/scripts/qa/packages-browser-fixture.jsx`
- `frontend/scripts/qa/packages-browser-qa.mjs`
- This report.

Earlier QA work and unrelated workspace edits were preserved.

## Required deployment and verification

1. Inspect the failed beta request's timestamp/request ID and backend exception. Confirm its active business/property ID, applied migrations, table/columns and generated client version. Check whether it is P2021, P2022, an undefined generated delegate, or another failure; do not assume a beta log result from the local reproduction. Keep tokens/passwords out of evidence.
2. Back up the database through the normal deployment process. Build the API with the generated Prisma client and apply migrations through the existing production step (`npm run prisma:migrate:deploy` from `apps/api`, or its container equivalent). The new migration must ship before relying on packages in a migration-only database. Compare mandatory legacy fields/types before rollout; this migration does not guess repairs to unrelated incompatible fields.
3. Deploy API/frontend together. Use the QA-01 HTTPS origin for demo sign-in. Verify a property with saved packages, one without packages, switching back, rapid switching under throttling, and retry after a genuine injected failure. Confirm each GET's `propertyId` matches the selection and the exact empty text follows only a successful empty response.
4. Verify canonical price/duration, optional validity dates/descriptions/services, existing package controls, and another workspace's access denial. A failed query must remain an error rather than HTTP 200 with fabricated empty packages.

An earlier Chrome command was rejected because automatic approval review could not complete with exhausted workspace credits. That was a review failure, not a safety decision. On the later user-requested completion pass, approval review succeeded for the production build and Chrome regression, and both ran successfully. Only live deployment/log/demo access remains missing.

## Repeat local checks

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-packages.spec.ts src/modules/hotel/hotel-seasonal-pricing.spec.ts src/modules/hotel/hotel-rate-plans.spec.ts src/common/auth/access-security.spec.ts
node --test --test-isolation=none frontend/scripts/qa/packages-render.test.mjs frontend/src/modules/hotel/utils/packages.test.js
node frontend/scripts/qa/packages-browser-qa.mjs
npm --prefix frontend run build
npm run build --workspace=@logisaar/api
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`:

```powershell
node ../../node_modules/ts-node/dist/bin.js scripts/probe-hotel-packages.ts
node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-packages.ts
```

The probe is read-only. The audit creates temporary fixtures/schemas and briefly renames a table behind a savepoint, then rolls everything back. It uses a two-second lock timeout. Both refuse non-local database hosts. Run the audit only against a disposable/local database, never beta or a tunnel to a live database.
