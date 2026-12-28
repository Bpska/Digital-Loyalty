# 05 · Build plan

**Who does what:**
- **Claude Code** builds the foundation, the two homepages and the shared components. These are the hard parts.
- **Antigravity** fills in the remaining pages using those components.
- **The reviewer** (Claude in Cowork) checks the code and screenshots after every phase, using the git diff between tags.

**Sitemap:** customer site 18 pages, business site 22 pages, as listed in `reference/sitemap.csv`.

## Phase 0 · Foundation (Claude Code)

1. Scaffold Next.js 16 + TS strict + Tailwind v4 + pnpm.
   - Add `.env.example` with:
     - `NEXT_PUBLIC_SITE_AUDIENCE` (`customer|business|preview`)
     - `NEXT_PUBLIC_SITE_URL`
     - `NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT`
     - `NEXT_PUBLIC_DEMO_ENDPOINT`
     - the app-store URLs
   - Scripts: `dev`, `build:customer`, `build:business`, `build:preview`, `lint`, `typecheck`.
2. Tokens, fonts (`next/font/local` from `public/fonts/`), base styles and the `brand/Logo.tsx` variants with trimmed viewBoxes.
3. `MotionProvider` (Lenis + GSAP + reduced motion), `Header` (audience-aware, dark/light theme by section), `Footer`, `Button`, `Tag`, `SectionHeading`.
4. A global 3D `Canvas` shell with the anchor system (`useAnchor`). The empty canvas must not affect Lighthouse.
5. `content/` data files: categories, plans, copy blocks taken from `02-COPY.md`.
6. A `/dev/kit` page showing every token, button, logo variant and type size.

**Done when:**
- the build passes
- `/dev/kit` renders
- the logo sits perfectly centred in the header at 1440, 1024, 768 and 390 px, with screenshots saved to `reference/qa/phase-0/`

## Phase 1 · Customer homepage (Claude Code)

All ten sections from `02-COPY.md`, with the motion from `04-MOTION.md`:
- the 3D logo
- the pin flight and time-based landing
- the pinned phone section with label snapping
- the scroll-lit statement text
- the places list
- vibes, passes fan, rides route, rollout, finale wordmark and early-access form

Real map images come from MapLibre (`06`). Photos use placeholders until the owner supplies new ones.

**Done when:**
- it's smooth at 60fps on desktop and on a throttled mobile profile
- the reduced-motion version is complete
- there's no horizontal scroll at 360px
- there are QA screenshots at 390 and 1440 for every section
- a 15-second screen recording of the pin flight on desktop and mobile is saved to `reference/qa/phase-1/`

## Phase 2 · Business homepage (Claude Code)

Hero with the dashboard, the question, industries tabs, pass builder, HeyLane Chat, "Be found", pricing (decoy rules from `01`), comparison table and founding CTA.

**Done when:** the same checks as phase 1 pass, the pricing matches `01` exactly, and the Pro card shows first on mobile.

## Phase 3 · Inner pages (Antigravity, using phase 0–2 components only)

- **Customer:** discover, the 7 category pages, rewards, lane-maps, lane-vibes, rides, safety, get-app, bhubaneswar, privacy, terms.
- **Business:** platform, loyalty, industries + 7 industry pages, pricing, customer-inbox (rename to **HeyLane Chat**), pos-billing, inventory-management, partners/riders, locations/bhubaneswar, about, book-demo, get-started, privacy, terms.
- Every page has: a hero with h1 from the sitemap, 3–5 sections built from existing components, and a CTA band. **No new visual styles.**

## Phase 4 · Assets, SEO, QA and export (Claude Code)

- Swap in the owner's ChatGPT images: crop, grade and export them.
- Metadata, JSON-LD (Organization / WebSite / WebPage / Breadcrumb), sitemaps, robots, OG images.
- Accessibility pass (axe), Lighthouse ≥ 90 on mobile for both homepages, cross-browser check (Chrome, Safari, Firefox, Android Chrome).
- `out/customer` and `out/business` static exports, plus a deploy README.

## Review gate (after every phase)

1. Claude Code commits and tags `phase-N-done`, then writes `reference/qa/phase-N/SUMMARY.md`: what was built, which checks passed, TODO(owner) items and known gaps.
2. The owner tells the reviewer "phase N done".
3. The reviewer reads the diff and the screenshots and returns a fix list, which is applied before the next phase starts.

## Prompts to paste

### Claude Code: first session

```
Read CLAUDE.md, then docs/05-BUILD-PLAN.md (Phase 0 only), docs/03-DESIGN.md and docs/07-KNOWN-ISSUES.md items 4 and 6. Build Phase 0 exactly as specified. Ask me before adding any library not in CLAUDE.md. When done, run lint, typecheck and build, save the QA screenshots, commit, tag phase-0-done and write the summary.
```

### Claude Code: phases 1, 2 and 4

```
Read CLAUDE.md and the Phase <N> section of docs/05-BUILD-PLAN.md. Read only the docs it points to. Use the existing components; extend them rather than duplicating them. Reference the mock section by searching reference/mock-v3/heylane-mock-v3.html for its id instead of reading the whole file. Finish the phase checklist, then commit, tag and summarise.
```

### Antigravity: phase 3, one page at a time

