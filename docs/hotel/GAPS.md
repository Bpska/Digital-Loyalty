# Hotel booking gaps and reuse plan

## Reuse without duplication

| Concern | Reuse | Required extension |
|---|---|---|
| Identity | `User`, auth sessions, customer registration | Booking ownership/guest snapshot and customer authorization policies |
| Tenancy | `Business`, `Branch`, `Membership`, tenant transaction helper | HOTEL pack guard, complete RLS policies and property/branch scope |
| Billing | sales documents/lines, FOLIO enum, payments, tax, number series | Folio lifecycle, document links, room-charge posting and accommodation GST configuration |
| Catalogue | SERVICE/ROOM_CHARGE items, units and tax rates | Mapping hotel charge codes to catalogue variants |
| Payments | payment records and statuses | Gateway adapter, webhook inbox, refund/reconciliation and chosen settlement model |
| Outbox/audit | existing tables and patterns | Dispatcher, consumers and complete hotel event catalog |
| Mobile | auth/API client/Drift/navigation/maps | Hotel discovery, quote/hold/booking/trip/voucher features |
| Web | auth/layout/query client | HOTEL workspace, ARI calendar, booking/front-desk/housekeeping screens |

## Backend schema gaps

Add typed models for:

- Property, media, amenities and versioned policies.
- Room types, physical rooms, meal plans and rate plans.
- Inventory/rate/restriction days.
- Promotions and their room/rate-plan scopes.
- Stored signed quotes and quote lines.
- Holds and hold inventory lines.
- Bookings, booking rooms, modifications and status history.
- Links from bookings/stays to existing payment and sales documents.
- Room stays, assignments/moves and housekeeping tasks.
- Sensitive guest identity metadata/file references and access audit.
- Stay reviews and rating aggregates.
- Gateway webhook inbox, refund and settlement/commission records if required by the selected payment model.

Calendar stay dates must be PostgreSQL `date`, not timestamps. Money must be `Decimal`. Every tenant-owned hot table requires composite indexes beginning with tenant/property or room-type and date.

## Service/API gaps

- Public/customer hotel search and property detail projections.
- Set-based availability query using minimum available across every occupied night.
- One pure pricing engine and signed, stored quote service.
- Transactional hold acquisition/release with deterministic lock ordering.
- Booking confirmation and late-payment race handling.
- Cancellation preview/confirm and atomic modification.
- Admin property, room, plan, policy, ARI and promotion APIs.
- Booking administration, walk-in/phone booking and voucher resend.
- Front desk, assignment, check-in/out, room move and housekeeping.
- Folio posting/finalization adapters over the billing module.
- Payment gateway/webhook/refund/reconciliation adapters after the payment decision.
- Review eligibility/moderation/reply.
- Reports and rollups.
- Outbox dispatcher, hold expiry, ARI row generator and notification workers.

All mutating endpoints require `Idempotency-Key`, same-transaction outbox events and stable error codes including `PRICE_CHANGED`, `HOLD_EXPIRED`, `SOLD_OUT`, `RESTRICTION_FAILED` and `PAYMENT_REQUIRES_REFUND`.

## Infrastructure gaps

- No active BullMQ workers or repeatable jobs.
- No Socket.IO gateway.
- No encrypted object storage/media service.
- No PostGIS/Redis GEO search index.
- No payment webhook inbox and deduplication.
- No search-cache invalidation consumers.
- No OpenAPI hotel contracts or generated client models.
- No observability for availability contention, hold expiry, payment races or refund failures.

## Business web gaps

All ten requested admin areas are new. The first release must be gated by `IndustryPack.HOTEL` and permissions. The ARI calendar requires virtualization, range editing, keyboard accessibility, optimistic version checks and undo based on an audit/bulk-change record.

## Flutter gaps

All hotel customer screens are new. Trip/voucher data needs a Drift schema and encrypted/sensitive-field policy. Search, quote, booking, payment and cancellation must fail clearly when offline; cached vouchers and upcoming trip details remain available.

## Legacy compatibility gaps

The legacy Express hotel-category fields and screens use different endpoint/response assumptions. They may inform UX but cannot become the hotel source of truth. Migration mappings are required for any hotel businesses that exist only in the legacy database.

## Delivery prerequisites

1. Owner selects payment model A, B or C.
2. Confirm property-to-branch cardinality for launch. Recommendation: one property belongs to exactly one branch; a business may own many branches/properties.
3. Confirm object storage/KMS provider and ID retention policy.
4. Confirm accommodation GST dated rules with a chartered accountant; never encode rates from memory.
5. Decide whether PostgreSQL advisory/row locks through raw SQL are acceptable in Prisma transactions. Recommendation: explicit ordered `SELECT ... FOR UPDATE` for inventory rows.
6. Decide initial marketplace geography/search scale and whether PostGIS can be enabled.
