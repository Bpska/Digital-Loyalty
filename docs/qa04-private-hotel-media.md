# QA-04: private Stays room/category photos

Status: source fix implemented and verified locally. **Not deployed to beta.** Live Stays demo sessions and the exact three reported beta files remain unverified without deployment/demo access and browser review capacity.

## Confirmed cause and data flow

Both `/hotel/rooms` and `/hotel/room-types` use `RoomManagementPage`. Inventory selects the first photo from a room's saved media assets; categories select the first photo from the category summary. Those records include the saved asset ID and `/uploads/hotel/<filename>` URL. The former card, gallery and editor markup used ordinary `<img src={getImageUrl(asset.url)}>` elements.

`getImageUrl` resolves an address; it does not attach authentication. A native image request does not use the application's Axios bearer interceptor. In `bootstrap.ts`, the `/uploads/*` handler required `Authorization: Bearer ...` for the hotel folder. Thus normal authenticated owner API calls succeeded while image requests from these tags received 401. This applies to both inventory and categories, independently of the QA-01 HTTP/TLS problem.

The old raw upload handler only verified a JWT signature. It did not check live session revocation, business membership, staff panel access, or whether the requested file belonged to that hotel. Supplying just any valid token was therefore insufficient as a private-media policy. Merely making the upload directory public or placing tokens in image URLs would not satisfy this task.

The exact failing beta filenames were not supplied or independently inspected. The cause above is confirmed from the saved-data/render/route flow and the local HTTP reproduction: an image-like request without a bearer returns 401; adding the correct authorized bearer to the new endpoint returns the image bytes.

## Fix

### Guarded media endpoint

Added `GET /api/v1/business/hotel/private-media/:assetId`. It goes through the app's existing authentication, live-session, membership, permission and assigned staff-panel guards. The media lookup is scoped to the principal's active business and the asset's hotel property. Another hotel's asset ID returns 404 without bytes. The lookup supports both current `PropertyMediaAsset.url` and legacy `HotelPropertyMedia.key` records.

The endpoint serves only local hotel files of supported image/video types from the existing API/legacy upload roots. Stored paths cannot trigger remote requests or traversal. Responses use `Cache-Control: private, no-store`, vary by Authorization, retain content type/length, and support authenticated byte ranges for the existing video views.

Raw `/uploads/hotel/` URLs no longer serve file bytes, even with a bearer token; saved private media must use the guarded asset endpoint. Matching the canonical decoded hotel directory prevents alternate dot/slash/case spellings from falling through to public static serving. Public upload folders retain their existing route.

### Shared owner display

No reusable private-image component was found in the owner frontend. Added `HotelMedia` using the **existing shared Axios client**, including its bearer interceptor and token-refresh flow. It fetches saved private media as a blob using the saved asset ID, then gives the browser a local object URL. Tokens are never added to URLs or query strings.

Applied it to inventory cards, category cards, combined category galleries, room galleries, and saved media in category/room editors. Local unsaved blob/data previews continue to display directly. Media loading/error placeholders reserve the existing card/gallery dimensions. Missing files, denied reads and image decode failures show the standard inline image placeholder rather than assigning a fallback network URL or retrying indefinitely.

Requests are aborted and object URLs revoked on unmount/source/account changes. Display state is scoped to the signed-in account and active business to avoid reusing another session's image blob. Replacing a photo, or refreshing a page, reads the saved media record again.

Existing external image URLs remain external image URLs; the new private endpoint never sends a bearer token to an external host. Saved upload URLs and media IDs need no database migration. Deploy the API and owner frontend together because old raw hotel URLs intentionally cannot bypass the guarded endpoint.

## Verification

