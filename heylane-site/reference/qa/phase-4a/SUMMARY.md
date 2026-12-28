# Phase 4a summary

Tagged `phase-4a-done`. Build both sites with `pnpm build:sites` (outputs `out/customer` and `out/business`). Check them with `pnpm qa:phase4a`.

## 1. Phase 3b follow-up (FOLLOWUP.md A–C)
- **A. Bill limits:**
  - `docs/01-PRODUCT.md` now records the owner note and the `TODO(owner)`.
  - The sentence "They don't limit how many bills you raise" is gone from `pricing.ts`. The pricing card title "Plan capacity vs billing limits" is now "Plan capacity".
  - A grep of the exported HTML for "unlimited", "1,000 bills" and "bill limit" finds 0 hits. The remaining 1,000s are loyalty-customer capacities.
- **B. Demo props:**
  - `content/demo-places.ts` holds the name, category, photo, first message and Lane Vibes lines for each of the 7 categories.
  - `chat-phone` and `vibes-phone` take `slug`, and all 7 `/discover/*` pages pass theirs. Restaurants now shows "Example Restaurant", the restaurants photo and "table for four".
  - Clinics and pharmacies ask only about slots and opening hours, with no pass line and no medical content.
  - Other pages that use a chat demo (`/lane-vibes/`, `/bhubaneswar/`) keep the café default, which matches their copy.
- **C. Poster collisions:**
  - **Safety:** the toast sits below the ride header, and the route card moved down to make room.
  - **Chat thread:** added one earlier message from the place, so there is no void under the header.
  - **Industry frame:** the photo fills the frame and the card sits in its right third. The photo is scaled 125% and shifted left so the card does not cover faces (checked on cafés, restaurants, salons and clinics). The card is slightly tighter.
  - **Pricing poster:** the billing toast has its own taller slot, so both bill rows stay readable.
  - **Industry subheads:** each of the 7 industry pages has its own lead line. The meta descriptions still match the sitemap.
- **Posters:** re-shot in `reference/qa/phase-4a/posters/` for the 21 affected pages, at 1440 and 390.

## 2. SEO
- **Metadata:**
  - `lib/seo.ts` sets title, description, canonical, robots, Open Graph and Twitter for every page.
  - Title and description match `reference/sitemap.csv` on 40 of 40.
  - Homepage meta is in `content/pages/homes.ts`.
- **JSON-LD:** `lib/jsonld.ts` and `components/seo/JsonLd.tsx` emit Organization, WebSite, WebPage and BreadcrumbList on every indexable page. There are no ratings, counts or contact details (checked for rating fields). Noindex pages carry none.
- **sitemap.xml and robots.txt (per site):**
  - Sitemaps list only indexable pages: 15 customer, 18 business. This matches the sitemap.csv `indexing` column, with no fake `lastModified`.
  - **Indexing is closed until launch approval:** pages are noindex and robots.txt is `Disallow: /`.
  - To open it, build with `NEXT_PUBLIC_INDEXING=on`. The sitemap's own noindex pages (privacy, terms, get-app, get-started, book-demo) stay noindex after launch.
- **OG images:**
  - `app/og.png/route.tsx` builds `/og.png` at build time, 1200×630, one per site. It uses the night colour, the approved reverse logo, Bricolage and Geist, and no photos.
  - The font files in `assets/og/` are static TTF instances made from the shipped WOFF2 files, because satori cannot read WOFF2.
  - It is a route handler so the export has a real `.png`. The `opengraph-image` convention emits an extensionless file.

## 3. Split exports
- **Build script:** `scripts/build-sites.mjs` runs `next build` once per site (`NEXT_PUBLIC_SITE_AUDIENCE`) and copies the result to `out/customer` and `out/business`.
- **Routing:**
  - `app/page.tsx` and `app/[...slug]` serve the build's own site at `/`. The business site is served from its own root, with no `/business` prefix.
  - The preview build still serves both under `/business`.
  - The preview-only folders (`/business` and `/dev`) are dropped from the site outputs.
- **Cross-site links and canonicals:** links to the other site are absolute (`https://heylane.com/...`, `https://business.heylane.com/...`). Canonicals, `og:url`, the sitemap and robots all name the site's own domain.
- **Prefetch:** every internal link now goes through `components/ui/Link.tsx`, a plain `<a>`. This replaces `next/link`, so there is no prefetch and no client-side navigation fetching RSC `.txt` payloads that don't survive the split. All navigation is a normal page load, and same-page `#anchors` stay native.
- **Fixed a real anchor bug:** the plan buttons on `/pricing/` pointed at `#founding`, which only exists on the home page. On inner pages they now go to `/book-demo/`.
- **Fixed a crash:** a missing pass line made the pharmacy and clinic chat demos throw. The demo now guards for it.

## 4. Checks (`pnpm qa:phase4a`, both exports served from their own roots)
- Lint, typecheck and `build:sites` pass, and the built output has no TODO text.
- 40 of 40 pages return 200 with no console errors and one h1. Canonical, `og:image` and `og:url` are correct on every page, and robots is noindex on every page.
- JSON-LD parses on every indexable page.
- `og.png` is 1200×630 on both sites. Sitemap and robots match the expected lists.
- **Link crawl:** 1,380 links checked, 84 unique, **0 broken**, including `#anchor` targets.

## Not done or not verified
- **Deploy README, Lighthouse, axe and cross-browser:** these are the rest of Phase 4 (4b).
- **Wiring the form endpoints:** also 4b.
- **`pnpm qa:phase3b`:** it assumes the old `/business` layout and was not updated. Use `qa:phase4a` for the split builds.
- **Real-host serving:** I did not test on a real static host. Local serving mimics one, with each site from its own root.
- **Industry photos:** the 125% crop is shared by all 7. I checked four of them, not every industry or the homepage tabs.

## Owner list
The owner list in `reference/qa/phase-3b/SUMMARY.md` now has item 15: **bill limits after year 1** (draft: 1,000 bills included).

New for the owner:
- Decide when to set `NEXT_PUBLIC_INDEXING=on`.
- Add the Organization contact details and social profiles to the JSON-LD (`TODO(owner)` in `lib/jsonld.ts`).
