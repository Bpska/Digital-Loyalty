# Phase 2 delivery report

## Built

- Per-room-type, per-calendar-night inventory with `total`, `sold`, `held`, `blocked`, `out_of_order`, stop-sell and optimistic version fields.
- Per-room-type/rate-plan nightly prices and restrictions: minimum/maximum stay, CTA, CTD and stop-sell.
- A nightly 02:15 application job maintains a 400-day ARI horizon; an idempotent manual generator endpoint is also available.
- Set-based, weekday-filtered bulk edits across a maximum 400-day range.
- Last-bulk-change undo using a stored before-snapshot.
- Physical room creation increases future inventory. Moving a physical room into/out of order updates future availability and refuses changes that would make availability negative.
- Business dashboard rate-and-availability calendar with low-availability/sold-out colour states, range selection, weekday selection, bulk updates, horizon generation and undo.

## Database

Migration `20261009000500_phase5_hotel_ari` creates:

- `hotel_inventory_days`
- `hotel_rate_days`
- `hotel_restriction_days`
- `hotel_ari_change_batches`

It includes hot-table indexes, uniqueness constraints, non-negative availability checks, stay-rule checks and tenant RLS. The migration was applied to local PostgreSQL.

## Endpoints

- `GET /api/v1/business/hotel/properties/:propertyId/ari?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `POST /api/v1/business/hotel/properties/:propertyId/ari/generate`
- `POST /api/v1/business/hotel/properties/:propertyId/ari/bulk`
- `POST /api/v1/business/hotel/properties/:propertyId/ari/undo-last`

All writes require `Idempotency-Key`. OpenAPI was regenerated at `packages/contracts/openapi.json`.

## Verification

- Prisma schema validation and client generation: passed.
- PostgreSQL migration: applied.
- Backend typecheck and Nest build: passed.
- Jest: 8 suites and 28 tests passed.
- Frontend Vite build: passed, 3,027 modules transformed.
- OpenAPI generation: passed.

## Run

```powershell
npm run dev:api
npm run dev:web
```

Open `http://localhost:5173/dashboard/business/hotel/calendar`.

## Phase boundary

Phase 3 adds the single server pricing engine, promotion selection, taxes, signed expiring quotes and exhaustive pricing tests. The current zero rate means "not configured" and must never be sold by Phase 3.
