# Phase 3 delivery report

## Built

- One pure server-side Decimal pricing engine for nightly base rates, single occupancy, extra adults, chargeable child ages, derived rate plans, promotions, coupons, taxes and fees.
- Best-value selection for non-stackable promotions, ordered stackable promotions and `NIGHTS_FREE` cycles.
- Dated, tariff-based accommodation tax slabs; values are business configuration and are never hard-coded.
- Live availability and restriction revalidation before every quote.
- Immutable persisted quote request and nightly breakdown with a rules fingerprint, expiry and HMAC-SHA256 signature.
- Signature verification rejects tampering and expiry.
- Option A payment schedule is returned from the selected rate plans, including advance and hotel balance.
- Business pricing screen for tax slabs and promotions.

## Database

Migration `20261009000600_phase6_hotel_pricing` creates `hotel_promotions`, `hotel_accommodation_tax_slabs` and `hotel_quotes`, with constraints, indexes and tenant RLS. It was applied successfully.

## Endpoints

- `POST /api/v1/public/hotels/:propertyId/quotes`
- `POST /api/v1/public/hotels/quotes/:quoteId/verify`
- `GET /api/v1/business/hotel/properties/:propertyId/pricing`
- `POST /api/v1/business/hotel/properties/:propertyId/pricing/promotions`
- `POST /api/v1/business/hotel/properties/:propertyId/pricing/tax-slabs`

## Verification

- Backend typecheck/build: passed.
- Jest: pricing examples cover extras, child ages, single occupancy, best promotion, coupon ordering, nights-free, dated slabs, multi-room allocation and rounding.
- Quote tests cover valid, tampered and expired signatures.
- Frontend production build: passed.
- OpenAPI generation: passed.

## Configuration

Set a dedicated production secret:

```env
HOTEL_QUOTE_HMAC_SECRET=replace-with-a-separate-32-character-secret
HOTEL_QUOTE_TTL_SECONDS=900
```

Confirm every tax percentage, tariff boundary and effective date with a chartered accountant before activation.

## Run

```powershell
npm run dev:api
npm run dev:web
```

Pricing administration: `http://localhost:5173/dashboard/business/hotel/pricing`.

## Phase boundary

Phase 4 consumes and reprices these quotes when creating transactional holds and bookings. `PRICE_CHANGED` is reserved for that confirmation boundary. The pure engine supports coupons, while public coupon-code lookup remains disabled until the existing legacy coupon module is migrated behind a NestJS adapter; untrusted client coupon values are never accepted.
