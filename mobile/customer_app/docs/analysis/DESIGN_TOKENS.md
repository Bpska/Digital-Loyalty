# Design tokens

Sources: `frontend/tailwind.config.js`, `frontend/src/index.css`, UI components and public assets.

## Brand

- Product identity: ScanLoyal/LogiSaar loyalty platform.
- Primary visual accent: orange. Frequently used values include `#F97316`, `#FF6A00`, `#EA580C` and warm orange gradients.
- Dark navy/ink: `#07122A`, `#0F172A`.
- Canvas: `#F8FAFC`/near-white; surfaces are white with slate borders.
- Secondary purple used in customer dashboard visuals: `#6D5DD3`.
- Success: emerald/green (`#22C55E` family).
- Destructive: red family.
- Info/link: blue family.

The Tailwind theme uses CSS HSL variables for background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input and ring. Flutter ThemeData must be generated from resolved production values rather than duplicating utility-class names.

## Typography

- Web stack is sans-serif with compact labels, bold/extra-bold headings and very small uppercase tracking for metadata.
- Native bundle must include the selected production font locally; until the design owner confirms it, use the repository's declared sans stack as reference and record the actual font license.
- Numeric balances use tabular figures.
- Currency is `₹` with `en_IN` grouping.

## Shape and elevation

- Controls: 8–12px radius.
- Cards: 12–24px radius; prominent mobile cards often use 24px/`rounded-3xl`.
- Pills/actions: full radius.
- Surfaces use subtle slate borders and low-opacity shadows; glass effects use translucent white and blur.
- Minimum native touch target: 48 logical pixels regardless of smaller web controls.

## Motion

- Fade-in, scale press feedback, scanner laser, gentle glow and carousel cross-fade.
- Native honors reduce-motion settings and does not animate critical numeric values unnecessarily.

## Icons and assets

- Web uses Lucide icons. Native uses Lucide/Material Symbols at matching outlined weight.
- Primary logo assets include `frontend/public/new.png`, `Logo.jpeg`, PWA manifest icons/images, review/social artwork and feature illustrations.
- Adaptive icon foreground/background must be derived from the approved high-resolution logo, not a raster screenshot.

## Per-business branding

The dashboard reads business logo, cover and configurable icon URLs. `BusinessIcon` must support remote/cache/offline rendering and a deterministic fallback for:

- loyalty
- reward
- coupon
- wallet
- gift
- offer
- notification
- membership
- dashboard
- QR
- stamp
- points
- customer
- referral
- redemption

Loading failures must fall back to the matching bundled symbol without layout shift. Remote SVG/raster formats and allowed origins must be defined by the API contract.

## Dark theme

The web token system has dark-variable support, but customer pages contain many hard-coded light colors. Flutter will provide a coherent Material 3 dark scheme rather than reproduce those inconsistencies. Brand orange remains the primary accent; contrast must meet WCAG AA.
