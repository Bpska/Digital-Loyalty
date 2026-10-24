# SEO and discoverability specification

Verified against the primary sources listed in `09-SOURCES.md` on 2026-10-16. This is an implementation specification, not a ranking or indexing guarantee.

## Rendering and crawlability

Render each marketing route's main copy, H1, links and metadata in the initial server-generated or statically generated HTML. Reuse the existing project's supported framework where possible. A new marketing-only implementation may use a currently supported Next.js release with TypeScript and server/static rendering; select versions at build time. Do not rely on a client-only app shell for all landing-page content.

Use crawlable `<a href>` links for navigation. Keep menus and FAQs accessible without hiding primary copy from crawlers. The desktop and mobile site share one URL and the same core meaning. Serve real 404 status for unknown routes, not a 200 error page or a redirect to Home.

## Metadata

`page-metadata.json` and `.csv` contain the exact title, description, canonical, H1, index rule and social image for each of the 14 main routes. Keep titles descriptive and unique. Approximately 50–60 title characters and 140–160 description characters are editorial targets only; Google can truncate or rewrite result text and has no promised display length.

- One clear main H1 per page; ordered H2/H3 sections follow the content hierarchy.
- One absolute self-canonical, using `https://heylane.in` and no trailing slash except `/`.
- Set charset UTF-8, viewport and HTML `lang="en-IN"` for accessibility and language semantics.
- Set Open Graph title, description, URL, type=website, site_name=HeyLane, locale=en_IN and the rendered PNG social image with its 1200 × 630 dimensions and descriptive image alt.
- Set the equivalent summary_large_image social card tags. SVG social artwork is the source; use the PNG file for wider share-preview compatibility.
- No meta-keywords tag, fake ratings or hidden city/keyword stuffing.
- Parameter variants such as `?intent=city-interest` canonicalise to `/book-demo`. Do not include parameters or section anchors in the sitemap.

## Structured data

Default: Organization and WebSite on Home, plus a matching WebPage node. Other marketing pages use WebPage and BreadcrumbList that match visible breadcrumbs. Use the examples in `seo/`; populate dynamic page names and canonical URLs correctly. JSON-LD must match visible content.

The Organization uses brand name HeyLane, URL and the approved logo. Add legal name, contact details, address or sameAs only after verification. Do not describe every illustrated shop as a real customer or LocalBusiness. The drawing is a brand metaphor, not a directory of real outlets.

`software-application-optional.json` is an optional semantic description, not a complete Google software-app rich-result implementation. No price, offer, rating or review is fabricated to satisfy a test. Include it only after CTO verification of visible product claims. Do not promise rich results. Default FAQ content uses accessible HTML without FAQPage/QAPage markup. Do not add unsupported SearchAction to a site without genuine search.

Escape `<` as `\u003c` when serialising JSON-LD into HTML. Use the supplied helper. Test applicable markup with Google's Rich Results Test and Schema.org Validator; a valid graph does not guarantee a special search appearance.

## Indexing matrix

| Route/type | Production rule | Sitemap |
| --- | --- | --- |
| Home, Platform, Inbox, Industries, six industries, About, Customer app, Book demo | index, follow once genuine/ready | Include |
| Get started / registration entry | noindex, follow; or redirect to verified app signup | Exclude |
| Product login, authenticated account/workspace | authenticated as appropriate; noindex on public auth entry | Exclude |
| Thank-you and form confirmation states | noindex, follow | Exclude |
| Privacy and Terms | index, follow only after approved actual content exists | Include when ready |
| Draft, empty city routes, internal search/filter result routes | Do not publish thin placeholders; noindex where an internal page must exist | Exclude |
| Unknown route | HTTP 404 with useful recovery links | Exclude |
| Protected staging | Authentication plus noindex header/meta | No public sitemap submission |

`robots.production.txt` is permissive for public content. `robots.staging.txt` is only a supplementary crawl restriction. Robots disallow is not access control, and can prevent crawlers from seeing noindex. Never rely on a Disallow entry alone to remove an indexed page. Do not put a `noindex` directive in robots.txt.

## Sitemap and redirects

Generate `/sitemap.xml` from published, canonical, indexable routes, not the folder tree. The supplied XML is an example list of current marketing routes, not a finished production deployment file. Add approved policy pages and remove disabled routes at build time. Use absolute HTTPS URLs; add lastmod only when it reflects a real significant update. Do not emit arbitrary refreshed dates or priority/changefreq promises.

Choose `https://heylane.in` as canonical. Redirect HTTP and www to it at the hosting layer, preserve paths and relevant query strings, and avoid chains. Normalise trailing slashes consistently. Verify the domain in Search Console and submit the final production sitemap. Check inspected HTML and the Page Indexing report after launch.

## Content and internal linking

- Home links to all six industries, Platform, Inbox, Customer app and Demo.
- Industry overview links to each industry page.
- Each industry page links contextually to relevant Platform anchors, Inbox and Demo.
- Platform modules link to the Inbox page and appropriate industry routes.
- Inbox links to Customer app and Platform.
- Header/footer provide real public destinations; omit unused pricing, careers or resource links.
- Keep industry copy specific: grocery supplier/stock work; retail checkout; restaurant tables/kitchen; hotel reservations/folios; pharmacy batches/expiry; clinic administration.

Review search intent without assuming keyword volume has been researched. Suggested topic targets appear in page titles; no search-volume analysis is claimed. Avoid near-duplicate city or industry doorway pages. Only create city SEO pages when availability is real and unique useful content can be supplied. Do not imply national rollout because the domain is .in.

## Performance and image SEO

Use real SVG sources for architectural art and icons, not full-page screenshot backgrounds. Keep essential content as HTML. Serve only the selected responsive variant. Set width/height or the correct responsive aspect ratio. Do not lazy-load the visible hero. Defer lower-page artwork where appropriate. Supply useful alt for meaningful visuals and empty alt for decorative ones.

Use a self-hosted licensed WOFF2 font with swap or the system stack. Keep client JavaScript limited to actual interactions. Performance budgets in the testing document are engineering targets; actual field behaviour depends on the final site and users.

## Language and city availability

The first release is English (India). Do not add hreflang until real translated pages exist with reciprocal, self-referencing language annotations. Language auto-translation widgets do not replace a planned multilingual route strategy.

No city names are verified in this handoff. The build must use the empty-state copy until the owner supplies a live list. A city-interest enquiry is not evidence that a city is launched.