| Check | Observed result |
| --- | --- |
| API tests | **57 passed**, across private hotel HTTP delivery, static-path protection, existing access controls and room setup |
| Three saved photo fixtures | One room/two category test assets returned matching PNG bytes with a valid owner bearer on two repeated visits, without 401 |
| Missing authorization / invalid token | 401 |
| Revoked session (sign-out behavior) | 401 immediately |
| Different hotel's account | 404 and no image bytes for each of the three assets |
| Assigned hotel staff panel | 200; unrelated staff panel 403 |
| Missing asset/file | 404 rather than an authentication failure |
| Legacy asset | Owned legacy record loads; foreign business denied |
| Path/range checks | Stored traversal rejected; canonical private static-path variants protected; authenticated range returns 206 and correct bytes |
| Real local saved-data audit | 8 saved private hotel media records, including 4 room assets, resolved to readable files. All 8 were denied to a foreign business ID. Read-only, no beta claims |
| Frontend checks | **15 passed**, including private endpoint selection, blob/signal handling, one-attempt failure propagation, dimension-preserving placeholder markup, no raw private upload image tag, local unsaved preview, and existing category/room helpers |
| JSX syntax | All 4 changed owner JSX files passed syntax transpilation |
| API TypeScript | Passed |
| Changed tracked files whitespace | Passed |
| Production frontend build / Chrome runtime, object-URL cleanup and refreshed UI | **Unverified**: escalation/review capacity unavailable |
| Exact beta media / real demo-owner and cross-hotel sessions / HTTPS | **Unverified**: no server/demo access; QA-01 is not yet applied |

The HTTP tests use a Nest/Fastify application, real JWT verification and the actual application guards/controller/service, real temporary PNG files, and fixture database repositories. The read-only audit separately uses the real local PostgreSQL records and filesystem. They are not live beta demo-account verification. Server-render checks do not run browser effects or image error events, so cleanup and visible post-fetch rendering need the browser checks below.

An earlier attempt to launch the QA-02 Chrome regression was rejected because automatic approval review could not complete: workspace credits were exhausted. The action did not run; that rejection was a review failure, not an unsafe-action determination. No equivalent browser command was used to bypass that rejection.

## Files changed

API:

- `apps/api/src/modules/hotel/hotel-private-media.controller.ts`
- `apps/api/src/modules/hotel/hotel-private-media.service.ts`
- `apps/api/src/modules/hotel/hotel-private-media.spec.ts`
- `apps/api/src/modules/hotel/hotel.module.ts`
- `apps/api/src/common/auth/staff-panel.guard.ts`
- `apps/api/src/common/http/private-upload-path.ts`
- `apps/api/src/common/http/private-upload-path.spec.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/scripts/audit-hotel-private-media.ts`

Frontend:

- `frontend/src/modules/hotel/components/HotelMedia.jsx`
- `frontend/src/modules/hotel/utils/privateMedia.js`
- `frontend/src/modules/hotel/utils/privateMedia.test.js`
- `frontend/src/modules/hotel/pages/RoomManagementPage.jsx`
- `frontend/src/modules/hotel/components/CategoryMediaGallery.jsx`
- `frontend/src/modules/hotel/components/RoomSetupDialog.jsx`
- `frontend/src/modules/hotel/components/roomSetupDialog.css`
- `frontend/scripts/qa/profile-image-render.test.mjs`
- This report.

Existing unrelated workspace changes were preserved.

## Remaining rollout/browser checks

1. Deploy API/frontend together, including the private-media API route through the same HTTPS origin. Apply QA-01 TLS and QA-03 upload persistence without discarding the current upload files. Preserve database asset IDs/URLs.
2. In the authorized Stays demo session, open `/hotel/rooms` and `/hotel/room-types`, including after refresh. Verify the three affected photos visually. Network should show bearer-authenticated `/api/v1/business/hotel/private-media/<id>` reads returning image bytes and local `blob:` image sources, with no raw hotel-upload requests from these views.
3. Verify a missing file, a failed load, switching photos, video controls, gallery/edit dialogs, and repeated navigation. Ensure placeholders stay sized and revoked object URLs do not leave stale photos visible after account/business changes.
4. In separate signed-out and second-hotel sessions, try the same API asset IDs. Expect 401 signed out and 404 for another hotel, with no bytes. Check revoked-session and unrelated staff-panel denial too. Raw `/uploads/hotel/` must not serve the files publicly.
5. Confirm valid HTTPS/secure context and no mixed content without certificate bypasses. Keep passwords and bearer tokens out of evidence.

## Repeat local checks

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/hotel/hotel-private-media.spec.ts src/common/http/private-upload-path.spec.ts src/common/auth/access-security.spec.ts src/modules/hotel/hotel-room-setup.spec.ts
node --test --test-isolation=none frontend/scripts/qa/profile-image-render.test.mjs frontend/src/modules/hotel/utils/privateMedia.test.js frontend/src/modules/hotel/utils/categorySummary.test.js frontend/src/modules/hotel/utils/roomSetup.test.js
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`: `node ../../node_modules/ts-node/dist/bin.js scripts/audit-hotel-private-media.ts`. The audit refuses a non-local database host and only prints aggregate counts.
