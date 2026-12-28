# Phase 3b summary

Antigravity's 28 pages were committed as received (`phase-3b: antigravity pages (unreviewed)`). Fixes are in `phase-3b-fixes`, tagged `phase-3b-done`.

## Fixes applied (REVIEW.md 1–4)
- **TODO strings:** the 9 TODO strings that were inside rendered text are now code comments. The visible text is neutral ("Contact details will be published before launch"). The new `scripts/check-rendered.mjs` runs as `postbuild` and fails the build if "TODO" appears in the exported output.
- **Unsupported claims:**
  - Pricing: "no surprise add-on fees", "zero hidden transaction commissions" and "unlimited" are gone.
  - "per business location" is now "per business" on pricing and business-terms.
  - The four phone-number-privacy claims are removed (pharmacies, lane-maps, platform; the customer home line stays).
  - Riders: "0% cut / retain the full fare" is replaced with the approved wording, and "direct earnings" no longer implies income.
- **Leaked brief and hype words:** safety, inventory, rewards, accommodation and riders lines are fixed as listed.
- **Privacy pages:** they match the code. Both forms have an optional phone field, there is no analytics, cookie or localStorage code, and the privacy text says so.
- **Blocks.tsx:** the diff against the 3a commit is the Rides import and registry line only.
- **Other fixes found in the QA pass:**
  - Canonical URLs were missing on every page, including 3a. They are now set on both homes and both catch-all routes.
  - `/heylane-chat/` title now matches the sitemap.
  - "Hi!" in the customer chat sample is now "Hi,".
  - The terms pages no longer use the words "guarantee" or "guaranteed" (even in negation).

## SafetyPhoneDemo vs stageshow
- **Poster:** the `poster` label is at 3.0s, with the sheet open and the toast shown.
- **Compact variant:** added at 358×600 (below 560px).
- **Coming soon:** now shown in-frame in two places, plus the aria label.
- **Pause rules and cap:** handled by `Stage`, which pauses out of view and on hover, and `scheduler.ts` caps running demos at 2.
- **Copy tightened:**
  - Fake plate and OTP replaced with "Sample plate" and "Sample ride".
  - "Alert emergency services" became "Alert your trusted contacts", since SOS is planned.
  - Text below 12px raised to 12px.
- **Not done:** I did not redesign the compact layout separately. It reuses the fluid layout at 358 wide.

## QA results (both builds, 40 pages, script: `pnpm qa:phase3b`)
- All 40 pages return 200, with no console or page errors.
- Exactly one h1 on every page, and every page has a canonical.
- Title and description match `reference/sitemap.csv` on 40 of 40.
- **H1 mismatch on both homepages:** this is intentional. The sitemap holds the old site's H1. The approved mock H1s ("Your city remembers you", "First visit. Fifth visit. Fiftieth.") stay.
- No horizontal scroll at 360 or 390.
- **Link crawl:** 33 unique internal and cross-site links, 0 broken.
- **Banned-word grep** (`seamless|effortless|unlock|unlimited|guarantee|best|!`): 0, apart from the approved "Best value" Pro label. **TODO** in rendered text: 0.
- **Demos:** at most 1 running at once (limit 2).
- **Rides block:** renders correctly on `/rides/` and on the business `/partners/riders/`.
- **Posters:** 80 files at 1440 and 390 in `posters/` (reduced motion, so every demo shows its poster frame).
- **Business export path:** it still lives under `/business/`. The QA server treats that folder as the root. Splitting `out/customer` and `out/business` is a later phase.
- **Not checked:** I did not check in-page `#anchor` targets.

## Owner TODO list (all pages)
1. Legal review and effective date for the privacy and terms pages, customer and business.
2. Operator legal name, registered office and jurisdiction.
3. Governing law and dispute-resolution wording.
4. Support and privacy contact email, phone, address and social handles. The pages currently say "Contact details will be published before launch".
5. Tax treatment, GST invoicing, payment schedules and renewal terms.
6. Multi-location rules for plans (pricing now says "per business").
7. Monthly driver partner fee and billing cadence (no number shown).
8. Approve the "Your earnings" H1 on `/partners/riders/` (from the sitemap; check it does not imply guaranteed income).
9. Approve the "Get early access" and "Be one of the first businesses on the lane" hooks, plus the form confirmation and error wording.
10. App-store links.
11. The about page's founder story and team, if wanted.
12. Owner-at-work photos for industry tabs, if wanted.
13. The approval date of the approved text (types.ts).
14. Approve the copy for the phase-2.5 customer chat section.
15. Bill limits after year 1 (draft: 1,000 bills included; billing is free with no limit in year 1). The site says nothing about bill counts until this is final.
