# Start here — owner and developer workflow

## 1. Review the visual assets

Open `START-HERE.html`. Switch between desktop and mobile illustration variants. The same off-white canvas is used throughout. Inspect the wordmark against your approved brand master. Review the high street, grocery, retail, restaurant, hotel, pharmacy and clinic illustrations.

The vector interpretation is deliberately cleaner than the original generated imagery. It preserves the cream architecture, emerald lane and industry identities while removing painterly detail. If you want changes to the vector art, make them before the developer builds page compositions.

## 2. Confirm the facts

The business owner supplies live cities, company/legal details and approved policies. The CTO confirms feature availability, product destinations, app links and form endpoints. Record them in `config/launch-config.json`. Do not fill blanks with plausible guesses.

Cities use this shape: `{ "name": "confirmed name", "state": "confirmed state", "verified": true, "status": "live" }`. A planned location never appears under Currently available. No city landing pages are included until there is a real service and useful city-specific content.

## 3. Hand the folder to the developer

Keep one versioned official copy. In the existing private Git repository, use `brand/website-assets/` for source masters, `docs/website-handoff/` for this brief and the website's public asset directory for production copies. Adapt these locations to the existing repository; do not duplicate a whole unrelated application.

Give the developer `docs/05-MASTER-BUILD-PROMPT.md` and the entire asset folder. Start a branch such as `feat/heylane-marketing-site`. The developer owns working code, forms, performance, accessibility and deployment. The owner approves copy and visual identity.

## 4. Build in a reviewable order

1. Tokens, shared header/footer, brand and responsive image components.
2. Homepage at 390 px and 1440 px, then the 320 px edge case.
3. Platform and customer inbox, then six industry pages.
4. About, customer app, demo and the verified onboarding entry.
5. Approved Privacy Policy and Terms, error and success states.
6. Server-rendered metadata, JSON-LD, sitemap, robots, redirects and analytics.

Review completed slices rather than waiting for the entire site to be built.

## 5. Review staging

Use access protection plus noindex on staging. Compare against final tokens and the gallery, not the previous mixed-background images. Test the customer path: understand the offer → find the right industry → explore messaging → request a demo or open verified signup. Also test a city that is not live.

## 6. Launch and monitor

Use `docs/07-TESTING-LAUNCH-CHECKLIST.md`. Confirm forms reach their backend and show success only after confirmation. Verify domain/HTTPS and remove production noindex after approval. Submit the canonical sitemap in Search Console. Review indexing and actual enquiry conversions after launch; do not assume a submitted sitemap guarantees indexing.

## Included versus still to be connected

Included: artwork, design tokens, content, metadata, mapping, component examples and build/test instructions. Still to be supplied by the product team: the real application/API integration, legal facts and approved policies, live-city list, real contact information, app listings and hosting credentials. Credentials never belong in this handoff.