```
Open CLAUDE.md and docs/02-COPY.md. Build the page <route> using only components from components/ and data from content/. Use the title, H1 and description for <route> from reference/sitemap.csv. Follow docs/01-PRODUCT.md for every claim and price. Do not create new colours, fonts or one-off styles. Add the page to the sitemap. Run pnpm lint && pnpm typecheck.
```

## Phase 2.5 · Direction v2: product-led upgrade of both homepages (Claude Code)

Read `docs/08-DIRECTION-V2.md` in full.

1. **Setup:**
   - Install taste-skill.
   - Copy `skills-to-install/stageshow/SKILL.md` into `.claude/skills/stageshow/`.
   - Normalise the image names in `public/images/raw/` as `08` says, then grade and export them to `public/images/`.
2. **Demo components** (`components/demos/`), following stageshow:
   - Stage (with play in view, pause out of view, poster and reduced motion), Window, Phone, Cursor, Toast, Row, Bar, Count/Roll, Thread/Bubble.
   - Add each one to `/dev/kit`.
3. **Customer homepage:**
   - Upgrade the phone screens to stageshow quality, with touch indicators.
   - Add the Lane Vibes tab demo and the new HeyLane Chat for people section.
   - Replace the passes fan with the "Come back. It adds up" loop.
4. **Business homepage:**
   - The billing-to-regular hero demo.
   - The Blue Ocean section.
   - The pinned six-step product tour.
   - Industry tabs with product UI cards over the photos.
   - The return-visit loop.
   - An upgraded HeyLane Chat demo.
5. **QA:**
   - Run the taste-skill checks where they apply, and report expected motion flags as expected.
   - A poster screenshot for every demo at 1440 and 390.
   - A 15s recording of each new pinned tour.
   - Reduced-motion screenshots.

**Done when:**
- every demo passes the stageshow fault list
- no section is more than 2 screens tall at 1440×900
- the honesty labels sit inside the frames
- lint, typecheck and build pass

Then tag `phase-2.5-done` and write `reference/qa/phase-2.5/SUMMARY.md`.

## Phase 2.6 · Owner decisions, poster fixes and motion feel (Claude Code)

Read `reference/qa/phase-2.5/REVIEW.md` in full. Done: the owner decisions applied (the "Be found" section dropped with its 5 km / 15 km fact moved into the tour's Passes step, no points beside a bill amount, a "Compare every feature" disclosure, `assets/raw/`), the poster fixes, a measured study of tasteskill.dev's timings, the motion scale (`lib/gsap.ts`, `docs/04-MOTION.md` addendum) and before and after traces.

Deliverables are in `reference/qa/phase-2.6/` (`SUMMARY.md`, `MOTION-STUDY.md`, `posters/`, `recordings/`). Then tag `phase-2.6-done`. Next: phase 3 (inner pages), using the polished components.

## Phase 3 (revised) · Inner pages in two steps

### 3a · Templates (Claude Code)

Build page templates from the existing components and demos, each with one finished example:

| Template | Example page | Then used for |
|---|---|---|
| `CategoryPage` (customer) | `/discover/cafes/` | the other 6 categories |
| `IndustryPage` (business) | `/industries/cafes/` | the other 6 industries |
| `FeaturePage` (both sites) | `/lane-vibes/` and `/heylane-chat/` (renamed from `/platform/customer-inbox/`, done in 3a) | rewards, lane-maps, rides, safety, platform, loyalty, pos-billing, inventory-management, partners/riders |
| `HubPage` | `/discover/` and `/industries/` | — |
| `CityPage` | `/bhubaneswar/` | `/locations/bhubaneswar/` |
| `FormPage` | `/book-demo/` | get-started, get-app |
| `LegalPage` | `/privacy/` | terms, on both sites |
| `AboutPage` | `/about/` | — |

- Every template takes **all** of its words and data from `content/pages/*.ts`. Antigravity then only writes content files.
- Each page reuses at least one product demo relevant to its subject (see `08`). No new visual styles.
- Write `docs/09-PAGE-RECIPES.md`: for each template, the content-file shape, which demos are allowed, and a filled example.
- Tag `phase-3a-done`.
- **Done in 3a:** content files in `content/pages/`, registry in `content/pages/index.ts`, catch-all routes `app/[...slug]` and `app/business/[...slug]`, templates in `components/pages/`, recipes in `docs/09`, posters in `reference/qa/phase-3a/`.

### 3b · Fill the remaining pages (Antigravity)

One page per prompt, writing only `content/pages/<route>.ts`, plus registering the route if the template needs it. Prompt:

```
Open CLAUDE.md, docs/01-PRODUCT.md, docs/02-COPY.md and docs/09-PAGE-RECIPES.md. Create content/pages/<route>.ts for the page <route> using the <Template> recipe. Use the title, H1 and description from reference/sitemap.csv. Every claim and price must follow 01-PRODUCT.md. Write in the same voice as 02-COPY.md (plain, warm, specific, sentence case, no exclamation marks). Do not edit components or styles. Run pnpm lint && pnpm typecheck.
```

After every 6–8 pages, Claude Code (or the reviewer) runs a QA pass. Tag `phase-3b-done`.

## Phase 4 · Launch readiness (Claude Code)

As before (SEO, accessibility, performance, real-device fixes, cross-browser, `out/customer` and `out/business` exports, the Next 16 prefetch rewrite, deploy README). Also wire the endpoints and owner details once they're provided.
