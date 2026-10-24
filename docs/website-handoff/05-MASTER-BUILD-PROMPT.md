# Master prompt — build the HeyLane Business website

Copy everything below into the coding assistant in the actual website repository. Supply this complete handoff folder alongside it.

---

Build the HeyLane Business marketing website using the supplied handoff. First inspect the repository, its instructions, current framework, routing, styles and real product integrations. Implement directly in a development branch and complete appropriate checks. Preserve an existing supported architecture. If this is a fresh marketing-only repository, use a supported Next.js/TypeScript release with static or server-rendered marketing content. Select compatible dependency versions at implementation time and lock them. Do not rebuild the business application or invent backend capabilities.

## Product and audience

HeyLane connects the tools behind local businesses with their customers. The default website audience is business owners. Customers primarily use the separate HeyLane app. Explain the offer immediately: billing, stock, daily operations, loyalty and customer conversations in one platform.

Six business types: Grocery & Kirana, Retail, Restaurants, Hotels, Pharmacies, Clinics. Grocery is a distinct industry, not a footnote under retail. Direct in-app messaging is a core differentiator: customers message through HeyLane; business teams reply in the HeyLane business inbox without switching to WhatsApp. Do not imply integration with WhatsApp, free unlimited messaging, AI replies or automated notifications unless separately verified.

## Source of truth

Read these files before coding:

1. `README.md` and `docs/00-START-HERE.md`.
2. `design/tokens.json`, `design/tokens.css` and `docs/01-DESIGN-SYSTEM.md`.
3. `content/pages.json`, `content/forms.json` and `docs/02-PAGE-CONTENT.md`.
4. `asset-map.json`, `asset-inventory.json` and `docs/04-ASSET-MAP.md`.
5. `seo/page-metadata.json`, schema examples and `docs/03-SEO-SPECIFICATIONS.md`.
6. `config/launch-config.json`, `docs/08-OPEN-DECISIONS.md` and `docs/10-VECTOR-ASSET-NOTES.md`.
7. `docs/06-DEVELOPER-HANDOFF.md` and `docs/07-TESTING-LAUNCH-CHECKLIST.md`.

The earlier PNG references show layout intent only. Final tokens, copy and actual SVGs override their colour inconsistencies, generated spelling and invented UI detail. Do not invent new testimonials, client logos, user counts, prices, savings, certifications, addresses or current cities. Check public feature claims with the CTO before production publication.

## Visual requirements

- Every normal page canvas, header and footer uses off-white `#FAF8F2`. Never alternate pure-white and off-white pages or introduce default white cards.
- Shared card surface `#F3F0E8`, raised warm panel `#FDFBF6`, pale emerald `#E7F1E9`, primary emerald `#007F5F`, text `#172820`. Use tokens throughout.
- Use the approved HeyLane SVG wordmark. Do not recreate it with font text. Use the supplied small symbol where the minimum wordmark width cannot fit.
- Preserve the Concept 04 story: cream architectural businesses connected by an emerald lane. Use the real supplied desktop/mobile vectors, not raster page screenshots or an automatically traced image.
- One substantial architectural illustration per page. Below it, prefer useful text, small UI examples and line icons. Avoid adding every asset or repeating storefront scenes in each section.
- Use the typography, spacing, grids, radii, focus and control dimensions in the design spec.
- Use Inter if the repository has an official licensed installation; otherwise the supplied system stack is acceptable. Do not treat the outlined SVG-signage font as the site font.

## Pages and routing

Implement these 14 page destinations, allowing Get started to follow the verified app/signup integration described below:

| Route | Main purpose |
| --- | --- |
| `/` | Explain the offer and lead to industry, signup or demo |
| `/platform` | Six core tools with meaningful section anchors |
| `/platform/customer-inbox` | Business inbox ↔ customer app messaging |
| `/industries` | Find the right industry workflow |
| `/industries/grocery-kirana` | Barcode billing, stock, suppliers and repeat customers |
| `/industries/retail` | Checkout, inventory, customer history and rewards |
| `/industries/restaurants` | Tables, kitchen orders and billing |
| `/industries/hotels` | Reservations, front desk, folios and housekeeping |
| `/industries/pharmacies` | Batch stock, expiry, purchases and billing |
| `/industries/clinics` | Administrative patient details, visits and billing |
| `/about` | Purpose and the business/customer connection |
| `/customer-app` | Discovery, participating rewards and direct messages |
| `/book-demo` | Working enquiry form and city-interest entry |
| `/get-started` | Verified signup destination or guided setup fallback |

Also provide actual approved `/privacy` and `/terms` content, real 404 handling, and noindex success states where used. Do not fabricate policy text from missing company information. Login belongs to the verified application destination; do not create a disconnected marketing-site password database. Footer Platform links can point to `/platform#billing`, `#inventory`, `#loyalty` and the customer-inbox route; they do not require four thin duplicate pages.

## Homepage sequence

