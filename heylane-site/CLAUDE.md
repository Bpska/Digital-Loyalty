# HeyLane website — instructions for Claude Code

You are building the HeyLane marketing websites in **Next.js**. There are two audiences:

- **Customer site:** heylane.in
- **Business site:** business.heylane.in

The approved direction is the coded mock in `reference/mock-v3/heylane-mock-v3.html`. The copy, structure and visual style there are approved. The implementation quality is not: you are rebuilding it properly in React, with better motion and better assets.

## Read only what the current task needs

| When you are… | Read |
|---|---|
| Starting any session | this file, then `docs/05-BUILD-PLAN.md` (current phase only) |
| Writing or checking any text, price or claim | `docs/01-PRODUCT.md`, then `docs/02-COPY.md` |
| Building UI | `docs/03-DESIGN.md` |
| Building any animation, the 3D logo or the pin flight | `docs/04-MOTION.md` |
| Fixing problems from the mock | `docs/07-KNOWN-ISSUES.md` |
| Placing images | `docs/06-ASSET-PROMPTS.md` (filenames and slots) |

- Do not read the whole mock HTML. Search it for the section you need (`id="how"`, `class="chat"`, and so on).
- Do not read `brand/source/*.json` unless you are working on logo geometry.

## Non-negotiables

1. **Logo:** use only the SVGs in `brand/svg/`. Never retype, recolour, stretch or redraw the logo. Logo emerald is `#007F5F`, black is `#000000`, and the white reverse versions go on dark backgrounds.
2. **Honesty:** no fake ratings, user counts, testimonials, ROI or "100% safe" claims.
   - Rides, Wallet and SOS are *planned*.
   - Sample data is labelled "Illustrative" or "Sample".
   - Never publish a rupee-to-points formula.
3. **Prices:** use exactly the values in `docs/01-PRODUCT.md`. Never invent a discount, rate or add-on price.
4. **Accessibility:**
   - Every animation has a `prefers-reduced-motion` fallback that shows the final state.
   - Text is at least 16 px for body and 12 px for labels.
   - Keyboard focus is visible, and touch targets are at least 44 px.
5. **Performance:**
   - LCP under 2.5 s on mid-range mobile.
   - The 3D loads lazily, after the hero text is painted.
   - Device pixel ratio is capped at 1.5 on mobile.
6. **No AI-slop visuals:** follow `docs/03-DESIGN.md` → "Visual quality bar". No gradient blobs, glows, emoji icons, generic isometric scenes or clip-art SVGs. If a visual needs real imagery, leave a correctly sized slot and add it to `docs/06-ASSET-PROMPTS.md`. Don't fake it.

## Stack (do not change without asking)

- **Framework:** Next.js 16 (App Router) with TypeScript (strict). Static export: `output: 'export'`.
- **Styling:** Tailwind CSS v4, with tokens in `app/globals.css` under `@theme`.
- **Animation:**
  - `gsap` 3.15 (pinned exactly), which includes all plugins (ScrollTrigger, MotionPathPlugin, SplitText, Flip, CustomEase), plus `@gsap/react` (`useGSAP`).
  - `lenis` for smooth scrolling, synced to the GSAP ticker.
- **3D:**
  - `three`, `@react-three/fiber` v9, and `@react-three/drei` v10.
  - One global canvas that tracks DOM anchors (see `docs/04-MOTION.md`).
- **Fonts:** Bricolage Grotesque (variable) for display and Geist Sans for body, both self-hosted with `next/font/local`. Files are in `public/fonts/`.
- **Icons:** `lucide-react` (approved by the owner after phase 0), used only through `components/ui/Icon.tsx` at 1.5 stroke and 18/20px.
- **Package manager:** pnpm.
- **Dev-only tools (never in the site bundle):** `maplibre-gl` and `playwright-core` (owner-approved in phase 1). `pnpm maps` runs `scripts/render-maps.mjs`, which renders the Bhubaneswar maps once from OpenFreeMap tiles into `public/images/maps/*.png` and `content/maps.ts`; the site ships only those files and shows "© OpenStreetMap contributors · OpenFreeMap" under every map. `pnpm qa:phase1` takes the QA screenshots and recordings. Both drive the installed Chrome or Edge (set `HEYLANE_BROWSER` to override); no browser is downloaded.

## Working rules (token-efficient)

- Work one phase at a time. Finish its checklist, run `pnpm lint && pnpm typecheck && pnpm build`, then stop and summarise.
- After each phase, commit with the message `phase-N: <summary>` and tag it `phase-N-done`. The owner's reviewer reads the diff between tags.
- Prefer small shared components over page-specific copies.
- Keep data (categories, plans, copy blocks) in `content/*.ts`, never hard-coded across pages.
- Don't add libraries beyond the stack without asking.
- When something in the docs conflicts, follow this precedence:
  1. `01-PRODUCT.md` (truth)
  2. `07-KNOWN-ISSUES.md` (fixes)
  3. `03`/`04` (design and motion)
  4. the mock
- When unsure about a product fact, write `TODO(owner):` in code and list it in your phase summary. Don't guess.

## Direction v2 (owner decision): read `docs/08-DIRECTION-V2.md`

- The site is **product-led**: show HeyLane's features working as faux-UI demos (stageshow). Use AI photos sparingly (the Places list and industry tabs only).
- **Skills:**
  - **taste-skill** (plugin) handles system discipline, the hover layer and QA checks.
  - **stageshow** handles product demos. Its SKILL.md is in `skills-to-install/stageshow/`; copy it to `.claude/skills/stageshow/`.
  - Where a skill conflicts with the owner (scroll motion, honesty labels, brand tokens), `docs/08` lists the owner's decision. The owner wins.
- **Strategy lenses for structure:** Purple Cow (copy), Blue Ocean (ERRC section), Trojan Horse (billing first, loyalty inside), Hook Model (the return-visit loop). Never name these frameworks on the site.
