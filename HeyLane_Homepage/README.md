# HeyLane Business marketing website

Static/server-rendered React and Vite implementation of the complete HeyLane Website Handoff v1.0.

## Included routes

- Home
- Platform and Customer Inbox
- Industries overview
- Grocery & Kirana, Retail, Restaurants, Hotels, Pharmacies and Clinics
- About
- Customer App
- Book Demo
- Get Started
- Static 404 recovery page

Canonical copy, route metadata, forms and artwork mappings are stored in `src/content/`. Production artwork is in `public/assets/`. Do not duplicate page copy inside individual route files.

## Local development

```powershell
npm install
npm run dev
```

The development server uses `http://localhost:4173`.

The standalone site sends business login and registration traffic to the main
frontend at `http://localhost:3000` during local development. For separate
production domains, copy `.env.example` to the deployment environment and set
`VITE_SYSTEM_APP_URL` to the main application's public origin. Leave it unset
when both applications are served from the same origin.

## Configuration

Edit `config/launch-config.json` only with verified owner or CTO information. It contains no credentials.

- Empty cities render the approved city-interest fallback.
- Missing signup uses `/book-demo?intent=onboarding`.
- Missing login and app-store URLs remain hidden.
- Missing demo endpoint leaves submission unavailable.
- Privacy and Terms remain unpublished until approved.

## Build and validation

```powershell
npm run build
npm run check
npm run check:launch
```

- `build` creates the client bundle, SSR bundle and 14 prerendered routes.
- `check` rebuilds and executes 140 route/metadata/asset assertions.
- `check:launch` deliberately fails until required owner/CTO inputs are complete.
- `preview` serves the generated production build locally.

Deploy `dist/`. Configure the host to return `404.html` with a real 404 status, redirect HTTP/www to `https://heylane.in`, preserve paths and queries, and apply reviewed security headers.

## Important locations

- `src/LandingPage.jsx`: homepage composition
- `src/MarketingPage.jsx`: shared data-driven marketing routes
- `src/components/ResponsiveIllustration.jsx`: route art and product-panel enforcement
- `src/tokens.css`: authoritative off-white design tokens
- `scripts/prerender.mjs`: route HTML, metadata, schema and sitemap generation
- `scripts/validate-site.mjs`: implementation validation
- `scripts/check-launch-readiness.mjs`: production release gate
- `qa/TESTING-LAUNCH-REPORT.md`: test evidence and unresolved checks

Approved source masters are retained outside this deployable project under `../brand/website-assets/`. The full developer brief is versioned under `../docs/website-handoff/`.
