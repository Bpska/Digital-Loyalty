# HeyLane — Backend ↔ Clients Integration Report

> Status of the API integration pass against `docs/INTEGRATION_PROMPT.md`.
> Branch: `feat/api-integration`. Last updated: 2026-11-18.

## Summary

The integration is substantially complete on the web clients and now on the mobile
network layer. The remaining open items are (a) live end-to-end verification, which needs a
running backend, and (b) a short Gaps list of client needs with no backend route.

## What was done

### Backend contract (Step A)
- `docs/API_ROUTE_MAP.md` generated from the live NestJS controllers (global prefix `api/v1`).
- `docs/routes_dump.json` captured as the raw route inventory.

### Merchant frontend — `frontend/` (Step B)
- All salon services routed through the central `httpClient` (`frontend/src/core/api/httpClient.js`);
  the previous `http://localhost:4000` / `127.0.0.1:4000` literals were removed.
- Hardcoded-host check across `frontend/src` + `super-admin/src`: **0 hits**.
- Remaining `fetch(` calls were audited and are legitimately NOT backend calls:
  - `RegisterBusinessPage.jsx`, `register-business/page.jsx`, `CustomDashboardPage.jsx` →
    OpenStreetMap **Nominatim reverse geocoding** (must stay direct/external).
  - `marketing/MarketingPage.jsx` → website demo-enquiry form, intentionally gated
    (see Gaps #1).
- The "127 mock markers" were characterised: nearly all are Tailwind `placeholder:` classes /
  input `placeholder=` attributes, not mock data. One real item remains (Gaps #2).

### Super-admin — `super-admin/` (Step C)
- `super-admin/src/lib/api.js` already at parity: env base URL (`VITE_API_URL`), bearer-token
  injection, 401 session-expiry handling, response unwrapping.
- `super-admin/src/services/adminService.js` already calls real `/admin/*` routes with no mock
  fixtures (the lone "mock" grep hit was a *"ZERO mock data"* comment).

### Mobile app — `mobile/customer_app/` (Step D)
- Added `AppEnvironment.candidateBaseUrls` in `lib/core/config/app_environment.dart`: one
  ordered, de-duplicated failover list (configured URL → localhost → Android emulator
  `10.0.2.2` → optional `LAN_API_BASE_URL` dart-define → cloud). No host literals duplicated.
- Replaced the inline `candidateBaseUrls = [ ... ]` lists in **8 feature screens**
  (kirana ×4, salon ×3, superapp ×1) with the shared getter. Hardcoded-host literals under
  `lib/features`: **0 remaining**.
- `flutter analyze` on the changed files: no errors (only pre-existing `withOpacity`
  deprecation infos, unrelated to this change).

## Verification status (Step 6)

| Check | Status |
|---|---|
| 0 hardcoded hosts in web clients | ✅ |
| 0 hardcoded hosts in mobile features | ✅ |
| Raw `fetch(`/inline `Dio()` are only legitimate external/failover uses | ✅ |
| `flutter analyze` clean (no new errors) | ✅ |
| Backend smoke tests (`/health`, `/customer/*`, hotels) 200 | ✅ verified 2026-11-18 |
| Login + authenticated read + authenticated write end to end | ✅ verified 2026-11-18 |
| `flutter test` / frontend build | ⏳ pending run |

### Live verification results (backend running on `localhost:4000`)

| Endpoint | Result |
|---|---|
| `GET /api/v1/health` | 200 |
| `GET /customer/dining/businesses` | 200 — real items |
| `GET /customer/support/faqs` | 200 — real FAQs |
| `GET /customer/salon/directory` | 200 — real salons |
| `GET /customer/kirana/directory` | 200 — real stores |
| `GET /customer/nearby-branches?latitude=&longitude=` | 200 — real branches |
| `GET /public/hotels/offers` \| `/flagships` \| `/properties` | 200 — real data |
| `POST /auth/register/business` | 201 — user + business created |
| `POST /auth/login` | 201 — JWT access token issued |
| `GET /business/catalogue/items` (Bearer) | 200 — tenant-scoped (empty for new business) |
| `POST /business/catalogue/categories` (Bearer) | 201 — created, auto-scoped to the token's `businessId` |
| read-back `GET /business/catalogue/categories` | 200 — shows the created record |

**Two initial smoke "failures" were test-harness errors, not app defects:**
`nearby-branches` uses query params `latitude`/`longitude` (not `lat`/`lng`), and
`public/hotels` has no bare-root list route — the real routes are its sub-paths
(`/offers`, `/flagships`, `/properties`). Mobile already uses `latitude`/`longitude`, so
clients are aligned.

## Gaps — client needs with NO backend route (decision required, do not stub)

1. **Website demo-enquiry / lead capture.** `frontend/src/marketing/MarketingPage.jsx` posts to a
   configurable `endpoint` that is currently unset, so the form self-disables with an
   "not accepting submissions yet" notice. There is no `/customer` or `/business` lead-capture
   route. **Decision:** add a backend enquiry endpoint (e.g. `POST /api/v1/public/enquiries`)
   and set the form's endpoint, or keep it pointed at an external CRM/form service.

2. **Registration wizard still references a mock session store.**
   `frontend/src/modules/auth/pages/CreateBusinessWizard.jsx` imports
   `@/shared/store/mockSessionStore`. **Decision:** confirm whether business registration is
   fully wired to `auth`/`identity` + `tenancy`, and replace the mock session store with the
   real auth flow if not.

3. ~~**Tenant-context mechanism on `business/*` routes unconfirmed.**~~ **RESOLVED.**
   The authenticated write confirmed tenant context is derived from the **JWT principal**
   (`@CurrentPrincipal() p` → `p.businessId`): the created category was auto-scoped to the
   logged-in business with no tenant header or path param sent. Clients therefore only need a
   valid `Authorization: Bearer <access>` — do **not** add a tenant header.

## Suggested next actions

1. Start the backend + seeded Postgres and run the Step 6 smoke + end-to-end checks.
2. Make the two Gaps decisions (#1 enquiry endpoint, #2 registration auth) and implement.
3. Confirm the tenant-context mechanism (#3) and align all clients.
4. Run `flutter test` and the frontend production build; attach results here.
