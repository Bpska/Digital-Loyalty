# Hotel pricing engine

## Contract

Pricing is a server-only pure calculation. It receives normalized, already-authorized data and returns either an itemized quote or typed unavailability reasons. It performs no database writes.

Input:

- Property/timezone and dated configuration versions.
- Check-in/check-out calendar dates.
- Requested rooms with adults, children and child ages.
- Room type/rate plan and every applicable `RateDay`/`RestrictionDay`.
- Eligible promotions, optional validated platform coupon and customer/member context.
- Channel and configured taxes/fees.

Output:

- One line per room per occupied date.
- Base, occupancy extras/adjustment, promotion, coupon allocation, taxable value, each tax component and nightly total.
- Room/subtotal/discount/tax/fee/grand totals in INR.
- Policy snapshot/version, cancellation deadlines expressed in property timezone, payment options, expiry and HMAC signature.
- Source/version fingerprints used to detect changes when booking.

## Decimal and rounding rules

- Use Prisma/PostgreSQL Decimal and a decimal library; never JavaScript/Dart floating point for money.
- Keep internal calculations at adequate precision (recommended 6 decimal places).
- Round monetary display/posting components to INR paise using an explicitly configured method (recommended HALF_UP, pending accounting approval).
- Compute tax per nightly taxable accommodation line because tariff slab selection is per-night and date-effective.
- Allocate stay-level discounts deterministically across nights by proportional taxable value, assigning residual paise to the last eligible line.
- `grandTotal` must equal the sum of persisted rounded components. Billing consumes the persisted price snapshot, not a recalculation.

## Calculation order

For each room and night:

1. Resolve direct or derived rate-plan base price.
2. Add extra adults and chargeable children based on policy/ages.
3. Apply configured single-occupancy price/adjustment.
4. Validate stop-sell, CTA/CTD and min/max stay.
5. Evaluate promotions in configured priority. Apply stackable offers in order; among mutually exclusive/non-stackable offers choose the lowest valid guest total, with a stable ID tie-breaker.
6. Allocate a validated platform coupon according to stacking and funding rules.
7. Resolve dated accommodation tax configuration using the post-discount per-night tariff definition approved by tax advisors.
8. Add separately disclosed configured fees and their applicable tax.

Availability is checked before quoting and checked again while acquiring a hold. A quote is not an inventory reservation.

## Derived plans

Derived plans form an acyclic graph. At activation time, reject cycles and excessive depth. Resolve parent then apply exactly one configured adjustment:

- Percentage: `derived = parent * (1 + percent / 100)`.
- Amount: `derived = parent + amount`.

Persist the resolved value and source-plan fingerprint in the quote audit data.

## Worked examples

Tax rates below are deliberately illustrative, not claims about current Indian GST law. Production values must come from dated configuration approved by a chartered accountant.

### Example 1: two nights with an extra adult

Request: one room, two adults plus one extra adult; 10–12 November (two nights).

| Date | Base for two | Extra adult | Pre-discount |
|---|---:|---:|---:|
| 10 Nov | ₹3,000.00 | ₹800.00 | ₹3,800.00 |
| 11 Nov | ₹3,500.00 | ₹800.00 | ₹4,300.00 |

Room subtotal is ₹8,100.00. If illustrative tax is 12% on both nights: taxes are ₹456.00 and ₹516.00, so total is ₹9,072.00. Checkout date 12 November consumes no inventory and has no room charge.

### Example 2: child free-age policy

Policy: children age 0–5 free; age 6–11 charged ₹500/night. Guests include children aged 4 and 9 for two nights at ₹2,500/night.

- Child age 4: ₹0.
- Child age 9: `2 × ₹500 = ₹1,000`.
- Pre-tax room total: `2 × ₹2,500 + ₹1,000 = ₹6,000`.

The booking stores child ages and the sold policy version so later policy edits do not change the confirmed total.

### Example 3: derived breakfast plan

Parent EP nightly price is ₹2,800. CP is derived at +15%:

`₹2,800 × 1.15 = ₹3,220.00`.

For three nights before other rules: `3 × ₹3,220 = ₹9,660.00`.

### Example 4: best non-stackable promotion then coupon

Four nights at ₹2,000 each gives ₹8,000.

- Promotion A: 10% off = ₹800 discount.
- Promotion B: 4-for-3 = one ₹2,000 night free.

Both are non-stackable, so B wins and produces ₹6,000. A platform coupon of ₹500 is allowed to stack, producing ₹5,500 taxable accommodation value before configured tax. Funding attribution records ₹2,000 hotel-funded and ₹500 platform/hotel-funded according to coupon ownership.

### Example 5: multi-room allocation

Room 1 pre-tax: ₹4,000; Room 2 pre-tax: ₹6,000. A ₹1,000 stay coupon allocates proportionally:

- Room 1: `₹1,000 × 4,000/10,000 = ₹400`.
- Room 2: `₹1,000 × 6,000/10,000 = ₹600`.

Taxable values become ₹3,600 and ₹5,400. The same allocation is persisted for cancellation/refund calculations.

### Example 6: illustrative dated tax boundary

Assume configuration (illustrative only) changes at midnight property time on 1 April: old 10%, new 12%. A 31 March–2 April stay has nights 31 March and 1 April:

- 31 March line uses the old dated configuration.
- 1 April line uses the new dated configuration.

The device timezone and checkout instant do not select the slab.

## Restrictions

- Min stay is evaluated against total nights for arrival date/rate plan.
- Max stay likewise rejects excessive length.
- CTA blocks check-in on that date; CTD blocks checkout on that date.
- Stop-sell on any occupied date rejects that room/rate plan.
- Property/room/rate lifecycle and channel visibility are evaluated before price.
- Reasons are stable codes with affected dates, suitable for client messages without exposing internal data.

## Quote integrity and reprice

Store the quote and sign a canonical payload containing quote ID, customer/session, property, dates, occupants, selections, totals, policy/config versions and expiry. Use an environment-managed HMAC key and constant-time verification. The client cannot author totals.

At hold creation:

1. Verify signature, customer/session binding and expiry.
2. Reload all version fingerprints and recompute.
3. If any selection, rule or total changed, return HTTP 409 `PRICE_CHANGED` with a newly signed quote.
4. If identical, acquire inventory transactionally and create the hold.

## Required tests

- Table-driven direct/derived rates, occupancy extras, child boundaries and single occupancy.
- Every restriction and date boundary.
- Promotion priority, best-price choice, stacking and nights-free across unequal rates.
- Coupon allocation and residual paise.
- Dated tax configuration, tariff boundaries and rounding.
- Multi-room/multi-night totals and invariants.
- Property timezone DST/non-DST behavior even though initial default is Asia/Kolkata.
- Tampered, expired and cross-user quotes; `PRICE_CHANGED` regeneration.
