# QA-05: Room Pricing rate-plan GET

Status: implemented and locally verified; **not deployed to beta**. Live demo-hotel and deployed-route inspection remain unverified without deployment/demo access and browser review capacity.

## Root cause

The Room Pricing page calls `hotelApi.getRatePlans(propId)` with the selected property's ID. The client uses the same-origin `/api/v1` base and requests `/business/hotel/properties/:id/rate-plans`, matching the intended original URL. The API controller at `business/hotel` had **POST** `properties/:id/rate-plans` and **PATCH** `rate-plans/:id`, but no matching **GET**. The global API prefix is `api/v1`. In this source, the GET 404 is a missing-route defect, not a failing property lookup.

The page additionally caught every rate-plan failure as `[]`, while the client helper converted authentication failures to fallback data. The `ratePlans` state was never displayed. Consequently a missing route, an inaccessible property, and a legitimately empty property were indistinguishable in the UI.

The deployed binary/routes could not be independently inspected. This source defect matches the reported request, and the fixed original URL was exercised successfully in a local Nest/Fastify HTTP test.

## Changes

- Added `GET /api/v1/business/hotel/properties/:id/rate-plans` to the existing `HotelController`, with the same UUID validation, hotel-pack requirement and `catalogue:read` protection as other hotel reads.
- Added a lean read method to the existing `HotelService`. It first uses the existing tenant-scoped property access check, then returns that property's stored rate plans with room-type links, ordered by creation date/ID. It reuses existing tables and data; no migration is required. Inactive saved plans are retained and labeled in the UI, consistent with the existing property read.
- An accessible property without plans returns **200 `[]`**. Missing/foreign properties retain **404 `Property not found`**, authentication remains 401, invalid property IDs remain 400, and unavailable hotel-pack access remains 403. The list does not silently choose a different property.
- Rate-plan client reads preserve failures rather than converting them to empty lists. The selected property ID is used for every request; no unselected-property request is issued.
- Room Pricing now displays its saved plans, **“No rate plans yet.”**, loading, and error/retry states. Switching clears the previous plans. A request revision guard prevents a slower older refresh from overwriting a newer property's section data. The active-property label no longer falls back to the first property when the selected property is unavailable.
- Existing rate-plan create/update flows and earlier custom-bed-type changes were preserved.

## Checks completed

| Check | Result |
| --- | --- |
| API tests | **39 passed** across the rate-plan HTTP tests and existing room setup/access checks |
| Original GET with saved plans | 200 with the selected property's saved plan and room-type links |
| Accessible empty property | 200 with `[]` |
| Property switching | A → B → A HTTP requests each returned only the selected property's plan |
| Missing/foreign property | Lookup 404 with `Property not found`; no rate-plan query after failed property access |
| Access rules | Signed out 401, invalid UUID 400, disabled hotel pack 403, another business 404 |
| Real PostgreSQL audit | Existing create service saved dummy plans for two properties; list service reread both, returned empty for a third, passed A/B/empty/A switching, and rejected foreign/missing properties. All dummy writes/events/idempotency records rolled back and cleanup checked |
| Frontend checks | **6 passed**: selected-property request URLs, response unwrapping, successful empty result, preserved 401/403/404/500 failures, populated markup, exact empty text, loading/error/retry markup |
| Syntax checks | Changed pricing page, rate-plan component and hotel client passed JS/JSX syntax transpilation |
| API TypeScript | Passed after the final API/audit changes |
| Changed tracked files whitespace | Passed |
| Production frontend build | **Unverified**, escalation/review capacity unavailable |
| Live demo property / deployed endpoint / Chrome switching and delayed-response race | **Unverified**, deployment/demo access and browser execution unavailable |

HTTP tests use the actual controller, service and authentication/permission/pack guards, with real JWT verification and fixture database repositories. The PostgreSQL rollback audit separately tests persisted data through the real services. UI render tests use React's server renderer; they do not simulate interactive property selection or browser network timing. The request-revision protection is implemented, but a browser test of rapid switching remains outstanding.

Earlier automatic approval review rejected a Chrome run because workspace credits were exhausted. That was a review failure, not a safety decision, and no equivalent browser/build action was used to bypass it. The current beta changes are not applied, and QA-01 HTTPS remains a deployment prerequisite for the live walkthrough.

## Files changed

- `apps/api/src/modules/hotel/hotel.controller.ts`
- `apps/api/src/modules/hotel/hotel.service.ts`
- `apps/api/src/modules/hotel/hotel-rate-plans.spec.ts`
- `apps/api/scripts/audit-hotel-rate-plans.ts`
- `frontend/src/modules/hotel/api/hotelApi.js`
- `frontend/src/modules/hotel/pages/PricingRevenueSuitePage.jsx`
- `frontend/src/modules/hotel/components/HotelRatePlans.jsx`
- `frontend/src/modules/hotel/utils/propertyRatePlans.js`
- `frontend/src/modules/hotel/utils/propertyRatePlans.test.js`
- `frontend/scripts/qa/rate-plan-render.test.mjs`
- This report.

## Repeat checks

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-rate-plans.spec.ts src/modules/hotel/hotel-room-setup.spec.ts src/common/auth/access-security.spec.ts
node --test --test-isolation=none frontend/scripts/qa/rate-plan-render.test.mjs frontend/src/modules/hotel/utils/propertyRatePlans.test.js
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`: `node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-rate-plans.ts`. The audit rejects non-local database hosts and rolls back its fixtures.

After deploying API/frontend, verify over the QA-01 HTTPS origin with an authorized demo account: choose a populated property, choose an empty property, switch back, then switch quickly while throttling the network. Inspect the exact property ID in each GET and the saved plan names. Check the empty text only follows a successful empty response; an unavailable property must retain its error. Do not record credentials or bearer tokens.
