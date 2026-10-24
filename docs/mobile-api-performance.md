# Mobile API performance verification

## Scope and evidence

The optimized screen loads are the customer History and Rewards screens. Before this change each screen issued two authenticated requests. They now issue one additive summary request while the four original collection routes remain compatible for pagination:

- `GET /api/v1/customer/history/summary` replaces the initial check-in and loyalty-history pair.
- `GET /api/v1/customer/rewards/summary` replaces the initial rewards and points-history pair.

This reduces each initial screen waterfall from 2 requests to 1. History detail pagination continues through the original independently cursor-paginated routes.

## Load profile

Run against a staging copy with representative cardinality: at least 10,000 customers, 100 businesses, 250 branches, 20 wallets per active test customer, 500 loyalty transactions and 250 check-ins for that customer. Use a real customer access token. Do not run this against production.

Warm each endpoint once, then run each endpoint separately so percentiles are attributable:

```powershell
$env:LOAD_BASE_URL='https://staging.example/api/v1'
$env:LOAD_ACCESS_TOKEN='<customer access token>'
$env:LOAD_DURATION_SECONDS='60'
$env:LOAD_CONCURRENCY='20'
$env:LOAD_PATHS='/customer/dashboard'
npm run load:test

$env:LOAD_PATHS='/customer/history/summary?limit=25'
npm run load:test

$env:LOAD_PATHS='/customer/rewards/summary?limit=25'
npm run load:test
```

Capture cold and warm-cache runs. Record p50, p95, p99, request rate, and error rate from the load tool. API completion/error latency is also emitted by `nestjs-pino` as `responseTime`; Prisma emits `slow_query` records at `SLOW_QUERY_MS` (default 100 ms); Redis emits cache hit/miss timing without user IDs or full keys.

## Query-plan gate for indexes

With representative staging data, run:

```powershell
npm exec --workspace=@logisaar/api tsx scripts/analyze-queries.ts
```

Save `EXPLAIN (ANALYZE, BUFFERS)` output before proposing an additive index. No index migration was added in this change because the local PostgreSQL/Docker service was unavailable, so a representative plan could not be measured safely. Existing indexes already cover customer wallet lookup, wallet transaction chronology, and actor audit chronology; an additional index must demonstrate lower total execution time and acceptable write cost.

## Cache scope and invalidation

- Dashboard: user ID, 60-second TTL.
- History/check-ins/loyalty: user ID, business filter, cursor, limit, 30-second TTL.
- Nearby branches: rounded coordinates and limit, 120-second TTL; contains public branch fields only.
- Profile changes, account deletion, and check-ins invalidate that user's customer cache namespace using incremental Redis `SCAN` plus `UNLINK`.

Private values are never stored under shared keys. History queries first constrain wallets/audit records by the authenticated user, then apply the optional business filter. Page size is validated and server-capped at 50 (nearby branches at 100).

## Local verification status

On 2026-10-16, API type checking passed and all 15 existing suites (52 tests) passed before the new isolation suite; the focused customer suites then passed 5 tests. Docker Desktop/PostgreSQL was unavailable, so no honest database-backed p50/p95 comparison or query-plan evidence could be produced in this environment. Populate this section with cold/warm results from the staging procedure above before release approval.
