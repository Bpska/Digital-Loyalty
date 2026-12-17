# QA-06: seasonal-pricing server error

Status: migration, server and UI fixes implemented and verified locally. **Not deployed to beta.** The exact reported beta exception remains unconfirmed because server logs, demo sessions and deployment access were unavailable.

## Investigation and reproduction

The route exists: `GET /api/v1/business/hotel/seasonal-pricing`. The controller obtains the active business from the authenticated principal and forwards optional `propertyId`. The service enters the tenant transaction, finds an owned hotel property, reads `HotelSeasonalPricingRule` records and that property's room categories, then maps category name/base-rate information.

An explicit property ID is checked together with the active business. A foreign or nonexistent property returns 404. Omitting `propertyId` retains the existing owned-property fallback, now ordered deterministically by creation date/ID. Missing workspace context is rejected before an unscoped read; invalid property IDs are rejected as 400 before reaching Prisma.

The initial read-only probe found that the **local** generated Prisma client and `seasonal_pricing_rules` table already existed and the original GET service returned an empty list successfully. That did not reproduce the live 500. However, source inspection confirmed that **no checked-in migration created the table**, even though Prisma and the service used it. A database built only with the committed deployment migrations could therefore lack the table.

The local rollback audit reproduced that precise failure by temporarily hiding the table behind a savepoint and calling the actual service: Prisma returned **`P2021` (missing table)**. The savepoint restored the original table immediately afterward. This establishes a real deployment defect that causes the endpoint's server error; it does **not** prove the inaccessible beta server has that same exception. Beta logs/schema still need to distinguish P2021, missing columns (P2022), a stale generated client, or another failure.

The UI compounded the problem by catching seasonal-price errors as `[]`. A genuine 500 consequently looked like no configured prices, with no retry action. Seasonal data was loaded on Room Pricing but displayed only on the separate Seasonal Pricing tab.

## Changes

- Added `20261212000200_hotel_seasonal_pricing/migration.sql`, matching the existing Prisma model. It creates the missing table/index/property FK, preserves pre-provisioned tables, and adds the two optional metadata columns if absent. It was tested on clean and legacy-shaped schemas, repeated twice, with an existing legacy row preserved.
- Replaced seasonal model `any` casts with typed Prisma delegates so an outdated generated client is detected during compilation.
- Preserved property/business access predicates and made default selection deterministic. Missing workspace returns 403; malformed property IDs return 400; foreign/missing properties retain 404.
- Mapping tolerates null/absent descriptions, null category references, malformed/null pricing JSON and unavailable category records. A category-specific rule with a missing category is labeled **“Room category unavailable”**, rather than being presented as an all-category rule. Price application policies and stored adjustment amounts/types are not changed.
- Seasonal toggle/delete lookups now include the rule's owning workspace, retaining authorized actions while rejecting another hotel's rule.
- The seasonal client no longer turns request failures into successful empty data.
- Room Pricing displays saved seasonal prices, **“No seasonal pricing yet.”**, loading, and error/retry states. The existing Seasonal Pricing table uses the same feedback states. Property changes clear previous rules, and the existing request-revision guard prevents older responses from replacing the newly selected property's section data.

## Checks completed

| Check | Observed result |
| --- | --- |
| Local initial read-only probe | Prisma delegate/table present, service returned success with 0 rows |
| Controlled missing-table reproduction | Actual service raised Prisma P2021, then original table restored by savepoint rollback |
| Migration validation | Clean table creation, legacy optional-column repair, repeat execution and preservation of existing data passed in scratch schemas |
| Saved and empty prices using real PostgreSQL | Saved fixed/category rules reread correctly; empty property returned `[]`; A/empty/C/A switching stayed scoped; missing optional metadata and null pricing JSON were safe |
| Default workspace/property | Only owned property chosen; explicit foreign property denied |
| Cross-workspace writes | Toggle/delete denied for another hotel's rule |
| Database cleanup | All fixtures, schema changes and migration tests rolled back; dummy business removal confirmed |
| API HTTP/regression tests | **19 passed**, including seasonal pricing, QA-05 rate plans and existing access controls |
| API empty state | 200 `[]` for an accessible empty property |
| Genuine query failure | 500 retained rather than disguised as empty data |
| Access/validation | Signed out 401, foreign property 404, malformed property UUID 400, missing workspace rejected |
| Frontend tests | **5 passed**: selected-property params and response handling, preserved 401/403/404/500 failures, exact empty text, saved amounts with optional fields absent, loading and error/retry markup |
| API TypeScript | Passed |
| Changed JS/JSX syntax and tracked-file whitespace | Passed |
| Production frontend build / live Chrome interactions | **Unverified**, required escalation/review capacity unavailable |
| Beta demo reproduction / failed-request server logs / deployment migration state | **Unverified**, no server/demo access |

