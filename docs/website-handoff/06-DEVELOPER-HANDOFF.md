# Developer handoff

## Deliverable status

Design direction: approved Concept 04, standardised to off-white. This package supplies the vector interpretation and implementation specification. Production feature availability, business destinations, cities, policies and form wiring need owner/CTO confirmation. A handoff validation pass is not a completed website QA pass.

## Suggested project placement

| Handoff source | Website/project destination |
| --- | --- |
| `assets/` | Website `public/assets/` with paths preserved |
| `content/pages.json` | Content/data layer; render as semantic HTML |
| `content/forms.json` | Form configuration plus server-side validation |
| `design/tokens.css` | Shared global stylesheet imported once |
| `components/` | Adapt into existing component architecture |
| `seo/` | Framework metadata, schema, robots and sitemap layer |
| `config/launch-config.json` | Validated build/runtime public configuration; no secrets |
| `docs/` | Versioned developer documentation |

Keep source masters separate from production copies. Retain hashes of unchanged approved brand files. Do not ship `references/`, generator fonts or the offline gallery as publicly indexed website routes.

## Framework and dependencies

Preserve the real product/marketing repository when it exists. For a new marketing site, a supported server/static-rendering React framework is appropriate; Next.js is a proposed implementation, not a requirement to migrate the app. Select compatible versions at development time, use the project's package manager and commit its lockfile. This package does not pin an unverified framework release.

The supplied React examples are dependency-light. Adapt router links and image handling to the project. Keep `picture` art direction, correct ratios and accessible semantics. The browser needs no image-generation runtime, Python, Inkscape or animation library to render the SVGs. Python/fontTools and optionally Inkscape are source-generation dependencies only. Outline fonts are not webfonts.

## Data and content contract

The canonical copy is `content/pages.json`; `02-PAGE-CONTENT.md` is its review rendering. Page keys, section anchors and internal links must stay synchronised. Do not hardcode a different copy version in 14 route files. `asset-map.json` maps each route to an actual supplied illustration pair.

The homepage count of six industries is derived from `business_types`. The setup-stage count is a proposed explanatory flow; align it with the real product before publication. Feature examples are not proof of backend availability. Confirm claims such as branch management, barcode search and expiry tracking with the CTO.

## Forms and backend integration

The handoff specifies an enquiry contract; it does not provide a backend URL. Agree the actual route with the product team. Example payload:

```json
{
  "full_name": "visitor input",
  "business_name": "visitor input",
  "email": "visitor input",
  "phone": "optional visitor input",
  "business_type": "grocery-kirana",
  "city": "visitor input",
  "locations": "1",
  "message": "optional visitor input",
  "intent": "demo",
  "contact_consent": true,
  "consent_copy_version": "website-v1.0"
}
```

Accept only documented fields. Validate lengths, email, allowed business types and consent server-side; cap free text. Normalise optional phone numbers without inventing a country code. Use safe storage, rate limits and appropriate anti-abuse/CSRF controls. Keep API keys and mail credentials server-side. If an email integration is used, store and retry requests reliably rather than losing a submitted lead on provider timeout.

Map responses explicitly: accepted → confirmation; validation → field errors; rate limit → retry guidance; server/offline error → preserve entries and retry. An optimistic animation is not a successful enquiry. Test a real end-to-end submission to the authorised destination during integration; no outbound test is performed by this handoff.

## Signup and login

Use the actual existing application's identity flow. `business_signup_url` and `business_login_url` are null because no destination has been verified. Get started falls back to `/book-demo?intent=onboarding` until one is supplied. The previous signup design is conceptual: do not collect passwords in a marketing lead form, make a second user database or email password fields. Hide the login action when unconfigured. A genuine account-created state belongs to the actual identity backend.

## Availability and app distribution

Only `verified=true`, `status=live` cities appear under Currently available. Planned locations stay out of that list. Empty list uses the interest fallback. No automatic geographical claims or fake map pins. Official iOS/Android URLs remain null until provided. Do not show store badges with dead or generic destinations.

## Analytics and conversions

Choose the provider after the owner confirms collection/consent requirements for the services used. Suggested non-PII events:

| Event | Trigger | Allowed context |
| --- | --- | --- |
| `cta_get_started` | Click main onboarding action | page path, placement |
| `cta_book_demo` | Click demo action | page path, placement |
| `industry_open` | Open industry page | industry slug |
| `inbox_explore` | Open customer-inbox page | source page |
| `demo_submit_success` | Backend confirms acceptance | intent, industry slug |
| `city_interest_open` | Open city-interest form | source page |

Do not include email, phone, names, full form text, passwords or patient information. Do not fire successful conversions on a button click alone. Avoid adding session replay or advertising tags without an explicit owner decision.

## Performance targets

Initial production budgets: one hero variant per viewport; critical page images ideally under 350 KB compressed in total; route JavaScript ideally under 150 KB gzip excluding any separately hosted product app. These are project targets, not measured results or guaranteed thresholds. Review the asset inventory and actual build output; do not preload the whole library.

Target good field Core Web Vitals where measurable: LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 at the 75th percentile. Initial lab testing approximates these conditions; INP is a field metric. Document real lab and field observations separately.

## Review and acceptance

Owner: visual identity, copy, actual city list, policies and factual claims. CTO: feature accuracy, application URLs, backend, security, performance, technical quality and deployment. Developer: complete implementation and evidence from the checklist. Record the final approved version in Git and the change log.
