# Web issues and ambiguities not to copy

1. The repository contains transpiled JavaScript artifacts (`React.createElement`, `_optionalChain`) as source, making maintenance and exact original copy recovery difficult.
2. The React API client calls the legacy Express backend, while the requested mobile source is NestJS; feature parity does not exist.
3. No `openapi.json` or requested `docs/parity/PARITY.md` is present.
4. Customer dashboard fetches `/admin/ads`; a customer application should not depend on an admin realm route.
5. Access tokens are persisted in localStorage. Native must keep access tokens in memory and refresh tokens in secure storage.
6. Check-in may make a second loyalty-approval request after the check-in succeeds. A failure can leave a partially completed workflow; NestJS should make this atomic.
7. Customer notifications use aggressive 20-second polling plus web push. Native should use FCM and refresh on demand/resume.
8. Loyalty history polls every 60 seconds regardless of changes. Native should respond to push/realtime events and lifecycle revalidation.
9. Nearby distance and eligibility can be confused: client distance is display-only; server must enforce geofence rules.
10. Several pages infer reward/coupon presentation from mixed status/date fields. The Nest contract needs canonical status enums and server eligibility.
11. Date handling mixes browser-local formatting and UTC windows. Mobile must parse UTC explicitly and display in Asia/Kolkata.
12. Dashboard files are very large and combine networking, domain calculations, presentation and modal flows. Flutter features must separate repository/domain/presentation layers.
13. Error handling is inconsistent: some consumers inspect `err.response.data`, although the Axios interceptor already returns an unwrapped payload.
14. Account deletion uses phone text matching as the primary confirmation UX. Production deletion should additionally require recent authentication and server confirmation.
15. Web avatar validation caps at 2 MiB while backend environment defaults mention larger upload limits. The API contract should define one limit and accepted MIME types.
16. Notification payloads do not have a typed, versioned click-target schema.
17. The older Express API test report has low effective coverage; customer integration behavior is not proven against NestJS.

## Open questions

- What are the official dev, staging and production API/domain names?
- Which login methods are required for Release 1 if Nest migration is sequenced incrementally?
- Is Google Maps licensing/key management approved, or should `flutter_map` be used? Recommendation: `flutter_map` until a Google Maps product requirement exists, because it avoids vendor keys/cost and mirrors the web's map model.
- Are redemption codes static, expiring, or single-use rotating codes? Offline display security depends on this.
- What is the canonical pagination strategy: cursor or page/limit?
- Which app-link web domain will host `/.well-known/assetlinks.json`?
- What retention and encryption requirements apply to cached reward/coupon codes?
