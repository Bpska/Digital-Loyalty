# 09 · Page recipes (phase 3b)

Every inner page is **one content file** in `content/pages/`. Templates in `components/pages/templates/` take all their words and data from it. To add a page you write the file and add one line to the registry. You never edit components or styles.

Facts and prices come from `01-PRODUCT.md`, voice from `02-COPY.md`. Title, H1 and description come from `reference/sitemap.csv`.

## Registering a page

`content/pages/index.ts` maps a route (no slashes at the ends) to its file:

```ts
import discoverCafes from './discover-cafes';
export const pages = {
  customer: { 'discover/cafes': discoverCafes },
  business: { 'industries/cafes': industriesCafes },
};
```

- File name: the route with `/` turned into `-` (`discover/cafes` → `discover-cafes.ts`).
- Customer pages build at `heylane.in/<route>/`, business pages at `business.heylane.in/<route>/` (under `/business/` in the preview build).
- The file default-exports an object typed by `content/pages/types.ts`. TypeScript tells you what is missing.

## Rules for every page

- Sentence case. No trailing period on `h1`, titles, labels or buttons. No exclamation marks, no hype words.
- `h1` is one string (it wraps by itself).
- Links: `{ label, href, audience? }`. `href` is a route (`/book-demo/`) or a home anchor (`#plans`, `#early`). Set `audience` when the target is on the other site; leave it out for the same site. Button `variant`: the first button is `emerald` (paper hero) or `gold` (night hero) by default, the second `outline`.
- Honesty (`01-PRODUCT.md`): never a rupee-to-points formula, no invented prices, no ratings, user counts or testimonials. Rides, Wallet and SOS are planned. Sample data is labelled; the demos already label themselves inside the frame, so don't add captions.
- Use `TODO(owner):` in a comment for anything you can't confirm, and list it in your summary.
- Each page uses at least one demo that fits its subject (legal pages are the one exception).

## Demos (`DemoKey`)

| Key | Shows | Use on |
|---|---|---|
| `billing` | Billing window, then the "5th visit" recognition toast | business pages: industries, billing, inventory, loyalty, about, forms |
| `business-chat` | HeyLane Chat as the business sees it (Lane Pro) | HeyLane Chat, loyalty, platform |
| `vibes-phone` | Lane Vibes tabs on a phone | customer: Lane Vibes, discover, categories |
| `chat-phone` | Asking a café a question, the reply, a pass chip | customer: categories, city, rewards, Lane Maps |
| `industry-card` | One industry's product card (needs `slug`) | optional, business |
| `safety-phone` | Ride safety sheet and trip sharing on a phone | customer: safety, rides |

At most two demos play at once and the page may show any number; keep each page to two or three. Whole homepage sections can also be placed with `{ type: 'section', name }`: `blue-ocean`, `tour`, `return-loop`, `builder`, `plans`, `rides`. Use `tour` and `return-loop` at most once per page (they pin).

## Blocks

`blocks` are the page body. Sections alternate white and paper by themselves.

| `type` | Fields |
|---|---|
| `split` | `title`, `body`, `points?`, `demo?`, `flip?`, `tag?`, `id?`. Text beside a demo. |
| `cards` | `title`, `lead?`, `columns?` (2 or 3), `items[{ title, body, link? }]` |
| `steps` | `title`, `lead?`, `items[{ title, body }]` (three reads best) |
| `compare` | `title`, `lead?`, `labels{ other, ours, included, notIncluded }`, `rows[{ label, other, sub? }]`, `demo?` |
| `rollout` | `title`, `lead?`, `steps[{ when, where }]`. Bhubaneswar now → Odisha within one year → other states next. No dates. |
| `section` | `name` (see above) |
| `cta` | `title`, `body?`, `links[]`. A dark band. Put one last. |

## Templates

### CategoryPage (customer) · example `content/pages/discover-cafes.ts`

Shape: `{ template: 'category', slug, meta, hero, photo, blocks, related }`.
- `slug`: one of the seven (`content/categories.ts`).
- `hero`: `eyebrow` ("Cafés · Bhubaneswar"), `h1`, `lead`, `ctas`.
- `photo`: `{ key, alt, objectPosition? }`, a customer photo from `content/images.ts` (`categoryPhoto`).
- `related`: `{ title, slugs }`, the other six.
- Demos: `chat-phone` and `vibes-phone`. Suggested blocks: ask the place (chat), your circle first (vibes), three steps, early-access `cta`.
- Stays: name the types ("Hotels, guest houses and homestays") in the lead. Salons: men's, women's and unisex.

