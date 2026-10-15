# Existing platform relevant to hotel booking

## Repository reality

This audit was performed against the current workspace, not the aspirational platform description. The active backend is `apps/api` (NestJS 11, Fastify, Prisma 6, PostgreSQL and Redis). The business web application is `frontend` (Vite + React, not Next.js). The customer application is `mobile/customer_app` (Flutter, Riverpod, GoRouter, Dio, Drift and secure storage).

The repository also contains a legacy Express backend in `backend`. It has loyalty, coupon, review, notification and business modules, but the active clients are being migrated to `apps/api`. Its data model and services must not be imported as a second hotel, identity, billing or payment system.

## Hotel-related code

Implemented hooks:

- `IndustryPack.HOTEL` exists.
- `ItemKind.ROOM_CHARGE`, `SalesChannel.ROOM` and `SalesDocumentType.FOLIO` exist.
- Business category forms recognize hotels and can store an external booking URL in the legacy UI/data path.
- Customer web discovery recognizes hotel-like category strings and can display an external booking link.
- Billing design documents describe `room_type`, `room`, `rate_plan`, `room_stay` and folio links as future HOTEL-pack extensions.

Not implemented:

- There are no Prisma models, migrations, services, controllers or tests for property, room type, room, rate plan, ARI, quote, hold, booking, stay, housekeeping or hotel review.
- No hotel admin or Flutter stay-booking screens exist.
- `FOLIO`, `ROOM_CHARGE`, `ROOM` and `HOTEL` are enum hooks only.

## Identity and customer accounts

- `User` is the single identity table for business and customer use.
- Business access is modeled by `Membership` with OWNER, ADMIN, MANAGER, CASHIER, KITCHEN and STAFF roles.
- Password login, customer registration, business registration, rotating opaque refresh tokens, session listing/revocation and logout-everywhere are implemented in NestJS.
- Access tokens include user, session, optional business and membership role claims.
- Flutter stores the refresh token in secure storage and access token in memory.
- Hotel booking must use `booking.customerUserId -> User.id`; it must not create a guest account table. Guest snapshots on a booking are still required because bookings are legal/commercial records.

## Tenancy and authorization

- `TenantPrismaService.forTenant()` starts a transaction and sets `app.business_id` locally.
- RLS-enabling migrations exist for portions of the billing/purchasing schema.
- Controllers use global authentication, permission and industry-pack guards.
- Business hotel writes must use tenant transactions and explicit `businessId` predicates.
- Public search and customer booking access need separate projections and ownership checks; neither exists yet.
- RLS coverage and policies must be audited table-by-table before hotel code is accepted.

## Billing, tax and stock

Implemented reusable core:

- `SalesDocument` supports ORDER, INVOICE, CREDIT_NOTE, QUOTE and FOLIO.
- `SalesLine`, `BillingPayment`, discount applications, number series, terminals and cash drawers exist.
- Decimal values are used for catalogue prices, taxes, payments and document totals.
- Tax profiles and dated tax rates exist; the sales finalization path calculates CGST/SGST/IGST/cess and round-off.
- Invoice finalization is transactional, allocates a number, posts payments/stock movements and emits an outbox event.
- Catalogue supports goods, services, recipes, combos and room-charge items.
- Stock locations, balances, batches and ledgers exist.

Hotel integration point:

- A checked-in stay should own/open a FOLIO sales document.
- Accommodation and extras should post as service/room-charge lines.
- Restaurant charges should use `SalesChannel.ROOM` and link to the folio.
- Checkout should finalize the folio into the existing invoice/tax flow rather than introduce hotel invoice tables.

Current limitation: sales finalization is POS-oriented and does not yet expose folio lifecycle/link APIs or accommodation-specific dated GST slab resolution.

## Payments

- `BillingPayment` records CASH, UPI, CARD, WALLET, CREDIT, ROOM, HEALTH_CARD and OTHER with PENDING/CAPTURED/FAILED/REFUNDED states.
- The legacy frontend contains Razorpay subscription UI, but the active NestJS backend has no reusable Razorpay booking adapter, webhook inbox, split settlement, refund orchestration or reconciliation ledger.
- A payment database record is not equivalent to a gateway integration.

## Idempotency, audit and outbox

- `IdempotencyKey`, `AuditLog` and `OutboxEvent` models exist.
- Sales and purchasing flows demonstrate idempotency and same-transaction outbox writes.
- Flutter automatically supplies `Idempotency-Key` on mutating requests.
- There is no outbox dispatcher/consumer worker visible in the active NestJS app, and no BullMQ hotel hold-expiry worker.

## Loyalty, coupons, notifications and reviews

- The active NestJS schema has discount-source enum hooks for coupon and loyalty reward.
- Customer endpoints currently return safe empty collections for rewards, coupons and notifications; review suggestions are synthetic.
- Flutter contains repositories/screens and Drift caches for these areas.
- The React frontend contains legacy feature screens and fallbacks.
- NestJS has no implemented wallet/ledger/reward/coupon/notification/review domain modules to consume hotel events yet.

Hotel code should publish stable outbox events now. Consumers can be added without coupling booking transactions to incomplete modules.

## Search, geo and media

- Branches store decimal latitude, longitude and geofence radius.
- Flutter has geolocation and map UI.
- No PostGIS extension, Redis GEO index, hotel search service, search cache or dedicated search index exists.
- Users have `avatarKey`, but there is no active NestJS media module/object-store abstraction for property photos or encrypted identity documents.

## Realtime and background work

- Redis cache and queue connections are configured and health-checked.
- No BullMQ processor/repeatable jobs, Socket.IO gateway, FCM sender or realtime business rooms are implemented in active NestJS.
- These are Phase 2+ infrastructure gaps, not existing capabilities.

## Client foundations

Business web:

- Vite React, React Router and TanStack Query.
- Business sidebar now has separate Billing and Loyalty groups and a catalogue-backed Inventory page.
- No HOTEL-pack route gating or hotel workspace exists.

Customer Flutter:

- Riverpod, GoRouter, Dio, Freezed, secure storage and Drift.
- Android networking and real NestJS auth are working.
- Offline caches exist for rewards/coupons/history/notifications/nearby, providing patterns for offline vouchers/trips.
- No WorkManager or Socket.IO implementation was found despite the supplied context.
