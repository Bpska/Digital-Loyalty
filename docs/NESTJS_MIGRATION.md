# NestJS backend migration

## Source and target

The JavaScript Express application under `backend/` is a read-only migration source until feature parity is proven. The production target is the strict-TypeScript NestJS/Fastify application under `apps/api/`. No legacy route may be removed before its replacement has authorization, validation, tenant isolation, and tests.

## Compatibility inventory

| Legacy area | Legacy prefix | Nest target surface | Status |
| --- | --- | --- | --- |
| Authentication | `/api/v1/auth` | `/api/v1/auth` | Partial: password business login, registration, refresh, sessions |
| Platform admin | `/api/v1/admin` | `/api/v1/platform` | Pending |
| Businesses and branches | `/api/v1/businesses`, `/api/v1/branches` | `/api/v1/business` | Tenancy reads partial |
| Customer | `/api/v1/customer` | `/api/v1/customer` | Pending |
| Check-ins | `/api/v1/checkins` | realm-specific controllers | Pending |
| Loyalty and approvals | `/api/v1/loyalty`, `/api/v1/loyalty-approval` | realm-specific controllers | Pending |
| Rewards and coupons | `/api/v1/rewards`, `/api/v1/coupons` | realm-specific controllers | Pending |
| Subscriptions | `/api/v1/subscriptions` | business and webhook controllers | Pending |
| Analytics | `/api/v1/analytics` | `/api/v1/business/reports` | Pending |
| Notifications | `/api/v1/notifications` | business and customer controllers | Pending |
| Reviews and posters | `/api/v1/reviews`, `/api/v1/posters` | realm-specific controllers | Pending |
| Creators | `/api/v1/creators` | `/api/v1/creator` | Pending |

## Migration rules

1. Controllers only handle HTTP concerns; domain behavior belongs in services and repositories.
2. Request tenant IDs are compatibility selectors, never authorization. Business identity comes from the verified membership.
3. DTOs use `class-validator`; the global pipe rejects unknown fields.
4. Each converted write receives idempotency and outbox handling before the old route is retired.
5. Database conversion uses reviewed Prisma and SQL migrations; production never runs `db push --accept-data-loss`.
6. The Docker entrypoint switches to Nest only after the route matrix and frontend contract tests pass.

## Current blockers to cutover

- The legacy and target Prisma schemas describe different identity and loyalty models and need an explicit ETL mapping.
- OTP, Google login, cookie/CSRF web authentication, and realm-specific token audiences are not complete.
- Operations models for products, stock, orders, invoices, and payments are not yet present in the target schema.
- RLS migrations, database roles, integration tests, and OpenAPI drift enforcement are not yet checked in.
