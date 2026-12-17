# Hotel category-first booking audit and fix

Date: 12 December 2026. Finding: **partially implemented; corrected**.

## Audit and root cause

The hotel panel saves room categories as `HotelRoomType` records and numbered
rooms as `HotelRoom` records linked by `roomTypeId` and `propertyId`. The existing
customer rooms API returned category names/IDs but not their numbered rooms.
`HotelBookingSuite` displayed each category as a room, selected the first one by
default, and exposed booking fields before a category/room browsing step.

Two fallback paths could also break hotel/category isolation:

- The public rooms lookup fetched the first property when the requested hotel
  was missing; the app's old endpoint fallback similarly selected `list.first`.
- Booking an unknown category silently fell back to the property's first type.

The app additionally fabricated a local confirmed reservation if every booking
request failed. This could hide a sold-out/error response rather than complete a
saved booking. That fallback has been removed.

The selection step references the supplied
[OYO room-category selector](https://www.oyorooms.com/14996/?locale=hi&page=2).
Only the category-first interaction is used. Lane Vibe's components, saved names,
IDs and existing detail/booking screens remain; no OYO categories or photos are
seeded into a hotel.

## Confirmed assignment rule and existing fallback

The user confirmed that customers **browse numbered rooms in the selected
category, while the hotel assigns the room number**, preserving the existing
category-inventory booking model. Browsing a room does not reserve its number;
the new room screen explicitly explains this.

The existing no-category message is retained: **No room categories published yet
for this property.** Booking is unavailable until categories/rooms are published.
`HotelRoom.roomTypeId` is mandatory in the current schema. A read-only inspection
of the local database found **zero** rooms with a missing or mismatched category.
No invented “Standard” category or new uncategorized-room fallback was added.
Older production schemas/data were not inspected.

## Resulting flow

Hotel list → selected hotel's existing profile/booking entry → **Choose a room
category** → numbered rooms in that category → existing category detail → guest
details and booking.

- Saved category IDs/names drive selection and the booking payload.
- Back returns to the same hotel's category list. Dates, adults, room count and
  guest form controllers are retained in the existing booking state.
- Changing stay dates or guest/room counts refreshes category availability.
  An older in-flight response cannot overwrite the latest selection context.
- Empty/sold-out categories explain that no rooms match the selected stay and
  guests. Loading failures have a retry action rather than masquerading as an
  unconfigured hotel.
- Room browsing filters both hotel and category. Own room photos are reused,
  otherwise the saved category photos are used where configured.
- Guest information and Reserve are shown only after the category browsing and
  detail continuation steps. Changing category returns to category selection.

## API and booking changes

`GET /public/hotels/properties/:id/rooms` retains `roomTypes` and adds scoped
physical rooms, `availableCount` and `canBook` for each type. Optional query fields
are `branchId`, `checkIn`, `checkOut`, `adults` and `roomsCount`.

Queries use the selected property/business plus branch, active saved categories,
active rooms, overlapping saved bookings/assignments, guest capacity and any
configured daily inventory counters/stop-sell. Where dated inventory has not
been configured, the existing saved physical rooms and overlapping bookings
provide availability. Date ranges are bounded and validated. This projection is
read fresh rather than reusing the former 30-second category-only cache.

The existing public booking flow now rejects foreign/missing category IDs, locks
and rechecks the category/availability before saving, preserves requested room and
adult counts, and records consumption against configured inventory days and
booking nights. Room number assignment remains unset for the hotel to perform.
Existing tariff/payment behavior is reused; this is not a pricing-policy rewrite.

The app sends an idempotency key supported by the existing booking endpoint and
reuses it for the same request across transport retries. Confirmation requires a
server response. HTTP rejection/failure keeps guest details and shows an error.
The owner preview forwards stay queries and never substitutes another branch.

## Verification

**51 API tests passed** across category isolation, availability, invalid hotel/type
references, no-category behavior, stay validation, existing room setup, ARI and
booking rules.

**18 Flutter checks passed**: seven category-flow checks plus eleven existing
business-profile/hours regressions. New flow checks cover:

- Saved category list before numbered rooms or guest fields.
- Garden and Ocean dummy categories each reveal their own numbered rooms only;
  deliberately foreign room data is excluded.
- Back and changing categories preserve stay dates and guest count.
- Changing adults refreshes availability and retains the new count across Back.
- Empty categories and hotels without categories.
- Category loading failure/retry.
- Guest form and booking submit the selected saved category ID and retained stay.
- Failure never fabricates a successful booking.

**14 preview-bridge tests passed**, including stay query forwarding and refusing
to substitute a missing branch.

**Local PostgreSQL audit passed** using the actual hotel-panel category/room save
services and customer API services in a rollback-only transaction:

- Created a dummy hotel with Garden Stay, Ocean Stay and Empty Stay, plus another
  hotel's Foreign Stay/room 999.
- Saved category names/IDs and room numbers reached the app projection unchanged;
  the selected hotel's categories never included the foreign room.
- Category booking completed, persisted the correct category, left physical room
  assignment unset and returned the same booking for the same request key.
- Booking the last Ocean room made it unavailable while Garden stayed available.
- A two-room, three-adult Garden booking created two booking-room records with
  three adults in total, consumed configured inventory and saved booking nights.
- Unknown hotel and foreign category references did not fall back to another
  hotel/category. Empty-category availability was false.
- All test users, properties, categories, rooms, bookings, inventory, receipts and
  notifications were rolled back. No existing hotel data was modified.

API typecheck, production frontend build (including the actual Flutter owner
preview) and diff whitespace checks passed. Flutter analysis passed with two
installed-SDK Material import deprecation notices and no errors/warnings.
Existing PWA, PostCSS, mixed-import and bundle-size build notices remain.

## Unverified / rollout limits

- Physical Android/iOS and a live signed-in mobile → hotel panel walkthrough were
  not run; `adb devices -l` showed no attached device. Widget, real database/service
  and preview checks were run separately.
- Production/legacy data and concurrent multi-process booking stress were not
  tested. Sequential availability, inventory and idempotency were verified.
- Deploy the API and app together: the new room-browsing step needs the added
  category room/availability fields. No schema migration is required.

## Commands

```text
# Workspace root
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-category-rooms.spec.ts src/modules/hotel/hotel-room-setup.spec.ts src/modules/hotel/hotel-rules.spec.ts src/modules/hotel/hotel-ari.rules.spec.ts src/modules/hotel/hotel-booking.rules.spec.ts
npm run typecheck --workspace=@logisaar/api
node --test --test-isolation=none frontend/src/modules/settings/utils/mobilePreviewBridge.test.js
npm --prefix frontend run build
# apps/api
node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-category-flow.ts
# mobile/customer_app
flutter test test/screens/hotel_category_flow_test.dart test/screens/business_hours_readability_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/hotel/presentation/hotel_booking_suite.dart lib/features/hotel/presentation/hotel_category_rooms_screen.dart
```

## Files changed for this task

- `apps/api/src/modules/hotel/hotel-category-rooms.ts` (new)
- `apps/api/src/modules/hotel/hotel-category-rooms.spec.ts` (new)
- `apps/api/src/modules/hotel/hotel-pricing.service.ts`
- `apps/api/src/modules/hotel/hotel-pricing.controller.ts`
- `apps/api/src/modules/hotel/dto/hotel-pricing.dto.ts`
- `apps/api/scripts/audit-hotel-category-flow.ts` (new)
- `mobile/customer_app/lib/features/hotel/presentation/hotel_booking_suite.dart`
- `mobile/customer_app/lib/features/hotel/presentation/hotel_category_rooms_screen.dart` (new)
- `mobile/customer_app/test/screens/hotel_category_flow_test.dart` (new)
- `frontend/src/modules/settings/utils/mobilePreviewBridge.js`
- `frontend/src/modules/settings/utils/mobilePreviewBridge.test.js`
- `docs/hotel-category-first-booking.md` (new)

Earlier workspace changes were preserved.
