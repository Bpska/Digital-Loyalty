# QA-03: branch image 404 and fallback

Status: source/configuration fixes implemented; **not deployed to beta**. Exact reproduction of the reported beta file and recovery from server backups remain unverified. No exact image filename, authenticated demo access, or server access was available. A question requesting the failing URL is pending.

## Trace and findings

1. Branch metadata stores `logoUrl`, `cafePhotoUrl`, `coverPhotos`, and `highlightPhotos`. `GET /api/v1/branches` returns that metadata. The owner header reads the primary branch's `metadata.logoUrl` and both Café and Stays use `CafeOwnerTopBar`. The Business Profile editor uses the branch metadata in its logo/photo slots.
2. `POST /api/v1/branches/upload-media` is restricted to `settings:manage`. `BranchesService.uploadMedia` writes branch media under `process.cwd()/uploads/branches/<new UUID>.<extension>` and returns `/uploads/branches/<filename>`. Saving the editor publishes the returned URL into branch metadata. Each upload already gets a different filename, so replacing an image changes the browser/cache URL.
3. `apps/api/Dockerfile` sets the runtime working directory to `/app/apps/api`. The actual upload directory is therefore `/app/apps/api/uploads`. **Root Compose mounted its uploads volume at `/app/uploads`; production Compose had no uploads volume.** The writer could therefore save into the container's writable layer, losing files on container replacement while the database retained their paths. These are confirmed configuration defects, but the precise cause of the specific beta file's 404 cannot be established without its path and server inspection.
4. The API's existing `/uploads/*` route searches the working-directory upload root and the repository-root legacy upload directory. Public branch images do not need the bearer requirement used for hotel media. Unsafe paths are rejected; missing files return 404.
5. The frontend proxy's generic image/static regex could also intercept uploads. QA-01 already prepared `location ^~ /uploads/` so branch image requests reach the API. That prepared configuration must be deployed too. It passed the QA-01 local two-proxy image-routing integration test.
6. The owner header rendered a raw image with no failure fallback. The profile logo/highlights likewise lacked a shared failure policy. A broken saved URL could be requested again as owner views remounted. A failed URL should remain in saved data until replaced/recovered, rather than silently overwriting the branch record with a placeholder URL.

## Changes

- Root Compose now mounts the existing `uploads_data` volume at the actual `/app/apps/api/uploads` writer path.
- Production Compose adds persistent `api_uploads` at the same path.
- Added `BranchImage` for saved branch image slots. It uses the existing shared image URL resolver, renders the existing image/brand icon inline when the URL is empty or fails, preserves the caller's image dimensions, and unmounts the failed `<img>`. It never swaps to another fallback image URL, so a placeholder cannot generate a retry loop.
- A bounded cache remembers up to 100 failed URLs across owner-page navigation. A new replacement URL gets fresh image state immediately. Full page reload clears that cache; after recovering the original file at the same path, reload the page to retry it.
- Applied the component to the shared Café/Stays owner header, Business Profile logo/photo/highlight slots, and the legacy storefront cover slot. Existing image upload/validation, staff permission checks, metadata saves, and Café Photo versus logo semantics are preserved.
- QA-02's preview initializer crash was fixed alongside this work; see `qa02-business-profile-uuid.md`. It must be deployed for the Business Profile editor to render in the original unsupported environment.

## Checks completed

| Check | Result |
| --- | --- |
| Local saved branch records and files | Read-only audit inspected 9 branches and 28 unique saved branch-image paths; all 28 were present in the API's supported local upload roots. This says nothing about beta storage |
| Frontend render/logic regression checks | 23 passed: missing/empty inline placeholder, valid/replacement source and sizing, brand fallback without network image, bounded failure cache, no repeat attempt on ten page remount decisions, existing metadata/preview logic, Café/Stays preview without Crypto |
| API tests | 12 passed, including actual PNG file writes into temporary working-directory uploads, two distinct replacement URLs, metadata save/reread for Café and Stays fixture repositories, wrong-business denial, and existing Café photo/highlight/permission validation |
| Compose configuration | Root config passed; production config passed with dummy image/password variables and env-file resolution disabled. No containers started |
| Changed JSX syntax | All five affected JSX files passed TypeScript syntax transpilation |
| API TypeScript check | Passed |
| Production frontend build after these changes | Not run; required escalation/review capacity unavailable. Source/render checks are not a production build |
| Browser placeholder/error-event/no-loop checks | Unverified; the attempted Chrome run for the related QA-02 regression was rejected by automatic approval review because workspace credits were exhausted |
| Exact beta 404 / original-file recovery / demo replacement and reload | Unverified: exact filename, server access, and authorized demo sessions unavailable |
| HTTPS live owner verification | Unverified pending QA-01 deployment |

