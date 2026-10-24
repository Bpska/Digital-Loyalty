# Testing and launch checklist

Use this on the actual implementation. Package-generation tests are recorded separately in `validation/` and do not prove that a website/backend is deployed or working.

## Before development

- [ ] Owner approves the off-white vector interpretation, mobile simplification and page copy.
- [ ] CTO checks public feature claims against enabled capabilities.
- [ ] Confirm cities or approve the honest empty-state treatment.
- [ ] Confirm login/signup destinations and a real form endpoint.
- [ ] Provide approved Privacy/Terms and legal/privacy contact details.
- [ ] Decide app-store links, font source and analytics services.

## Asset and layout checks

- [ ] All normal page/header/footer canvases are #FAF8F2; no leftover white component defaults.
- [ ] Cards, raised panels, emerald bands and pale-green sections use the exact shared tokens.
- [ ] Brand paths match the approved original; no recreated font wordmark, stretch or cropped clear space.
- [ ] Desktop/mobile illustration sources switch correctly and both are not downloaded unnecessarily.
- [ ] No image clipping or horizontal scroll at 320, 390, 768, 1024, 1440 and 1920 px.
- [ ] Main copy remains readable at 200% zoom; check 400% reflow on a desktop viewport.
- [ ] Product previews are labelled synthetic examples, not falsely presented as live dashboards.
- [ ] Each industry page visibly uses the right title, features, hero and links.
- [ ] Grocery appears as a first-class industry throughout the navigation/content.
- [ ] Customer app → business inbox messaging is clearly explained on Home and Inbox.

## Functional checks

- [ ] Every primary/secondary CTA reaches a working intended destination.
- [ ] Get started uses verified signup or the documented guided-demo fallback.
- [ ] Unconfigured login/store links are omitted; no href=# placeholder actions.
- [ ] Real demo acceptance reaches the intended backend/authorised lead destination.
- [ ] Test required field, invalid email, optional phone, long text, invalid type and consent errors.
- [ ] Test slow network, offline, server error, rate limit, duplicate submit and retry.
- [ ] Success is shown only after backend acceptance; user input remains after failure.
- [ ] `?intent=city-interest` and `?intent=onboarding` preselect the right context and canonicalise to Book Demo.
- [ ] Availability shows only verified live cities; planned/unverified/empty cases tested.
- [ ] Unknown URLs return 404; breadcrumbs/back/home navigation work.

## Accessibility checks

- [ ] Complete a keyboard-only visit, mobile menu, FAQ and form submission.
- [ ] Focus is visible, correctly ordered, not trapped except in an intentional modal, and restored on close.
- [ ] Skip link and landmarks work; headings follow a meaningful hierarchy.
- [ ] Inputs have visible programmatic labels; required/error states are announced.
- [ ] Menu/accordion name, role and expanded state are correct.
- [ ] Normal text contrast ≥4.5:1; large text ≥3:1; meaningful controls/graphics meet applicable contrast requirements.
- [ ] Interaction targets follow the 44 px design standard.
- [ ] Decorative art has empty alt; meaningful images have useful descriptions.
- [ ] Test reduced motion, text-spacing overrides and a screen reader on representative pages.

## SEO checks

- [ ] Fetch each route's initial HTML: title, description, canonical, H1 and meaningful main copy are present.
- [ ] Metadata matches the route registry and describes visible content.
- [ ] Production has no accidental global noindex; auth/confirmation routes have appropriate noindex.
- [ ] Canonical protocol/host/slash redirects preserve paths and avoid chains.
- [ ] Public canonical pages are crawlable; no relevant accidental robots blocks.
- [ ] Sitemap contains only published indexable canonicals and real approved policy pages.
- [ ] No placeholder city pages, fake review schema, invented offers or unsupported SearchAction.
- [ ] Breadcrumbs match JSON-LD; validate applicable graphs and inspect generated HTML.
- [ ] PNG Open Graph image resolves with correct headers/dimensions; test actual social previews.
- [ ] No duplicate description/title patterns caused by using the industry template incorrectly.
- [ ] No untranslated/missing content represented with hreflang.

## Performance checks

- [ ] Test a mobile network/device profile using the actual production build.
- [ ] Visible hero is not lazy; lower art is deferred where useful.
- [ ] Image/font space is reserved; no noticeable layout shift.
- [ ] No duplicate framework bundles, all-assets preload, unnecessary animation package or blocking logo splash.
- [ ] Review route JS and image budgets; record measured results rather than invented scores.
- [ ] Target good LCP/CLS in lab; monitor real LCP/INP/CLS after enough field data exists.

## Security and privacy checks

- [ ] Secrets stay server-side; public config contains only intended public data.
- [ ] Server validates enquiries and handles abuse; logging excludes sensitive form content.
- [ ] Marketing site never collects passwords except through the verified identity service.
- [ ] Actual Privacy/Terms match the entity, data flows, providers and retention process.
- [ ] Analytics consent behaviour matches the actual services and reviewed policy requirements.
- [ ] HTTPS, dependency checks and appropriate hosting security headers reviewed by the CTO.

## Deployment and monitoring

1. Build and inspect on a protected staging environment with noindex.
2. Obtain owner/CTO acceptance of the concrete staging build and unresolved-input list.
3. Verify domain DNS/HTTPS and final environment configuration.
4. Deploy the reviewed commit; confirm index rules for production and protection for staging.
5. Run smoke tests on Home, one page per industry, Inbox, Demo, signup/login destination and policies.
6. Verify Search Console ownership and submit the final sitemap.
7. Record deployment version, rollback method and responsible owner.
8. Review enquiry delivery, errors and indexing soon after launch, then review field performance and conversions with sufficient traffic.

## Rollback criteria

Broken forms, incorrect account destinations, exposed secrets, misleading live-city claims, inaccessible primary actions or site-wide noindex/indexing mistakes require prompt correction or rollback. Cosmetic refinements can be scheduled once core behaviour is sound.