The HTTP tests use the actual Nest/Fastify controller/service and auth/permission guards with real JWT verification and fixture repositories. The PostgreSQL audit separately uses real tables and Prisma operations. UI tests use server rendering, so browser property clicks, throttled response ordering and retry-button interactions remain manual checks. No live business data was changed.

## Files changed

- `apps/api/prisma/migrations/20261212000200_hotel_seasonal_pricing/migration.sql`
- `apps/api/src/modules/hotel/hotel-extranet.controller.ts`
- `apps/api/src/modules/hotel/hotel-extranet.service.ts`
- `apps/api/src/modules/hotel/hotel-seasonal-pricing.spec.ts`
- `apps/api/scripts/probe-seasonal-pricing.ts`
- `apps/api/scripts/audit-hotel-seasonal-pricing.ts`
- `frontend/src/modules/hotel/api/hotelApi.js`
- `frontend/src/modules/hotel/pages/PricingRevenueSuitePage.jsx`
- `frontend/src/modules/hotel/components/HotelSeasonalPrices.jsx`
- `frontend/src/modules/hotel/utils/seasonalPricing.js`
- `frontend/src/modules/hotel/utils/seasonalPricing.test.js`
- `frontend/scripts/qa/seasonal-pricing-render.test.mjs`
- This report.

Pre-existing QA changes were preserved.

## Required deployment and remaining checks

1. With server access, identify the failed request's timestamp/request ID and inspect its exception code and applied migration state. Confirm the active principal business/property ID without recording credentials or bearer tokens. This is necessary to confirm the **specific beta** cause, rather than assuming it from the missing migration.
2. Back up the database using the normal deployment procedure. Build the API with the generated Prisma client, and run the existing production migration step (`npm run prisma:migrate:deploy` from `apps/api`, or the deployment's equivalent container command). The added migration must be shipped before relying on this endpoint on a database missing the table. A pre-existing table should be compared with the Prisma model before rollout; the migration does not guess repairs to unrelated mandatory legacy fields.
3. Deploy the API and owner frontend. Apply QA-01 HTTPS before live sign-in verification. The current endpoint/service access rules remain active; do not replace genuine database errors with empty results.
4. With the Stays demo account, open Room Pricing and the Seasonal Pricing tab. Verify a populated property, an empty property with **“No seasonal pricing yet.”**, and switching back/forth. Check the `propertyId` query matches the selected property and successful responses contain only that property's data. Test rapid switching under throttling and retry after an injected genuine failure.
5. Recheck a record with no description/all-category reference and a legacy category-specific record whose category is unavailable. Verify access denial from another hotel and sign-out behavior. Keep secrets out of screenshots/log excerpts.

Earlier automatic approval review rejected a Chrome run because workspace credits were exhausted. That was a review failure, not a determination of unsafe behavior. Browser/build escalation remains blocked until review capacity is restored; no equivalent command was used to bypass the rejection.

## Repeat local checks

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-seasonal-pricing.spec.ts src/modules/hotel/hotel-rate-plans.spec.ts src/common/auth/access-security.spec.ts
node --test --test-isolation=none frontend/scripts/qa/seasonal-pricing-render.test.mjs frontend/src/modules/hotel/utils/seasonalPricing.test.js
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`:

```powershell
node ../../node_modules/ts-node/dist/bin.js scripts/probe-seasonal-pricing.ts
node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-seasonal-pricing.ts
```

The probe is read-only. The audit performs temporary local DDL and fixture writes inside a transaction and savepoints, then rolls everything back. Both reject non-local database hosts. Use a disposable/local database only; do not run the audit against beta or through a tunnel to a live database. The audit's brief table rename uses a two-second lock timeout.