### IndustryPage (business) · example `content/pages/industries-cafes.ts`

Shape: as CategoryPage with `template: 'industry'`. The photo and the industry's sample card sit side by side under the hero (same frame as the homepage tabs; the card text lives in `content/copy/business-home.ts → industryCards`).
- `photo.key` is the business photo (`industryPhoto(slug)`).
- Blocks: `steps` with the three workflow steps from `docs/02-COPY.md`, a `split` with the `billing` demo, a "Book a demo" `cta`.
- Grocery adds preorders and accounts, Stays adds reservations. Don't claim GST filing, hardware, KDS, EHR or channel managers.

### FeaturePage (both sites) · examples `lane-vibes.ts` (customer), `heylane-chat.ts` (business)

Shape: `{ template: 'feature', meta, hero, heroDemo, blocks }`.
- `heroDemo`: the demo beside the hero text. `hero.tone: 'night'` gives the dark hero (the business examples use it).
- Blocks: usually `cards` (the idea), a `split` or `compare`, `steps`, a `cta`.
- Plan facts: HeyLane Chat from Lane Growth; the visit count and member badge on Lane Pro; local offers 5 km (Growth) and 15 km (Pro).

### HubPage (both sites) · examples `discover.ts`, `industries.ts`

Shape: `{ template: 'hub', meta, hero, photos: 'people' | 'business', items, blocks }`.
- `items`: `{ slug, title, line, href }`, one per category, with the lines from `01-PRODUCT.md`.
- Blocks: one `split` with a demo that fits.

### CityPage (both sites) · example `bhubaneswar.ts`

Shape: `{ template: 'city', meta, hero, map, categoriesTitle, blocks }`.
- `map`: `{ key: 'bhubaneswar-dark', tag: 'Illustrative', alt }`. Maps come from `pnpm maps`; the OpenStreetMap credit is added for you.
- Blocks: a `rollout` and a `split` with `chat-phone`.
- For `/locations/bhubaneswar/` (business) use the same shape with business wording and a `billing` demo.

### FormPage (both sites) · example `book-demo.ts`

Shape: `{ template: 'form', meta, hero, form, aside, blocks }`.
- `form`: `title`, `endpoint` (`'demo'` or `'earlyAccess'`), `source`, `fields[]`, `submit`, `status{ sent, notSent, failed, invalid }`, `note?`.
- Field `type`: `text`, `email`, `tel`, `select` (with `options`), `textarea`. Never ask for payment details, passwords, location or contacts.
- `status.notSent` must say plainly that nothing was sent until the endpoint exists (copy it from the example).
- `aside`: a short "what to tell us" list. Mark these pages `noindex: true` as the sitemap says.
- `/get-started/`: same shape, business type first. `/get-app/` (customer): `endpoint: 'earlyAccess'`, an email field; say app access is not live yet and don't link store pages that don't exist.

### LegalPage (both sites) · example `privacy.ts`

Shape: `{ template: 'legal', meta, hero{ h1, lead }, updated?, sections }`. Sections are `{ heading, paragraphs?, list? }`.
- Describe only what the site does: forms, no accounts, no analytics or cookies unless they have been added. Mark anything unconfirmed `TODO(owner)` and the whole page for legal review.
- No demo on legal pages.

### AboutPage · example `about.ts`

Shape: `{ template: 'about', meta, hero, blocks }`.
- No team, funding, customer or user-count claims.
- Allowed: the three jobs (discover, run, return), `blue-ocean`, the `billing` demo, planned-vs-live honesty, the rollout.

## Checklist before you finish a page

1. Title, H1 and description match `reference/sitemap.csv`.
2. Every claim and price matches `01-PRODUCT.md`.
3. The route is registered in `content/pages/index.ts`.
4. `pnpm lint && pnpm typecheck` pass.
5. Open the page at 1440 and 390: no horizontal scroll, one `h1`.

## Not yet built

`/terms/` and the business `/privacy/` and `/terms/` have no content files yet, so the footer's Terms link 404s until 3b writes it. Hub rows link to category and industry pages that 3b adds.