The new storage tests use real file writes plus fixture repositories, not PostgreSQL or a live HTTP API. Server-render checks validate rendered markup but do not fire a browser image error/load event. No original production file was recovered, no live branch was edited, and no beta deployment was changed.

## Apply safely on the server

**Do not recreate the current API container before backing up its writable-layer uploads.** A new mount can hide those files; a replacement container can discard them permanently. Preserve database URLs while recovering the matching original files.

1. Identify the actual running API container, Compose project, active upload volume(s), API process working directory, and the exact failing image URL. Inspect the saved branch metadata and API response. Compare its filename against `/app/apps/api/uploads/branches`, legacy `/app/uploads/branches`, any existing upload volume, and backups. Do not substitute an unrelated image merely because its filename exists locally.
2. Before rollout, copy both current and legacy upload directories into a timestamped host backup outside the container. Confirm files/counts and verify the required image is readable. For example, after identifying the container and creating the backup directory, use `docker cp <container>:/app/apps/api/uploads/. <backup>/runtime/` and, when present, `docker cp <container>:/app/uploads/. <backup>/legacy/`.
3. Populate the persistent uploads volume from those backups, preserving relative directories, file content and ownership writable/readable by the API's `node` user. Compare conflicting filenames rather than blindly overwriting files. Keep the backup until after rollout and verification. Use the same Compose project so existing named volumes are retained; do not run `down -v`.
4. Deploy the updated volume mapping, shared image component, QA-02 fix and QA-01 upload-proxy route. Test/reload Nginx and restart/recreate only after uploads are preserved. Verify the failing path through the API directly and through the owner origin, with the correct content type and image bytes.
5. If the original filename is absent from all authorized backups, leave the saved URL intact and let `BranchImage` display the standard placeholder. Authorized staff can use the existing Business Profile photo/logo field to upload a replacement and save. Do not invent or guess the original file.
6. For each demo account, check a valid saved image, a nonexistent saved image, ten rerenders/navigation changes without a fallback loop, a replacement upload, save/reload, and the header/profile slots. Confirm a new URL is saved, a recovered same-path image works after reload, another business cannot modify that branch, and a container restart still serves the replacement. Use HTTPS after QA-01 is applied and keep passwords/tokens out of evidence.

## Files changed

- `docker-compose.yml`
- `deploy/compose.production.yml`
- `frontend/src/shared/components/BranchImage.jsx`
- `frontend/src/shared/utils/branchImageFailures.js`
- `frontend/src/shared/utils/branchImageFailures.test.js`
- `frontend/src/shared/components/layout/CafeOwnerTopBar.jsx`
- `frontend/src/modules/settings/pages/HeyLanePageEditor.jsx`
- `frontend/src/modules/settings/components/StorefrontAppPreview.jsx`
- `frontend/scripts/qa/profile-image-render.test.mjs`
- `apps/api/src/modules/branches/branch-upload-storage.spec.ts`
- `apps/api/scripts/audit-branch-images.ts`
- This report.

QA-02's separate files and checks are listed in its report. All pre-existing workspace edits were retained.

## Repeat checks

```powershell
node --test --test-isolation=none frontend/scripts/qa/profile-image-render.test.mjs frontend/src/shared/utils/branchImageFailures.test.js frontend/src/modules/settings/utils/branchProfilePatch.test.js frontend/src/modules/settings/utils/mobilePreviewBridge.test.js
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/branches/branch-upload-storage.spec.ts src/modules/branches/cafe-photo.spec.ts src/modules/branches/branches-highlights.spec.ts
npm run typecheck --workspace=@logisaar/api
```

From `apps/api`, run the aggregate-only local database/file audit with `node ../../node_modules/ts-node/dist/bin.js scripts/audit-branch-images.ts`. It refuses non-local database hosts and makes no writes.
