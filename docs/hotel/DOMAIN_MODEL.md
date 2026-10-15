# Hotel domain model

## Boundaries and invariants

- `Business` is the tenant. `Property` belongs to one business and one branch. A business may own multiple properties.
- Inventory is sold by room type for each stay date. A physical room is assigned separately.
- A stay `[checkInDate, checkOutDate)` consumes check-in through the day before checkout.
- `available = total - sold - held - blocked - outOfOrder` and must never be negative.
- Confirmed booking totals and policy/price snapshots are immutable. Modifications append records and replacement financial documents.
- All stay dates use PostgreSQL `date` interpreted in `Property.timeZone`; operational event instants use `timestamptz`.
- Customer-facing queries expose public projections only. A customer can read/write only bookings owned by their `User.id`.

## Refined entities

### Content

- `HotelProperty`: businessId, branchId, slug, content, geo, timezone, check-in/out local times, contacts, GST reference, marketplace flags and lifecycle status.
- `PropertyMedia`: object key, kind, caption/sort and optional roomType scope. Public URLs are derived, not persisted as authority.
- `Amenity`: platform master; join tables scope amenities to property/room type.
- `PropertyPolicyVersion`: immutable version containing cancellation, child, extra-bed, payment, ID, retention and house rules. New edits create a version.

### Rooms and products

- `RoomType`: occupancy limits, room characteristics, display ordering and declared total rooms.
- `Room`: physical room number/floor, operational status and housekeeping state.
- `MealPlan`: platform/property-defined EP/CP/MAP/AP semantics.
- `RatePlan`: cancellation policy version, meal plan, refundability, prepayment, channel visibility, optional parent and derived adjustment.
- `RoomTypeRatePlan`: sellable association.
- `HotelChargeCode`: maps accommodation/extras to existing catalogue variants used for folio lines.

### ARI

- `InventoryDay(roomTypeId, stayDate)`: total, sold, held, blocked, outOfOrder, stopSell and optimistic version.
- `RateDay(roomTypeId, ratePlanId, stayDate)`: base, extra-adult, extra-child and optional single-occupancy price.
- `RestrictionDay(roomTypeId, ratePlanId?, stayDate)`: min/max stay, CTA, CTD and stop-sell.
- `AriBulkChange`: request, affected range/weekday mask, previous values or inverse operation, actor and outbox reference; supports audit and one-step undo.

Database checks enforce nonnegative counters, `sold + held + blocked + outOfOrder <= total`, positive prices and valid min/max stay.

### Pricing and promotion

- `HotelPromotion`: typed benefit, booking/stay windows, eligibility, funding and stacking rules.
- Scope tables connect promotions to room types and rate plans.
- `HotelQuote`: customer/session, exact request, currency, totals, policy versions, pricing-config version, expiry, signature and status.
- `HotelQuoteRoom`: selected room/rate plan, occupants and nightly JSON breakdown. JSON is an audit snapshot; searchable keys remain typed columns.

### Hold, booking and stay

- `BookingHold`: customer, property, quote, expiry and state.
- `BookingHoldNight`: room type/date/quantity rows used to release `held` precisely.
- `HotelBooking`: tenant/property/customer, immutable stay/guest/policy/price snapshots, monetary totals, payment mode, channel, status and version.
- `HotelBookingRoom`: room type/rate plan/occupancy/nightly breakdown and nullable assigned physical room.
- `BookingModification`: request, old/new snapshots, price difference, refund/payment references and state.
- `BookingStatusHistory`: actor, from/to state, reason and timestamp.
- `RoomStay`: booking-room link, actual check-in/out instants, current room assignment and existing FOLIO sales-document id.
- `RoomAssignmentHistory`: moves with actor/reason/time.
- `HousekeepingTask`: room/date/type/assignee/status/timestamps.

`HotelBookingPaymentLink` links a booking to existing `BillingPayment`/gateway references without copying captured money. If the selected gateway design needs pre-booking payments, introduce a shared platform `PaymentIntent` rather than a hotel-only payment engine.

### Compliance and reviews

- `GuestIdentityDocument`: booking/stay, document type, country, masked number/hash, encrypted object key, purpose, consent, retention deadline and deletion time.
- Every view/download creates an `AuditLog`; authorization is restricted to configured roles.
- `StayReview`: unique booking, component ratings, text, media keys, reply and moderation state. Eligibility requires booking ownership and CHECKED_OUT/CLOSED.

## ER diagram

