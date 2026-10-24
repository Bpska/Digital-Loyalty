# HeyLane website testing and launch report

Date: 2026-10-16  
Build: local production, Vite static prerender  
Source: HeyLane Website Handoff v1.0

## Automated results

- Production client build: passed.
- Server-render bundle: passed.
- Static generation: 14/14 routes.
- Site validator: 140/140 assertions passed.
- Sitemap: 13 indexable canonical routes; Get Started excluded.
- Route checks: exact title, description, canonical, robots, one H1, visible H1, desktop/mobile hero, initial HTML and JSON-LD.
- Production dependency audit: 0 known vulnerabilities.
- JavaScript: 60.31 KB gzip; target is below 150 KB gzip.
- CSS: 5.23 KB gzip.
- Largest illustration: 55,308 bytes; no illustration exceeds 350 KB.
- Approved brand hash mismatches: 0.
- Public reference screenshots: 0.
- Public generator fonts: 0.
- External third-party scripts: 0.
- Analytics implementations: 0.
- Password inputs: 0.

## Browser render evidence

Chrome headless completed screenshots for Home at 320×800, 390×844, 768×1024, 1024×900, 1440×1000 and 1920×1080. It also rendered 390×844 screenshots for Inbox, Demo and all six industry pages. Files are in `qa/screenshots/`.

The execution environment could create but not visually open these PNGs because its Windows image-view sandbox failed. They require human visual review before acceptance. The captures are render-smoke evidence, not visual approval or physical-device evidence.

## Verified implementation behavior

- Canonical content and route asset maps are consumed from the supplied JSON.
- Desktop/mobile art uses `picture`; the hero is eager/high-priority and lower previews are lazy.
- Grocery is a first-class industry and appears first in canonical industry content.
- Home and Inbox explain customer-app to business-inbox messaging.
- Get Started uses the documented onboarding-demo fallback.
- Login and app-store links are absent while unconfigured.
- Empty city configuration renders the interest fallback.
- Demo success requires an accepted backend response; entries remain after failure.
- Documented form fields, lengths, select values and consent are validated client-side.
- Query intents are limited to `city-interest` and `onboarding`.
- Skip links, landmarks, visible focus tokens, accordion state and labelled fields are implemented.
- Reduced-motion CSS is present.
- Unsupported ratings, offers, FAQ schema, SearchAction and LocalBusiness schema are absent.

## Launch blockers

- Demo endpoint is null; no end-to-end acceptance, validation, rate-limit, offline or retry test can be completed.
- Privacy Policy, Terms, legal entity and privacy contact are not approved.
- CTO feature-claim review is outstanding.
- Signup/login destinations, app-store URLs and live cities are unverified.
- Hosting redirects, HTTPS, security headers and real 404 status require the deployment platform.
- Protected staging, Search Console and production monitoring are unavailable.

## Manual checks still required

- Owner visual/copy approval.
- Visual inspection of all screenshots and intermediate-width collision checks.
- Keyboard-only and screen-reader sessions.
- 200% zoom and 400% reflow checks.
- Physical-device checks and slow-network testing.
- Measured LCP/CLS lab test and later field LCP/INP/CLS.
- Real form success, validation, rate-limit, provider-timeout and duplicate-submit testing after backend integration.

The site must not be marked launch-ready until all launch blockers are resolved and the manual checklist is signed off.
