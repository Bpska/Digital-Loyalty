# Hotel category: custom bed type

## Audit and result

The feature was partially supported. `HotelRoomType.bedType` is a string column (`varchar(80)`), not an enum. Category setup already trimmed and saved arbitrary bed type text. A read-only local data check found six saved categories, three with values outside the five main form presets. Existing values are preserved; no database migration is needed.

The category form offered King, Queen, Twin, Single, and Double only. It could display a previously saved custom value as another option, but offered no input to create or edit that value. The pricing screen's inline category form also offered presets only. API validation accepted any string without checking for blank text or the column's length limit.

Both forms now reuse `BedTypeField`: select **Add custom bed type** to reveal **Custom bed type**. Presets remain selectable, and saved non-preset values reopen in the editable custom field. Submission trims whitespace and rejects blank or over-80-character values. Server DTO transformation and validation apply the same constraints to category setup and the older room-type create/update endpoints.

The existing category dialog keeps inputs open on failed saves and shows its existing error message. The pricing modal now also displays its save error inside the modal and retains its values. Its create payload now supplies the `maxAdults` field required by the existing API.

## Files changed

Application:

- `frontend/src/modules/hotel/components/BedTypeField.jsx` — shared preset/custom input.
- `frontend/src/modules/hotel/components/CategoryDetailsFields.jsx` — use shared field and normalized validation in category setup.
- `frontend/src/modules/hotel/utils/bedType.js` — existing main presets and trim/length validation.
- `frontend/src/modules/hotel/pages/PricingRevenueSuitePage.jsx` — support custom input in inline category creation, retain all five existing pricing presets, show save errors in the modal, provide required capacity data.
- `apps/api/src/modules/hotel/dto/hotel.dto.ts` — trim and validate custom/preset strings, inherited by category setup and update DTOs.

Verification:

- `apps/api/src/modules/hotel/hotel-bed-type.spec.ts`
- `apps/api/scripts/audit-hotel-custom-bed-type.ts`
- `frontend/src/modules/hotel/utils/bedType.test.js`
- `frontend/scripts/qa/custom-bed-type-browser-qa.mjs`
- `frontend/scripts/qa/custom-bed-type-fixture.jsx`
- This report.

## Checks completed

- **41 API tests passed** across the new bed-type tests and existing room setup tests. Covered trimmed custom strings, legacy values and all main presets, blank/whitespace/non-string/oversized rejection, and inherited validation in create/update/category setup DTOs.
- **6 frontend utility tests passed** across bed type and existing room setup helpers.
- **10 browser assertions passed**, using Chrome and the actual category setup dialog with a fixture API and local storage: all presets plus custom option; whitespace rejection before a request; failed-save input retention; clear failure message; trimmed save payload; reload/reopen custom value; edited custom value after reload; switch back to preset; preset after reload; no browser runtime errors.
- **Local PostgreSQL service audit passed:** the real category save service and property read service saved `  Bunk Bed  ` as `Bunk Bed`, reread it, edited it to `Triple Bunk Bed`, switched to `QUEEN`, and rejected a whitespace-only DTO while preserving the saved value. Dummy records, idempotency entries, and events were rolled back, with cleanup checked afterward.
- API TypeScript check passed.
- Frontend production build passed. Existing PostCSS, mixed-import, and large-chunk warnings remain.
- Changed tracked files passed `git diff --check`.

The browser interaction test uses a fixture save adapter; database persistence was checked separately through the real services. A single end-to-end walkthrough against an authenticated running HTTP backend and the pricing modal's complete live save flow remain unverified.

## Reproduce automated checks

From the repository root:

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-bed-type.spec.ts src/modules/hotel/hotel-room-setup.spec.ts
node --test --test-isolation=none frontend/src/modules/hotel/utils/bedType.test.js frontend/src/modules/hotel/utils/roomSetup.test.js
node frontend/scripts/qa/custom-bed-type-browser-qa.mjs
npm run typecheck --workspace=@logisaar/api
npm --prefix frontend run build
```

For the local database audit, from `apps/api`:

```powershell
node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-custom-bed-type.ts
```

The audit refuses non-local database hosts. The browser script uses installed Windows Chrome, temporary fixture files in `frontend/.local`, and local ports 5189/9239; run it from the repository root.
