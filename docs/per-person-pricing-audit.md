# Per-person pricing audit

Date: 12 December 2026. Status: **missing in the inspected implementation**;
implementation is pending confirmation of the final price ranges and boundaries.
No application behavior, database schema, or stored reports were changed.

## Existing implementation

- The business profile is `mobile/customer_app/lib/screens/place_page_screen.dart`.
  Its Lane Vibe section displays ratings, tags and reviews and offers **Give Vibe**.
  Café/restaurant profiles embed that section in `CafeDiningSuite`.
- No per-person estimate, price-range breakdown, report counts, **Add price**
  action, or price-report submission flow was found in the Flutter source.
- Customer profile/review APIs exist in
  `apps/api/src/modules/customer/customer.controller.ts` and `customer.service.ts`.
  No per-person report endpoint, aggregation, or submission DTO was found.
- Existing `offerPrice`, menu-item prices and hotel rates represent different
  concepts; they cannot supply real community price-report counts.
- The Prisma schema contains no dedicated per-person price-report model.
  Local PostgreSQL inspection found no matching price-report tables/columns or
  report fields in branch metadata, module settings or industry-pack settings.
- The existing HTTP client, profile layout, sheet/buttons, authenticated principal
  and loading/error components can be reused after the policy is confirmed.

## Read-only verification completed

Executed from `apps/api`:

```text
node ../../node_modules/ts-node/dist/bin.js scripts/audit-per-person-pricing.ts
```

The script restricts itself to a local database, performs reads only, and logs
aggregate counts and field names without customer identities or report values.

Results:

- 9 stored branches inspected.
- 0 module-setting rows and 11 industry-pack setting rows inspected.
- 0 matching price-report schema fields or report metadata fields found.
- 5 branch metadata objects contained `offerPrice`; these are business offers,
  not per-person reports.
- The running local API returned HTTP 200 for a café's
  `/api/v1/customer/place-profile` and `/api/v1/customer/vibe`; neither response
  contained per-person price-report fields.
- `adb devices -l` reported no connected devices. A physical app walkthrough is
  unverified. The screen assessment is based on source inspection.

This audit covers the checked-out code, running local API and local database.
Production data and deployed mobile builds were not inspected.

## Rules confirmed by the user

- The estimate is the **most-reported range**. Ties select the **lower range**.
- Each signed-in user has **one active report per venue**. Updating the range
  moves their existing report rather than adding another person's vote.

Still required: the complete ordered list of ranges, including amounts above
₹600, and ownership of boundary values such as ₹200 and ₹400. A proposed example
is ₹1–200, ₹201–400, ₹401–600, ₹601+; this is **not an approved policy**.
The repository's monetary-value architecture rule does not define these ranges.

The user's task explicitly requires confirmation of missing pricing rules before
implementing the affected behavior. No ranges, counts or estimate were invented.

## Checks pending implementation

All of the following remain **unverified** until the remaining rule is confirmed
and the feature is implemented:

- Correct venue/range attribution and real saved counts.
- Modal estimate and lower-range tie handling.
- Range-boundary assignment.
- One active report per signed-in user/venue, including moving a previous vote.
- Double taps, concurrent requests and retries cannot add duplicate votes.
- Successful submission refreshes counts/estimate from saved data.
- Loading, no-reports empty state, submission error and retry behavior.
- Running mobile interaction on supported platforms.

Files added for this audit only:

- `apps/api/scripts/audit-per-person-pricing.ts`
- `docs/per-person-pricing-audit.md`

Existing workspace changes were preserved.
