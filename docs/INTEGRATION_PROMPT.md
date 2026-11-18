# HeyLane — Backend ↔ Clients API Integration Prompt

> Ready-to-paste task prompt for an AI coding agent (e.g. Claude Code) or a developer.
> Goal: connect the HeyLane backend to all client apps (merchant frontend, super-admin,
> mobile) through the API — correctly, consistently, and completely.
> Last updated: 2026-11-18.

---

## TASK: Wire the HeyLane backend to all client apps through the API, end to end

You are working in the `HeyLane_System` monorepo. The backend already exists and runs;
the clients already have API layers but are partially wired, inconsistent, and still
contain mock data. Your job is to make every client talk to the real backend correctly,
consistently, and completely — with no hardcoded URLs, no raw fetch bypasses, and no mock
data on any screen that has a real endpoint.

Do NOT rewrite features or redesign UI. This is an integration + plumbing task only.

## 1. Ground truth (verify before changing anything)

Backend: `apps/api` — NestJS 11 + Fastify, Prisma 6 / PostgreSQL 16.
- Global route prefix: `api/v1` (set via `setGlobalPrefix('api/v1')` in bootstrap).
- CORS is origin-allow-listed (localhost, 192.168.*, 10.*, *.heylane.in). Honor it.
- Auth: dual JWT (access + refresh), Argon2id, phone/SMS OTP, multi-tenant RBAC.
  Financial/booking/order writes require an `Idempotency-Key` header.
- Controller route groups (confirm by grepping `@Controller(` under `apps/api/src`):
  - Customer / mobile:   `customer`, `customer/dining`, `customer/hotel`, `public/hotels`, `checkins`
  - Merchant / frontend: `business/catalogue`, `business/hotel`, `business/inventory`,
                         `business/sales`, `business/restaurant`, `business/reports`,
                         `business/setup`, `business/phase7`
  - Platform / admin:    `admin`, `tenancy`, `branches`, `app`
  - Shared:              `auth`/`identity`, `payments/razorpay`, `health`

Clients:
- `frontend/`        — KLYRO merchant web (React 18 + Vite). Central client:
                       `frontend/src/core/api/httpClient.js` (env `VITE_API_URL`, default `/api/v1`).
- `super-admin/`     — Platform admin web (React + Vite). Client: `super-admin/src/lib/api.js`.
- `mobile/customer_app/` — HeyLane consumer app (Flutter 3 + Dio + Riverpod).
                       Client: `lib/core/api/api_client.dart`, env: `lib/core/config/app_environment.dart`.

Shared contract (source of truth): `packages/contracts/openapi.json` and `src/enums.ts`.

## 2. Objective (definition of "connected properly")

1. Single configured client per app. Every network call goes through it.
2. Zero hardcoded hosts. No `http://localhost:4000`, `127.0.0.1:4000`, or `192.168.*`
   literals in source. All base URLs come from environment config.
3. Client call paths exactly match live backend controller routes (relative to `api/v1`).
4. Auth + tenant context attached consistently on every authenticated request.
5. No mock/dummy/placeholder data on any screen that has a real endpoint. If an endpoint
   is genuinely missing, surface a clear "not implemented" state — never fake data.
6. The OpenAPI contract matches reality and is used to generate/validate client types.

## 3. Hard rules

- Never invent endpoints. Only call routes that exist in `apps/api/src`. If a client needs
  data with no backend route, STOP and list it under "Gaps" (Section 7) — do not stub it.
- Keep the existing env-driven + failover design in each client; extend it, don't replace it.
- Keep multi-tenant scoping intact: business-scoped calls must carry the tenant/business id
  the backend expects (header or path param — match what the controller reads).
- Attach `Idempotency-Key` on all POST/PUT that create payments, bookings, or orders.
- Do not commit secrets. Base URLs and keys come from `.env` / `VITE_*` / Dart `--dart-define`.
- Small, reviewable commits per app and per domain.

## 4. Work plan — do these in order

### Step A — Backend contract audit (read-only first)
- Enumerate every controller + method + path + required headers/params/DTO under `apps/api/src`.
- Produce `docs/API_ROUTE_MAP.md`: one row per endpoint
  (method, full path incl. `api/v1`, auth required?, tenant scoped?, idempotent?, request/response shape).
- Regenerate/validate `packages/contracts/openapi.json` against the live controllers.
  Flag any drift (route in code but not in spec, or vice-versa).

### Step B — Merchant frontend (`frontend/`)
- Confirm `httpClient.js` is the ONLY axios instance. Make every `*Api.js` module import it.
- Remove the files that hardcode `localhost:4000` / `127.0.0.1:4000` / `192.168.*`
  (notably the salon `services/*.js`): replace raw `fetch(...)` with `httpClient` calls that
  use relative paths under `VITE_API_URL`. Keep the dual-origin failover in ONE place
  (the interceptor), not scattered per call.
