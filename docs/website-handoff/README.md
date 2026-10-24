# HeyLane website handoff — v1.0.0

The off-white design system, original reusable vectors, canonical website copy and developer specifications for the HeyLane Business marketing website.

**Open `START-HERE.html` first.** It is an offline review document with the asset gallery and a page-by-page asset map. The complete implementation brief is `docs/05-MASTER-BUILD-PROMPT.md`.

## What is authoritative

1. Approved brand vectors in `assets/brand/` preserve the exact final wordmark. Do not retype it.
2. `design/tokens.json` and `design/tokens.css` define the final colours and layout. Every normal page uses `#FAF8F2`.
3. `content/pages.json` defines 14 page records and six core feature explanations. `content/forms.json` defines enquiries and the signup fallback.
4. `asset-map.json` assigns the correct desktop/mobile illustrations and product previews to each route.
5. `seo/page-metadata.json` defines page titles, descriptions, canonicals and indexing. Legal/system routes are specified separately.
6. `config/launch-config.json` holds facts and destinations still awaiting owner/CTO input.

The earlier generated page images in `references/` preserve layout intent. Their mixed backgrounds, generated spelling, fictional UI content and small layout inconsistencies are superseded by the files above.

## Package contents

| Folder | Use |
| --- | --- |
| `assets/brand` | Unchanged approved SVG logo masters |
| `assets/illustrations` | 11 scenes, each with desktop and simpler mobile SVG |
| `assets/icons` | 41 SVG line icons and one external symbol sprite |
| `assets/product-previews` | 13 conceptual SVG software-preview panels |
| `assets/social` | SVG social image plus rendered 1200 × 630 PNG |
| `components` | React/TypeScript examples for brand, art, icons, previews, cities and CTAs |
| `design` | Off-white tokens and shared CSS |
| `content` | Page copy, FAQs, form definitions and legal-content requirements |
| `seo` | Route metadata, schema examples, robots and sitemap specifications |
| `docs` | Design, content, SEO, build, handoff and launch instructions |
| `references` | Earlier design images, for layout reference only |
| `source` | Reproducible asset/content/component generation scripts and outline fonts |
| `validation` | Structural validation, vector bounds and visual proof results |

## Important scope

This is a website handoff and asset system, not a deployed website, authenticated product, backend or guarantee that every proposed feature is enabled in production. The original complex raster illustrations have been redrawn as cleaner editable vector architecture; lighting, texture and fine detail intentionally differ. They are real vector paths and shapes, not PNGs placed inside SVG wrappers.

## Required owner/CTO inputs before launch

- Confirm currently live cities. The supplied list is empty; use the honest city-interest fallback until confirmed.
- Verify the business login/signup destinations and the working demo endpoint.
- Review public feature claims against the actual enabled product.
- Supply the legal entity, privacy contact, approved Privacy Policy and Terms.
- Confirm customer-app store URLs before showing download badges.
- Decide analytics/consent behaviour for the services actually used.

## Suggested sequence

1. Review the off-white assets in the offline gallery, including mobile variants.
2. Complete the owner/CTO inputs in `config/launch-config.json`.
3. Give the full folder to the developer; copy the master build prompt into the coding environment.
4. Build on a development branch and review a protected staging version.
5. Run the testing/launch checklist and deploy only after working forms and legal content are ready.

See `docs/00-START-HERE.md` for the detailed owner/developer process.
