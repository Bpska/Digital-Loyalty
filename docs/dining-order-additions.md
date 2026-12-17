# Add more items to an ongoing dining order

Implemented on 12 December 2026. The rules below were explicitly confirmed by
the user during this task.

## Existing feature audit

The customer app already had menu selection, quantities, a cart, QR table
resolution, server pricing, and idempotent initial order submission. However,
the confirmation dialog's **Order More Items** button merely dismissed the dialog:
the next checkout created another sales order rather than updating the original.
There was no authenticated customer addition/quote endpoint or same-order checkout.

The business panel already aggregates running table orders and reads shared sales
lines and kitchen tickets. Those views can display additions without a separate
frontend data model. The existing kitchen dispatcher skipped an existing station
ticket, so additions also needed a new, explicitly scoped kitchen batch.

## Confirmed rules

- Only unpaid, OPEN dine-in orders with an open table session can accept items.
- Kitchen work must remain in **NEW, ACCEPTED or PREPARING**. A READY, SERVED or
  CANCELLED batch blocks further additions. Closed/settled documents also block
  additions. Both the customer details response and server mutation enforce this.
- **Pay later:** add the server-calculated amount to the final bill at the venue.
- **Prepaid/partially paid:** additions are disabled until online dining payments
  are supported. This change does not start a payment attempt or take a payment.

Original items, price/tax snapshots and existing discounts are preserved. New
items use current menu prices and taxes; the preview explains that existing
discounts remain unchanged. The addition flow does not accept a new coupon.

## Customer flow

1. Open a dining order from **My Bookings → Café**, or use **View order** in the
   initial order confirmation. A capability flag prevents retail invoices from
   being sent to the dining-only details screen.
2. An eligible order shows **Add more items**. Ineligible orders show the reason.
3. The action opens the existing menu for the saved business, branch and table.
   Table switching is hidden in addition mode.
4. Selecting quantities opens a server-priced preview showing current total,
   added items, tax, amount added and updated order total.
5. **Confirm additions** updates the same order, then returns to its details.
   The server's saved confirmation is displayed immediately, including when the
   subsequent refresh fails. Refresh/retry remains available.

Cancellation before confirmation leaves the original order unchanged. The cart
can be reopened after a failed/uncertain attempt, retaining its submission key for
the same selected items. Back and repeated taps are blocked while committing.
An explicit conflict refreshes the quote and requires a new confirmation.

## Backend behavior

- `POST /customer/dining/orders/:id/additions/quote`
- `POST /customer/dining/orders/:id/additions` with `Idempotency-Key`
- `GET /customer/dining/orders/:id` now includes eligibility, reason, table ID and
  payment mode.

The principal owns the order; the backend derives its business/branch/table.
Clients submit variant IDs/quantities, not authoritative prices or business IDs.
The existing Decimal pricing/tax engine validates sales units, current prices,
category/channel availability, active items and kitchen availability.

Confirmation rechecks eligibility, availability and the preview fingerprint. One
transaction inserts the new sales lines, increments the original document's
financial totals/version, creates kitchen tickets containing only the new lines,
and writes the durable addition receipt in the existing outbox. No schema change
is required. Kitchen batches increment the station sequence without resending old
items. Business table and kitchen views read these same records.

An order advisory lock serializes additions and kitchen status updates. Table
locking is shared with new customer orders and settlement. Settlement reads fresh
totals under that lock and rejects an explicitly supplied stale bill amount. Row
locks and the document version/status guard prevent a concurrent state change
from silently accepting stale confirmation data. A retry finds the committed
receipt before checking whether the order has since become ineligible; a reused
key with a changed request is rejected.

## Verification completed

**47 API tests passed** across additions policy/validation/replay, existing menu,
pricing, coupons, kitchen rules and running-order/settlement regressions.

**12 Flutter checks passed**, including:

- Same-business/branch menu and quantity selection at 320 px and 390 px.
- Server preview totals and added items on the same order after confirmation.
- Ineligible details without the action.
- Cancellation before confirmation without a mutation.
- Repeated taps and Back while submitting produce one request.
- Lost-response retry, including closing/reopening checkout, retains key/body.
- Changed order/price conflict needs another explicit confirmation.
- Quote failure offers retry without enabling unpriced confirmation.
- Saved confirmation remains visible if the follow-up refresh fails.
- Existing table scanner and initial checkout regression checks.

**Real local PostgreSQL audit passed** using dummy customer/business/menu/table
fixtures inside a rollback-only transaction:

- Initial order ₹100; two current-price ₹100 items add ₹200 to the same ID,
  producing ₹300, two sales lines, and station ticket sequences 1 and 2.
- Customer detail, business table running order and kitchen records agree.
- Repeating the same confirmation keeps ₹300 and one addition receipt, including
  replay after the kitchen becomes ineligible.
- Changed payload under the same key, another customer's request, an unknown or
  unavailable item, and a stale price/state fingerprint are rejected.
- An 18% tax fixture quotes ₹200 items + ₹36 tax = ₹236 added and ₹536 updated.
- A simulated kitchen failure after writes rolls back the addition and preserves
  the original ₹300/two lines/one receipt.
- READY, SERVED, CANCELLED, partial/prepayment and closed-session cases block
  additions. A stale ₹100 settlement is rejected; the current ₹300 bill settles
  successfully and disables further additions.
- All dummy database records, outbox events and notifications were rolled back.

API typecheck and the production business-panel/Flutter-preview build passed.
Flutter analysis passed with SDK material/cupertino deprecation information;
`--no-fatal-infos` was used. No analysis errors or warnings were reported.
The build retained existing PWA deprecation, PostCSS/import and bundle-size notices.
`git diff --check` passed for changed tracked application files.

## Verification limits

- Physical Android/iOS and a live signed-in customer/business UI walkthrough are
  **unverified**: no device was attached. Flutter UI and actual database/service
  checks were performed separately.
- Business view verification used its actual table/kitchen service responses;
  the browser UI was compiled but not manually exercised with a live test order.
- Concurrent multi-process load/stress testing and production deployment were
  not performed. Serial replay and lock/transaction behavior were checked as above.
- Failed/cancelled **online payments are not applicable** under the confirmed
  rules: prepaid additions are rejected and pay-later additions take no online
  payment. Addition cancellation and request/kitchen failures were tested.
- Existing GST/pricing behavior was reused; no new payment gateway or financial
  policy beyond the confirmed addition rules was introduced.

## Commands

```text
# Workspace root
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/restaurant/dining-additions.spec.ts src/modules/restaurant/dining.service.spec.ts src/modules/restaurant/restaurant.running-order.spec.ts src/modules/restaurant/dining-menu-price.spec.ts src/modules/restaurant/restaurant.coupons.spec.ts src/modules/restaurant/restaurant-rules.spec.ts
npm run typecheck --workspace=@logisaar/api
npm --prefix frontend run build
# apps/api
node ../../node_modules/ts-node/dist/bin.js scripts/audit-dining-additions.ts
# mobile/customer_app
flutter test test/screens/dining_additions_test.dart test/table_qr_scanner_dialog_test.dart
flutter analyze --no-pub --no-fatal-infos lib/features/ordering/presentation/dining_addition_checkout.dart lib/features/ordering/presentation/dining_order_details_screen.dart lib/features/ordering/presentation/table_menu_ordering_screen.dart lib/screens/my_bookings_screen.dart
```

## Files changed

Backend:

- `apps/api/src/modules/restaurant/dining-additions.ts` (new)
- `apps/api/src/modules/restaurant/dining.controller.ts`
- `apps/api/src/modules/restaurant/dining.dto.ts`
- `apps/api/src/modules/restaurant/dining.service.ts`
- `apps/api/src/modules/restaurant/restaurant.service.ts`
- `apps/api/src/modules/customer/customer.service.ts` (dining navigation flag)
- `apps/api/src/modules/customer/repositories/customer-orders.repository.ts`

App:

- `mobile/customer_app/lib/features/ordering/presentation/dining_addition_checkout.dart` (new)
- `mobile/customer_app/lib/features/ordering/presentation/dining_order_details_screen.dart` (new)
- `mobile/customer_app/lib/features/ordering/presentation/table_menu_ordering_screen.dart`
- `mobile/customer_app/lib/screens/my_bookings_screen.dart`

Checks/documentation:

- `apps/api/src/modules/restaurant/dining-additions.spec.ts` (new)
- `apps/api/src/modules/restaurant/restaurant.running-order.spec.ts`
- `apps/api/scripts/audit-dining-additions.ts` (new)
- `mobile/customer_app/test/screens/dining_additions_test.dart` (new)
- `mobile/customer_app/test/table_qr_scanner_dialog_test.dart` (analytics test fixture)
- `docs/dining-order-additions.md` (new)

Prior unrelated workspace edits were preserved.
