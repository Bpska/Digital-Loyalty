# Integration Test Results & Execution Evidence

**Execution Date**: October 2026  
**Environment**: Windows 11, Node.js v20, Fastify/NestJS 10, React 18 / Vite 5, Flutter 3.47.6 (Dart 3.13.5).

---

## 1. NestJS Backend Verification (`apps/api`)
- **Command**: `npm test`
- **Result**: **PASS** (15 test suites passed, 52 unit/integration tests passed)
- **Verified Suites**:
  - `src/modules/customer/customer.controller.spec.ts` (Customer loyalty, points, and profile endpoints)
  - `src/modules/branches/branches.controller.spec.ts` (Branch switching & scoping)
  - `src/modules/catalogue/catalogue.service.spec.ts` (Product catalog, variants, and stock balances)
  - `src/modules/billing-core/tax-calculator.spec.ts` (GST and tax computation logic)
  - `src/common/auth/permissions.spec.ts` (RBAC and permission enforcement)
  - `src/modules/hotel/pricing/hotel-pricing.engine.spec.ts` (Hotel pricing calculation)
  - `src/modules/hotel/hotel-booking.rules.spec.ts` (Room overlap and booking concurrency rules)
  - `src/modules/restaurant/restaurant-rules.spec.ts` (Floor plan, table states, and KDS ticketing)
  - `test/foundation.spec.ts` (App module foundation and database connection)
- **Production Build**: `npm run build` completed with 0 errors.

---

## 2. React Web Frontend Verification (`frontend`)
- **Command**: `npx cross-env NODE_OPTIONS="--max-old-space-size=4096" vite build`
- **Result**: **PASS** (Built successfully in 31.68s)
- **Verified Artifacts**:
  - Full bundle output generated in `frontend/dist/`.
  - All routes (`/pos/counter`, `/hotel/front-desk`, `/restaurant/kds`, `/inventory/items`, `/reports/sales`, `/dashboard/today`) packaged with chunking and lazy-loading.
  - Active dev server running stably at `http://localhost:3000`.

---

## 3. Flutter Customer Mobile App Verification (`mobile/customer_app`)
- **Command**: `flutter test`
- **Result**: **PASS** (142 tests passed, 0 failures)
- **Verified Areas**:
  - Authentication & session tokens
  - Offline wallet and QR code rendering
  - Hotel discovery and booking flows
  - Dine-in food ordering and table check-in
  - Review ratings and customer support ticket submission
  - Drift SQLite offline database caching
