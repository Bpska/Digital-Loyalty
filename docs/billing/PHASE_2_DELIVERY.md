# Phase 2 Restaurant/Café delivery

Date: 2026-10-09

## Delivered

- Restaurant/Café capability guard backed by enabled `BusinessIndustryPack` rows.
- Restaurant setup provisioning for kitchen stations and dining tables.
- Dining table and session lifecycle with one-open-session-per-table protection.
- Restaurant orders stored in the shared `SalesDocument`/`SalesLine` model using `ORDER`, `DINE_IN`, table/session references and server-calculated Decimal tax snapshots.
- Active dine-in price lookup and modifier price snapshots; client totals are not trusted.
- Station-based KOT generation from the same sales lines.
- KOT state machine: NEW → ACCEPTED → PREPARING → READY → SERVED, with cancellation only before ready.
- Outbox events for provisioning, table opening, order creation, KOT creation and KOT state changes.
- Restaurant extension schema for tables, sessions, kitchen stations, modifier groups/modifiers, recipes/recipe lines and KOTs.
- Tenant RLS policies, table/session/modifier/recipe checks and core foreign keys in the migration.
- Business table-map screen and polling kitchen-display screen.

## Migration

`20261009000200_phase2_restaurant` adds the Restaurant/Café enums, tables, indexes, checks, foreign keys, tenant RLS policies, item kitchen routing, sales-document table/session references and sales-line modifier/kitchen snapshots.

The migration is checked in but not automatically deployed.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/v1/business/restaurant/setup` | Enable/provision pack, stations and tables |
| GET | `/api/v1/business/restaurant/setup?branchId=` | Load tables, stations and open sessions |
| POST | `/api/v1/business/restaurant/tables/:tableId/open` | Open a table session |
| POST | `/api/v1/business/restaurant/sessions/:sessionId/close` | Close a settled table |
| POST | `/api/v1/business/restaurant/orders` | Create idempotent dine-in order |
| POST | `/api/v1/business/restaurant/orders/:documentId/kot` | Route new lines to station KOTs |
| GET | `/api/v1/business/restaurant/kitchen?branchId=` | Kitchen display queue |
| POST | `/api/v1/business/restaurant/kitchen/:ticketId/status` | Advance guarded KOT state |

UI routes:

- `/dashboard/business/restaurant`
- `/dashboard/business/kitchen`

## Verification

- Prisma schema validation: passed.
- API TypeScript typecheck: passed.
- API Nest build: passed.
- Jest: 5 suites, 13 tests passed.
- Frontend production build: passed, 3,024 modules transformed.
- New tests cover kitchen transition rejection and recipe yield/wastage quantity calculation.

## Commands

```powershell
npm run prisma:generate --workspace=@logisaar/api
npm run prisma:migrate:deploy --workspace=@logisaar/api
npm run typecheck --workspace=@logisaar/api
npm test --workspace=@logisaar/api -- --runInBand
npm run build --workspace=@logisaar/api
npm run start:dev --workspace=@logisaar/api
```

```powershell
cd frontend
npm run dev
```

## Not yet production-complete

The following Phase 2 requirements remain release blockers and must not be represented as complete:

- recipe and modifier administration APIs/screens;
- ingredient reservation/consumption/release through the stock ledger;
- converting or linking an ORDER to its final INVOICE;
- split bills, merged bills and transfer-table workflow;
- table QR customer ordering and realtime Socket.IO fan-out;
- KOT local printing and station printer configuration UI;
- container-backed tenant, concurrency and end-to-end restaurant tests.

The current delivery is the validated Phase 2 foundation, not final Restaurant/Café production sign-off.

## Continuation update

Additional completed APIs:

- `POST /business/restaurant/modifier-groups` creates validated modifier groups and optional ingredient deductions.
- `POST /business/restaurant/items/:itemId/modifier-groups` attaches a group to a shared item.
- `POST /business/restaurant/recipes` replaces a versioned recipe after validating tenant-owned ingredients and unit conversions.
- `POST /business/restaurant/sessions/:sessionId/transfer` atomically transfers a session and all open documents to an available table.
- `POST /business/restaurant/sessions/:sessionId/merge` atomically moves open documents into the target session and releases the source table.

After this continuation, API typecheck, all 13 tests, and the Nest production build pass.

The remaining accounting-sensitive blockers are unchanged: recipe/modifier stock posting, order-to-invoice conversion, split settlement, public QR ordering and database-backed concurrency tests. These require a coherent transaction design and are not represented as complete.

## Recipe stock posting update

Shared invoice finalization now expands `RECIPE` items into tenant-owned ingredient requirements, applies recipe yield, unit conversion and wastage, aggregates requirements in deterministic variant order, conditionally decrements balances with optimistic versions, and appends `RECIPE_CONSUMPTION` ledger entries in the same invoice transaction. Missing recipes, ingredients, conversions, balances or available stock block the entire invoice. API typecheck and all 13 tests pass after this change.

## Final cross-client verification requirement

After delivery phases 2–8, the release test must validate the NestJS API against all clients: business web, public QR ordering and Flutter customer application. It must cover base URLs for browser/Android emulator/physical device, authentication and refresh, DTO/response contracts, CORS, tenant isolation, pack guards, idempotency, loyalty events and representative end-to-end workflows. A client is not considered connected merely because it compiles.