- Walk every module under `frontend/src/modules/*/api/` and map each function to a real
  `business/*` (or `tenancy`/`branches`) route from the route map. Fix mismatched paths.
- Grep for `mock|dummy|placeholder|TODO|FIXME` in `frontend/src`; for each on a screen with a
  real endpoint, replace with a live call; for each without, record it under Gaps.
- Ensure access-token attach + 401 refresh + logout-on-refresh-fail all flow through the interceptor.
- Ensure business/tenant id is injected on business-scoped requests the same way everywhere.

### Step C — Super-admin (`super-admin/`)
- Bring `super-admin/src/lib/api.js` up to parity with the frontend pattern: env base URL
  (`VITE_API_URL`), auth header injection, 401 handling, typed error surface.
- Wire all admin screens to `admin`, `tenancy`, `branches`, `app` routes. Replace any mock data.

### Step D — Mobile app (`mobile/customer_app/`)
- Keep the Dio dual-origin failover interceptor. Ensure all feature repositories go through
  `api_client.dart` — no ad-hoc `Dio()` with inline base URLs.
- Move the LAN IP literals (`192.168.31.46`, etc.) and local/cloud bases fully into
  `app_environment.dart`, driven by `--dart-define=API_BASE_URL=...`. No base URLs in feature code.
- Map each feature (`auth`, `nearby`, `ordering`, `hotel`, `kirana`, `salon`, `support`, `checkin`)
  to its `customer*` / `public/hotels` / `checkins` route. Attach access token + idempotency keys.
- Keep Drift local-first cache behavior; integration is about the network layer only.

### Step E — Environment & config alignment
- Document required env vars in `.env.example` and each client's env file:
  - Backend: `PORT`, `DATABASE_URL`, `JWT_*`, `CORS_ORIGINS`, `RAZORPAY_*`, `QR_HMAC_SECRET`.
  - Frontend / super-admin: `VITE_API_URL` (default `/api/v1` behind nginx; absolute in dev).
  - Mobile: `API_BASE_URL` via `--dart-define` (local, LAN, and `https://api.heylane.in/api/v1`).
- Verify nginx (`nginx/`, `frontend/nginx.conf`) proxies `/api/v1` to the backend so the
  relative-URL default works in the built web apps.

## 5. Auth & tenant flow (make identical across web clients)
1. Login → store access token (in-memory + session/local) and refresh token per existing scheme.
2. Request interceptor attaches `Authorization: Bearer <access>` + tenant/business id as the
   backend expects.
3. On 401 → attempt refresh once → retry original request → on failure, clear tokens + redirect.
4. Mirror the same contract in the Flutter Dio interceptor.

## 6. Verification (must pass before you call this done)
- `grep -rnE "localhost:4000|127\.0\.0\.1:4000|192\.168\." frontend/src super-admin/src` → 0 hits.
- No raw `fetch(`/inline `Dio(` for API calls outside the central client (search and prove).
- Every client API function resolves to an endpoint in `docs/API_ROUTE_MAP.md`.
- Backend smoke test green: `/api/v1/health`, `/customer/nearby-branches`,
  `/customer/dining/businesses`, `/customer/support/faqs`, `/salon/directory`, `/kirana/directory`
  all return 200.
- Boot each app against a locally running backend and confirm a login + one authenticated
  read + one authenticated write per client succeed end to end (show the requests/responses).
- `flutter test` (mobile) and the frontend build both pass.

## 7. Deliverables
1. `docs/API_ROUTE_MAP.md` — complete endpoint inventory.
2. Updated client API layers (frontend, super-admin, mobile) — all calls centralized & real.
3. Updated `.env.example` + per-client env docs.
4. Validated `packages/contracts/openapi.json`.
5. `docs/INTEGRATION_REPORT.md` — what you wired, what you removed, and a **Gaps** list of
   any client needs that have NO backend route (do not stub these; list them for a decision).

## 8. Execution mode

Execute all steps A→E in one pass across all three clients (frontend, super-admin, mobile).
Still do Step A (read-only audit) FIRST and commit `docs/API_ROUTE_MAP.md` before touching
client code — but you do not need to wait for approval; proceed straight into Steps B→E.
Replace mock data only where a real backend route exists; everything with no route goes in
the Gaps list (do not stub or invent backend). Deliver the Gaps list and `INTEGRATION_REPORT.md`
at the end.

---

## Prerequisites for the verification step

Before running, make sure the agent has:
- A running backend + seeded Postgres (`node apps/api/dist/main.js` after `prisma migrate deploy`),
  so smoke tests and the "login + read + write per client" checks can actually execute.
- Confirmation of how the backend reads tenant context on `business/*` routes
  (header vs. JWT claim vs. path param), so the agent attaches it the way the controllers read it.
