# Phase 1 delivery report

## Built

- Prisma models for properties, media metadata, amenities, versioned policies, room types, physical rooms and rate plans.
- Tenant-scoped NestJS APIs guarded by HOTEL pack and business permissions.
- Idempotent writes with audit records and same-transaction outbox events.
- Go-live validation requiring an active policy, room type and rate plan.
- Option A defaults: pay at hotel with a 20% advance.
- React business Hotel workspace for the complete Phase 1 setup flow.

## Database

Migration `20261009000400_phase4_hotel_foundation` includes foreign keys, check constraints, indexes, tenant RLS and amenity seed data. It was applied successfully to the local PostgreSQL database. The four verified pre-existing migrations were first recorded as the local baseline because this database predated Prisma's migration ledger.

## Endpoints

- `GET /api/v1/business/hotel/amenities`
- `GET|POST /api/v1/business/hotel/properties`
- `GET|PATCH /api/v1/business/hotel/properties/:id`
- `POST /api/v1/business/hotel/properties/:id/amenities`
- `POST /api/v1/business/hotel/properties/:id/policies`
- `POST /api/v1/business/hotel/properties/:id/room-types`
- `PATCH /api/v1/business/hotel/room-types/:id`
- `POST /api/v1/business/hotel/properties/:id/rooms`
- `PATCH /api/v1/business/hotel/rooms/:id`
- `POST /api/v1/business/hotel/properties/:id/rate-plans`
- `PATCH /api/v1/business/hotel/rate-plans/:id`

OpenAPI was regenerated at `packages/contracts/openapi.json`.

## Verification

- Migration status: 5 migrations, database up to date.
- Backend typecheck and Nest build: passed.
- Jest: 7 suites and 23 tests passed.
- Vite production build: passed, 3,026 modules transformed.
- OpenAPI generation: passed.

## Run

```powershell
npm run dev:api
npm run dev:web
```

Open `http://localhost:5173/dashboard/business/hotel`.

For another environment, apply migrations first:

```powershell
npm run prisma:migrate:deploy --workspace=@logisaar/api
```

## Phase boundary

Phase 2 adds per-night inventory, rates, restrictions, the ARI calendar and future-row generator. Media file upload is also deferred because the active NestJS codebase currently has no reusable media-storage module; Phase 1 stores media metadata without introducing a duplicate storage system.