```mermaid
erDiagram
  BUSINESS ||--o{ BRANCH : owns
  BUSINESS ||--o{ HOTEL_PROPERTY : tenant
  BRANCH ||--o| HOTEL_PROPERTY : represents
  HOTEL_PROPERTY ||--o{ PROPERTY_MEDIA : has
  HOTEL_PROPERTY ||--o{ PROPERTY_POLICY_VERSION : versions
  HOTEL_PROPERTY ||--o{ ROOM_TYPE : offers
  ROOM_TYPE ||--o{ ROOM : contains
  ROOM_TYPE ||--o{ ROOM_TYPE_RATE_PLAN : sells
  RATE_PLAN ||--o{ ROOM_TYPE_RATE_PLAN : applies
  RATE_PLAN }o--|| MEAL_PLAN : includes
  ROOM_TYPE ||--o{ INVENTORY_DAY : inventory
  ROOM_TYPE ||--o{ RATE_DAY : rates
  RATE_PLAN ||--o{ RATE_DAY : prices
  ROOM_TYPE ||--o{ RESTRICTION_DAY : restricts
  RATE_PLAN o|--o{ RESTRICTION_DAY : overrides
  HOTEL_PROPERTY ||--o{ HOTEL_PROMOTION : runs
  USER ||--o{ HOTEL_QUOTE : requests
  HOTEL_QUOTE ||--o{ HOTEL_QUOTE_ROOM : contains
  HOTEL_QUOTE ||--o| BOOKING_HOLD : reserves
  BOOKING_HOLD ||--o{ BOOKING_HOLD_NIGHT : holds
  USER ||--o{ HOTEL_BOOKING : owns
  HOTEL_PROPERTY ||--o{ HOTEL_BOOKING : receives
  HOTEL_BOOKING ||--|{ HOTEL_BOOKING_ROOM : contains
  HOTEL_BOOKING ||--o{ BOOKING_MODIFICATION : changes
  HOTEL_BOOKING ||--o{ BOOKING_STATUS_HISTORY : transitions
  HOTEL_BOOKING_ROOM ||--o| ROOM_STAY : becomes
  ROOM o|--o{ ROOM_STAY : assigned
  ROOM_STAY ||--o{ ROOM_ASSIGNMENT_HISTORY : moves
  ROOM_STAY o|--o| SALES_DOCUMENT : folio
  HOTEL_BOOKING ||--o{ HOTEL_BOOKING_PAYMENT_LINK : paid_by
  BILLING_PAYMENT ||--o{ HOTEL_BOOKING_PAYMENT_LINK : links
  HOTEL_BOOKING ||--o{ GUEST_IDENTITY_DOCUMENT : verifies
  HOTEL_BOOKING ||--o| STAY_REVIEW : reviewed
```

## State machines

### Property

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> LIVE: checklist passes
  LIVE --> PAUSED: owner/platform pause
  PAUSED --> LIVE: revalidated
  DRAFT --> ARCHIVED
  PAUSED --> ARCHIVED
```

`ARCHIVED` is recommended in addition to the requested states so referenced bookings are never hard-deleted.

### Hold

```mermaid
stateDiagram-v2
  [*] --> ACTIVE
  ACTIVE --> CONVERTED: booking confirmed
  ACTIVE --> EXPIRED: TTL worker
  ACTIVE --> RELEASED: customer abandons/cancels
  EXPIRED --> [*]
  RELEASED --> [*]
  CONVERTED --> [*]
```

Only an ACTIVE hold contributes to `inventory_day.held`. Every terminal transition releases or converts held units exactly once.

### Booking

```mermaid
stateDiagram-v2
  [*] --> HELD
  HELD --> PENDING_PAYMENT: online payment selected
  HELD --> CONFIRMED: pay at hotel accepted
  PENDING_PAYMENT --> CONFIRMED: webhook capture + valid inventory
  PENDING_PAYMENT --> FAILED: payment failed
  PENDING_PAYMENT --> EXPIRED: hold expired
  CONFIRMED --> CHECKED_IN: front desk completes check-in
  CONFIRMED --> CANCELLED: guest/hotel cancellation
  CONFIRMED --> NO_SHOW: policy cutoff reached
  CHECKED_IN --> CHECKED_OUT: folio settlement initiated
  CHECKED_OUT --> CLOSED: invoice final + operational close
  FAILED --> [*]
  EXPIRED --> [*]
  CANCELLED --> [*]
  NO_SHOW --> [*]
  CLOSED --> [*]
```

Modification does not rewrite history: it creates a `BookingModification`, atomically moves inventory, then updates the current booking snapshot/version and records a history event.

### Payment intent/refund

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> AUTHORIZED
  CREATED --> FAILED
  AUTHORIZED --> CAPTURED
  CAPTURED --> PARTIALLY_REFUNDED
  CAPTURED --> REFUNDED
  PARTIALLY_REFUNDED --> REFUNDED
```

Gateway webhooks, not browser callbacks, authorize state changes. An inbox unique key `(provider, eventId)` makes duplicate webhooks no-ops.

## Inventory transaction algorithms

### Acquire hold

1. Validate quote signature/expiry and reprice.
2. Expand every requested room type into occupied stay dates.
3. Sort lock keys by `(roomTypeId, stayDate)`.
4. In one database transaction, select every `InventoryDay` `FOR UPDATE` in that order.
5. Reject if any row is stop-sold or available is below requested quantity.
6. Increment held counts, create hold/night rows, idempotency response and `booking.held` plus `inventory.changed` outbox events.

### Confirm

Lock hold and the same inventory rows. Decrement held and increment sold in one transaction, create immutable booking/rooms/history and outbox events, and mark the hold converted.

### Expire/release

Workers claim expired holds using `FOR UPDATE SKIP LOCKED`; lock inventory rows in canonical order, decrement held, mark terminal and emit events. Counter updates include version/status predicates so retrying is harmless.

### Modify

Compute old and new per-night multisets. Lock the union in canonical order. Check only positive deltas for capacity; apply all sold deltas atomically. Never release old nights in one transaction and acquire new nights in another.

## Key indexes

- Unique `(roomTypeId, stayDate)` on inventory.
- Unique `(roomTypeId, ratePlanId, stayDate)` on rates/restrictions.
- Search indexes `(propertyId, stayDate)`, `(status, expiresAt)` for holds, `(businessId, checkInDate, status)` and `(customerUserId, createdAt)` for bookings.
- Unique `(businessId, idempotencyKey, operation)` or reuse the platform idempotency table with a hotel operation scope.
- Unique booking number per business and unique review per booking.
