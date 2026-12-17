# QA-02: Business Profile UUID crash

The shared `MobileBusinessAppPreview` mounted by `/settings/business` called `crypto.randomUUID()` unconditionally from its state initializer (original line 15). The Café and Stays routes both use `HeyLanePageEditor` → `StorefrontAppPreview` → `MobileBusinessAppPreview`, so the same initializer crashes both accounts after the HTML request succeeds.

The value is only a preview iframe **instance correlation string**. The owner posts it in same-origin preview messages; `main_owner_preview.dart` reads it as `String?` and echoes it in responses. It is not a persisted category/business ID, an API UUID, an idempotency key, an authentication secret, or an authorization boundary. Origin and iframe-window checks already validate the message sender.

Changed the initializer to React 18's `useId()`. It is stable for the mounted component across re-renders, supports the preview's string comparison, and needs neither a secure context nor a Crypto API. No suitable shared UI ID helper was found; there is no reason to introduce random-number or UUID generation for this UI-only value. The existing API identifiers are untouched.

## Evidence and checks

- A controlled render of the original checked-in component, with `crypto` present but `randomUUID` unavailable, reproduced `TypeError: crypto.randomUUID is not a function` for CAFE and HOTEL. The stack enters React's lazy state initializer. This was a server-side React reproduction, **not a Chrome console capture**.
- The updated actual preview component rendered successfully for both categories with the **entire Crypto API absent**, using React's server renderer. That check is part of the 23 frontend checks recorded in the QA-03 report.
- JSX syntax transpilation passed for the changed component.
- The prepared browser harness uses the actual `/settings/business` editor and preview with dummy account/API fixtures. It disables `randomUUID`, exercises heading/saved fields, edits and saves a tagline, reloads it, checks preview instance stability, and supports a local HTTPS fixture. **It was not executed:** automatic approval review rejected the Chrome run because the workspace was out of credits. This was an approval-review failure, not a safety decision.
- Live Café/Stays rendering, saved-profile edits, Chrome console, and HTTPS verification remain unverified. QA-01's remote TLS setup also remains unapplied without deployment access.
- A production frontend build after this change could not be run under the same escalation restriction. JSX and server-render checks do not replace a build/browser test.

Files:

- `frontend/src/modules/settings/components/MobileBusinessAppPreview.jsx`
- `frontend/scripts/qa/qa02-business-profile-fixture.jsx`
- `frontend/scripts/qa/qa02-business-profile-browser.mjs`
- `frontend/scripts/qa/profile-image-render.test.mjs` (also verifies QA-03 placeholders)
- This report.

After review capacity is restored, run from the repository root:

```powershell
node frontend/scripts/qa/qa02-business-profile-browser.mjs
node frontend/scripts/qa/qa02-business-profile-browser.mjs --https
npm --prefix frontend run build
```

The HTTPS fixture requires the disposable certificate/key under `tmp/qa01-nginx-test`, as used by the QA-01 local Nginx harness. Only that test certificate's public-key fingerprint is pinned in the isolated local Chrome run; this cannot prove a beta certificate is valid. The real beta HTTPS/browser checks must be run separately without certificate bypasses, with authorized demo credentials, after QA-01 is deployed. The fixture saves to local storage through an adapter and is not a live backend save test.