1. Off-white navigation with Platform, Industries, Customer app, Company; verified Log in where available; Get started.
2. Hero: “Run your business. Keep customers close.” Supporting explanation and strong CTA. One connected high street featuring grocery and a small inbox illustration.
3. Fact strip: one connected workspace, six business types, three setup stages. These are descriptive counts, not success metrics; update them if the actual supported list or flow changes.
4. Six plain-language core feature cards from `content/pages.json`.
5. Direct customer-messaging spotlight, clearly showing customer app and business inbox sides.
6. Billing-to-loyalty section: serve customers today and encourage a return visit.
7. Six industry links; Grocery & Kirana first and gently emphasised.
8. Availability section with verified live cities or honest empty-state copy.
9. Three proposed setup stages, aligned with the real app/onboarding process.
10. Accessible FAQ with actual answers.
11. Simple emerald final CTA and an off-white footer.

Keep it informative and calm. Do not shrink the whole page to match a screenshot's pixel height or add filler to create length.

## Responsive implementation

Build shared components and data-driven pages; do not produce 14 unrelated layouts. Start with 390 px mobile and 1440 px desktop, then check 320, 768, 1024 and 1920 px. Use single columns below 768 px, two-column layouts where content fits, and full navigation/three-column cards from about 1120 px. Adjust if real content requires a different breakpoint.

Use `picture` and the supplied `-mobile.svg` sources. Reserve the correct ratio at each breakpoint. Do not load duplicate desktop/mobile images and hide one. The visible hero is eager/high priority; lower artwork can be lazy. No page-wide screenshot image, unreadable shrunken UI, horizontal overflow or fixed-height copy boxes. Use focused HTML product previews where a desktop table would not fit. Product previews contain synthetic data; label them and align them with actual functionality.

## Forms, signup and city availability

Read `content/forms.json`. Connect the demo form to the verified backend. Use server validation, rate limiting/spam controls, relevant CSRF protection for the chosen architecture and safe secret handling. Preserve entries on error. Show success only after confirmed server acceptance; never use a timeout to fake success. Do not log sensitive form fields or send passwords through email/analytics.

If `business_signup_url` is verified, route Get started to it or provide a short noindex entry that links there. If not, use `/book-demo?intent=onboarding` as a guided setup enquiry. Do not pretend an account was created. Omit Log in until a real login destination is supplied.

`confirmed_cities` starts empty. If it remains empty, show “Bring HeyLane to your city.” with a city-interest link to `/book-demo?intent=city-interest`. When verified live cities are supplied, show them under “Currently available”. Planned cities, draft names and “City 01” must never appear as live. The query intent can preselect the form context; it does not create a new canonical page.

App store badges require verified official URLs. Marketing consent, if later added, must be separate and optional; the enquiry contact acceptance is not blanket marketing permission.

## SEO and metadata

Use `seo/page-metadata.json` as the page metadata registry. Generate unique server-rendered titles/descriptions, absolute canonicals, matching H1s, social tags and the supplied PNG share image. Render main content and internal links in initial HTML. Use canonical `https://heylane.in`, one URL policy and HTTP/www redirects without chains.

Default structured data: Organization/WebSite on Home, WebPage and visible BreadcrumbList where appropriate. Do not invent offers, ratings, reviews, locations or app-store URLs to qualify for rich results. Optional SoftwareApplication data is semantic only until applicable requirements are genuinely met. No FAQPage/QAPage or fake SearchAction by default. Use escaped JSON-LD and validate it.

Generate a production sitemap from actually published indexable canonical routes. Exclude Get started, login, internal success states, draft/empty city pages and query variants. Add real approved policy pages when published. Add accurate lastmod only from genuine significant content changes. Supply robots and protect staging with authentication plus noindex. Do not rely on robots disallow as an indexing-removal or access-control mechanism. See the complete SEO spec for details.

## Accessibility and performance

Target WCAG 2.2 AA: semantic headings and landmarks, skip link, keyboard navigation, visible focus, useful errors, proper names/states for menus/accordions, sufficient text/control contrast and reduced-motion support. Design for at least 44 px interactive targets. Decorative art has empty alt; important text remains HTML. Avoid a blocking logo splash on the marketing website.

Use the budgets in the checklist as targets, then measure the actual site. Minimise client JavaScript and third-party scripts. Reserve image/font layout, serve modern font files if used and avoid embedding all 77 art assets into a page. No analytics event may include enquiry messages, email, phone, passwords or patient data.

## Completion requirements

1. Implement the whole agreed scope; do not stop after the hero or homepage.
2. Run lint/type/build and meaningful tests for routing, forms, availability, metadata and responsive behaviour.
3. Inspect representative desktop/mobile screenshots, including all industry pages and every form state.
4. Provide a protected staging build, an implementation summary, test results and a clear list of unresolved owner/CTO inputs.
5. Do not deploy placeholders, claim working signup without integration or claim launch readiness with missing policies/endpoints.
6. Deliver code in a reviewable pull request with instructions for configuration, testing and deployment.

The acceptance standard is a clear, coherent off-white website that explains the business, makes grocery support and in-app messaging obvious, and gives the visitor a real next step.
