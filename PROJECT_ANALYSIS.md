# ScanLoyal — Complete Project Analysis, Features, and Technology Stack

> Source-based analysis of the repository as inspected on 5 October 2026. This document describes what the current code implements. Where older documentation conflicts with the code, the code and package manifests are treated as authoritative.

## 1. Executive summary

ScanLoyal is a multi-tenant digital loyalty and voucher SaaS product for local businesses. It gives customers a mobile-first experience for QR check-ins, loyalty stamps/points, rewards, coupons, nearby branches, notifications, and review generation. Business owners receive operational dashboards for branches, check-ins, loyalty configuration and approval, rewards, coupon redemption, analytics, branding, notifications, subscriptions, and printable QR posters. A platform super administrator manages tenants, users, plans, payments, fraud records, ads, poster templates, settings, reviews, and creator partners.

The application is a three-tier system:

```text
React/Vite single-page app
        │ HTTPS / JSON / cookies
        ▼
Express REST API (16 route modules)
        │ Prisma ORM
        ▼
PostgreSQL (42 models, 15 enums)
```

Production packaging uses separate frontend, backend, and PostgreSQL Docker containers. Nginx serves the SPA, proxies API and uploaded-file traffic, compresses responses, and applies static-asset caching.

## 2. Current implementation at a glance

| Area | Current implementation |
|---|---|
| Product type | Multi-tenant B2B2C loyalty, voucher, and review SaaS |
| Brand visible in UI/code | ScanLoyal / Digital Loyalty Voucher SaaS |
| Frontend | React 18 SPA, Vite 5, JavaScript/JSX, React Router |
| Backend | Node.js 20, Express 4, JavaScript ES modules |
| Database | PostgreSQL 16 with Prisma 5 |
| User types | Super Admin, Business Admin, Staff, Customer, plus separate Creator accounts |
| Frontend pages | 33 routed page components |
| API surface | 16 mounted modules and 153 route declarations |
| Data model | 42 Prisma models and 15 enums |
| Authentication | JWT access/refresh tokens, password, phone OTP, email OTP, Google token flow |
| Payments | Razorpay order and verification flow |
| AI/reviews | Ollama-backed review suggestions plus reserved review templates |
| Mobile/PWA | Web manifest, service worker, push notifications, QR scanner, geolocation UI |
| Deployment | Multi-stage Docker builds, Docker Compose, Nginx, Hostinger-oriented docs |

## 3. User roles and applications

### 3.1 Customer

Customers register/login, view a personalized dashboard, check in by scanning a branch QR code, accumulate loyalty value, claim/redeem rewards and coupons, browse nearby branches, receive notifications, generate suggested reviews, inspect transaction/check-in history, and manage or delete their profile.

Customer routes include `/dashboard`, `/checkin`, `/history`, `/loyalty-history`, `/review`, and `/profile`.

### 3.2 Business administrator

A business administrator owns a tenant and operates its branches, loyalty programs, customer activity, redemptions, branding, billing, review settings, and communications. Tenant checks in the backend prevent ordinary business users from reading or changing another business.

Business routes include the main `/dashboard/business` page and dedicated analytics, branches, coupons, loyalty, rewards, check-ins, approvals, loyalty configuration, redemptions, branding, profile, notifications, and posters pages.

### 3.3 Super administrator

The platform administrator has cross-tenant control: platform metrics, users, businesses, plans, payments, suspicious check-ins, advertisements, support messages, global settings, notifications, review analytics/configuration, poster templates, and creator applications/withdrawals.

Super-admin routes include `/dashboard/super`, `/businesses`, `/fraud`, `/support`, `/ads`, `/posters`, `/creators`, and `/payments` beneath the super dashboard.

### 3.4 Staff

`STAFF` is a first-class backend/database role. Staff can be associated with a business and branch and can participate in protected operations such as redemption. However, the current React router does not expose a dedicated `/staff` panel, despite the older README claiming one. Staff functionality is therefore backend-supported but frontend-incomplete.

### 3.5 Creator partner

Creators use a separate authentication model and dashboard. They apply with profile and social data, verify an OTP, receive a referral code, track referred businesses and commissions, and request UPI or bank withdrawals. Super admins approve/reject creator applications and withdrawal requests.

## 4. Complete feature catalogue

### 4.1 Public marketing and legal experience

- Responsive marketing home page with product explanation, feature sections, images, social links, and calls to action.
- Business registration, customer login/registration, email verification, and forgot-password pages.
- Privacy policy and terms-of-service pages.
- SEO/PWA assets: `robots.txt`, `sitemap.xml`, `llms.txt`, web manifest, icons, and marketing imagery.
- Public total check-in count endpoint for social proof.
- Public ad/banner read endpoint used by dashboards.

### 4.2 Authentication and account lifecycle

- Customer registration with name, email, phone, and password.
- Business-owner registration with business name, address, category, booking URL, and optional creator referral code.
- Password login for administrative/customer accounts.
- Phone OTP send and verify flows; provider abstraction supports MSG91, Twilio, or a development stub.
- Email OTP verification, resend controls, expiry tracking, and resend counters.
- Forgot-password and OTP-based password reset.
- Google identity-token login/registration path when Google credentials are configured.
- Short-lived JWT access token and long-lived refresh token.
- Refresh tokens are SHA-256 hashed in the database, can be revoked, and record expiry, IP address, and user agent.
- HTTP-only, secure-in-production, SameSite cookies; Bearer-token fallback supports API clients.
- Automatic frontend token refresh with queued retry of concurrent failed requests.
- Current-session (`/me`), profile update, logout, and customer soft-delete/account deletion flows.
- Business and user activation/suspension/deletion controls.

### 4.3 Multi-tenant business management

- Business profile: identity, category, description, contact/address information, booking URL, status, logo, and cover image.
- Tenant ownership and staff membership relationships.
- Super-admin business creation on behalf of users.
- Business status lifecycle including pending, active, suspended, past due, and deleted.
- Soft-delete/recycle-bin and restore; super-admin hard delete removes dependent tenant data in an explicit order.
- Business customer directory derived from loyalty/customer relationships.
- Business branding assets and configurable feature icons.
- File upload handling for logos, covers, avatars, brand icons, and poster backgrounds.

### 4.4 Branches, QR codes, and location

- Multiple branches per business with address, latitude, longitude, radius, active state, and primary-branch semantics.
- Branch create/read/update/delete management.
- Signed branch QR token generation using HMAC.
- QR output as base64 image and downloadable PDF.
- Browser QR scanning through `html5-qrcode`.
- Leaflet/React Leaflet maps for branch and subscriber visualization.
- Customer nearby-branch discovery and a browser geolocation hook.
- Important current behavior: the core check-in service explicitly disables GPS coordinate validation and stores null coordinate values. The code still contains location models, maps, radius settings, and Haversine utilities, but proximity enforcement is not active in the current check-in path.

### 4.5 Check-ins and fraud controls

- Customer QR check-in against an active branch/business.
- Configurable daily check-in limit per customer/business and timezone-aware daily boundaries.
- Transactional creation of the check-in and update of customer visit totals.
- Notification creation after a successful check-in.
- Business check-in list, filtering, pagination, and status management.
- Customer check-in history.
- Check-in states: valid, suspicious, and rejected.
- Business/super-admin cancellation of a valid check-in with point/stamp reversal and customer notification.
- Super-admin suspicious-check-in queue and permanent removal of fraud records.
- IP/device metadata and audit logging are represented in the data/service layers.
- Check-in-specific and global rate limiters exist; they are skipped in development and test modes.

### 4.6 Loyalty engines

The repository contains multiple compatible/evolving loyalty mechanisms:

1. **Traditional loyalty program** — visit-, points-, or spend-based rules; reward thresholds; full reset or carry-remainder behavior.
2. **Manual loyalty approval** — customer creates a request after check-in; the business selects a custom loyalty level, purchase amount, and extra points before approval or rejection; immutable transactions preserve the award history.
3. **Hybrid points-to-stamps wallet** — spend generates points, points convert to stamps, a required stamp count unlocks a reward, and validity/daily-stamp settings govern the cycle.

Implemented controls include:

- Per-business program name, points per rupee, points per stamp, required stamps, reward name, validity period, maximum daily stamps, bonus-spend threshold, and above-threshold points rate.
- Business-defined loyalty levels with name, description, points, and display order.
- Pending/approved/rejected approval requests.
- Customer points, total visits, visit streaks, wallet balances, stamps, ledgers, and immutable transactions.
- Active, reward-available, redeemed, and expired wallet lifecycle.
- Approval analytics and customer loyalty history.
- Admin correction/deletion routes and expired-wallet handling.
- Reward unlocking, redemption code generation, redemption, undo, and cycle reset.

### 4.7 Rewards and redemptions

- Business reward CRUD and activation/deactivation.
- Customer reward states: locked, unlocked, redeemed, and expired.
- Customer reward listing and unique redemption codes.
- Staff/business redemption endpoint accepts reward or claimed-coupon codes.
- Event-date validation for event coupons.
- Successful redemption updates reward/coupon state, wallet state, stamp balance, and audit trail transactionally.
- Business redemption history and the ability to undo a completed redemption.

### 4.8 Coupons

- Percentage and fixed-amount discounts.
- Valid-from/valid-to dates, minimum purchase, maximum discount, total usage limit, per-customer limit, active state, optional event date, and business association.
- Business coupon creation, editing, deletion, and listing.
- Customer coupon validation and event-coupon claiming.
- Unique customer redemption codes for claimed coupons.
- Business-admin counter flow to apply a code, optionally find the customer by phone, prevent duplicate use, increment usage, and return customer/loyalty details.
- Coupon usage history.
- Separate super-admin promotional/subscription coupon management.

### 4.9 Subscriptions, plans, and payments

- Super-admin plan CRUD with pricing and feature/limit configuration.
- Business subscription states: trial, active, past due, and cancelled.
- Pricing endpoint and subscription coupon validation.
- Razorpay order creation and cryptographic payment verification.
- Payment records with pending, captured, failed, and refunded states.
- Business subscription overview and activation/update flows.
- Super-admin paginated payment ledger and revenue dashboard data.
- Creator referral/commission creation is connected to referred business onboarding/payment context.
- Razorpay webhook configuration exists in environment settings; verify production webhook behavior before relying on it as the sole source of payment truth.

### 4.10 Reviews and AI assistance

- Per-business review settings: business type, Google review URL, Instagram URL, Facebook URL, Google business name, and place ID.
- Google place/business search helper used while configuring a business.
- Customer star rating and generation of multiple suggested review texts.
- Local Ollama integration with configurable URL/model (default `qwen2.5:3b`).
- Database review-template pool by category/rating with available, reserved, and used states.
- Tracking of generated suggestions, selected text, rating, template, and outbound review-link click.
- Reservation cleanup prevents templates from remaining indefinitely reserved.
- Business review configuration and super-admin cross-business review analytics/settings.

### 4.11 Notifications and PWA capability

- In-app notification list, unread count, mark-one/read-all, and clear-all operations.
- Notification types for rewards, subscription expiry, business suspension, coupons, and general messages.
- Business-to-customer and super-admin direct/broadcast notification tools.
- Browser Web Push subscriptions stored per user with endpoint and encryption keys.
- VAPID-based server delivery; invalid/expired subscriptions are removed on push failure.
- Service worker displays push alerts and focuses/opens the target URL on click.
- Installable web manifest and standalone portrait display.
- Offline asset caching is intentionally disabled to avoid stale Vite bundles; this is a PWA shell/push implementation, not a fully offline app.

### 4.12 Analytics and operational dashboards

- Platform totals for businesses, customers/users, check-ins, revenue, and recent activity.
- Twelve-month platform revenue series.
- Business check-in/customer counts, repeat-customer rate, and six-month check-in trend.
- Loyalty approval and wallet analytics.
- Review generation/rating/click analytics.
- Coupon usage and redemption history.
- Dashboard advertisements/banner carousel managed by super admin.
- Audit log browsing with actor, action, entity, IP, and metadata.
- Support-message listing through platform settings storage.

### 4.13 Poster designer and brand customization

- Super-admin CRUD for reusable poster templates.
- Background image upload and structured JSON positions for logo, QR, business name, phone, address, tagline, banner, features, and benefits.
- Template activation/deactivation.
- Business template selection and saved poster setting.
- Live poster composition with branch QR and business content.
- Browser-side PDF export with jsPDF.
- Custom business logos and a wide set of UI icon slots (loyalty, reward, coupon, wallet, gift, offer, notification, membership, dashboard, QR, stamp, points, customer, referral, redemption).

### 4.14 Creator/referral partner program

- Creator application with identity, phone, location, and Instagram/Facebook/LinkedIn/YouTube profile fields.
- Email/password authentication and OTP verification.
- Application states: pending, approved, rejected.
- Unique referral code and one creator referral per business.
- Commission records tied to creator/business/payment order and pending/approved/paid/rejected states.
- Creator dashboard summary, referral list, commission list, and balance.
- UPI or bank withdrawal requests with appropriate payment details.
- Super-admin approval/rejection for applications and withdrawals plus approved-creator directory.

## 5. Frontend architecture and stack

### 5.1 Framework and language

- React `18.3.x` and React DOM.
- Vite `5.3.x` development/build pipeline with `@vitejs/plugin-react`.
- Source is JavaScript and JSX. Some files contain transpiler-generated helper functions, but this is not a TypeScript or Next.js project.
- React Router DOM `6.30.x` with nested role layouts and lazy-loaded page chunks.

### 5.2 Data, state, forms, and validation

- TanStack React Query 5 for server-state caching, queries, mutations, and invalidation.
- Zustand 4 for authentication/session state.
- Axios with `withCredentials`, Bearer fallback, response unwrapping, refresh interception, and concurrent-request retry queue.
- React Hook Form, Zod, and Hook Form resolvers for form state and validation.

### 5.3 User interface and visualization

- Tailwind CSS 3, PostCSS, Autoprefixer, `tailwindcss-animate`, `clsx`, `tailwind-merge`, and Class Variance Authority.
- Radix UI primitives for accessible dialogs, labels, select, switch, tabs, avatar, separator, slot, toast, tooltip, and dropdown behavior.
- Project-local shadcn-style UI wrappers under `src/components/ui`.
- Lucide React icons.
- Recharts for dashboard charts.
- Leaflet and React Leaflet for maps.
- `html5-qrcode` for camera QR scanning.
- jsPDF for browser PDF creation.

### 5.4 Frontend organization

```text
frontend/src/
├── App.jsx                 # routes and lazy loading
├── main.jsx                # application bootstrap
├── index.css               # global design system
├── pages/                  # public, auth, customer, business, admin, creator
├── components/             # maps, navigation, loader, UI primitives
├── hooks/                  # geolocation
├── lib/                    # Axios client, push subscription, helpers
└── store/                  # Zustand authentication store
```

Vite splits vendor libraries into stable chunks (React, query, icons, charts, maps, forms), minifies with esbuild, and disables production source maps. The frontend Nginx config applies SPA fallback and long-term caching to hashed assets.

## 6. Backend architecture and stack

### 6.1 Runtime and framework

- Node.js 20 Alpine in production.
- Express `4.19.x` using ECMAScript modules.
- Prisma Client/CLI `5.15.x` with PostgreSQL.
- Zod runtime input and environment validation.

### 6.2 Backend modules

| Mount path | Responsibility |
|---|---|
| `/api/v1/auth` | Registration, login, OTP/email verification, refresh/logout, profile, password reset |
| `/api/v1/admin` | Platform dashboard, tenants, users, plans, settings, fraud, audit, payments, ads, reviews, coupons, support |
| `/api/v1/businesses` | Tenant profile, media, customers, redemptions, brand assets |
| `/api/v1/branches` | Branch CRUD and QR generation |
| `/api/v1/customer` | Customer dashboard, profile, rewards, points, nearby branches, account deletion |
| `/api/v1/checkins` | Check-in, history, business activity, status/cancel, redemption |
| `/api/v1/loyalty` | Traditional loyalty program configuration |
| `/api/v1/loyalty-approval` | Levels, requests, approvals, wallets, hybrid settings, ledgers, redemption |
| `/api/v1/rewards` | Reward CRUD |
| `/api/v1/coupons` | Coupon CRUD, validate, claim, counter apply, usage history |
| `/api/v1/subscriptions` | Pricing, coupons, Razorpay orders/verification, subscriptions |
| `/api/v1/analytics` | Business analytics |
| `/api/v1/notifications` | In-app notification and Web Push subscription operations |
| `/api/v1/reviews` | Review settings, place search, generation, selection/click tracking |
| `/api/v1/posters` | Poster templates and business poster settings |
| `/api/v1/creators` | Creator auth/dashboard/withdrawal and admin review workflows |

Additional endpoints include `/health`, `/api/docs`, `/api/docs.json`, and static `/uploads` delivery.

### 6.3 Supporting libraries

- Security/authentication: Helmet, CORS, cookie-parser, jsonwebtoken, Argon2, bcryptjs, Node crypto.
- Traffic/performance: compression, express-rate-limit.
- Observability: Morgan, Winston, daily rotating files.
- Uploads/documents: Multer, QRCode, PDFKit.
- External communication: Axios, Nodemailer, Web Push.
- Payments: Razorpay SDK.
- API documentation: swagger-jsdoc and swagger-ui-express.

### 6.4 Middleware and request lifecycle

Requests pass through proxy trust, Helmet security headers, credentialed CORS, compression, cookie and body parsing, Morgan logging, a global limiter, module-level authentication/authorization/validation/audit middleware, route logic, and centralized 404/error handlers. The standard API response utility keeps success/error envelopes consistent.

## 7. Database architecture

The Prisma schema contains 42 models grouped below.

### 7.1 Identity and security

`User`, `Staff`, `OtpVerification`, `EmailVerification`, `RefreshToken`, `AuditLog`, and `PushSubscription`.

### 7.2 Tenant and platform configuration

`Business`, `Branch`, `SystemSetting`, `BusinessBrandAsset`, `Plan`, `Subscription`, and `Payment`.

### 7.3 Check-in, loyalty, and reward domain

`CheckIn`, `LoyaltyProgram`, `Reward`, `CustomerReward`, `CustomerPoints`, `LoyaltyLevel`, `LoyaltyRequest`, `LoyaltyTransaction`, `LoyaltyProgramSettings`, `UserWallet`, `WalletTransaction`, `LoyaltyPointsLedger`, and `CustomerLoyaltyWallet`.

### 7.4 Coupons and notifications

`Coupon`, `CouponUsage`, `ClaimedCoupon`, and `Notification`.

### 7.5 Reviews and posters

`BusinessReviewSettings`, `ReviewGeneration`, `ReviewTemplate`, `PosterTemplate`, and `BusinessPosterSetting`.

### 7.6 Creator program

`Creator`, `CreatorProfile`, `CreatorReferralCode`, `CreatorReferral`, `CreatorCommission`, and `CreatorWithdrawal`.

### 7.7 Enums

Role; business, subscription, payment, and check-in statuses; loyalty type/reset/wallet/request statuses; customer reward status; discount and notification types; creator, commission, and withdrawal statuses.

The schema uses cuid identifiers, timestamps, unique constraints, composite tenant/user uniqueness, indexed lookup fields, soft deletion where required, JSON for flexible structures, decimals for money, and cascading or set-null foreign-key behavior according to ownership semantics.

## 8. Core workflows

### 8.1 Customer check-in

```text
Scan branch QR → authenticate customer → resolve active branch/business
→ enforce daily limit → create check-in in transaction
→ update visit/customer relationship → notify customer
→ optionally create manual loyalty request → business approves award
```

GPS values may be collected by the UI, but proximity rejection is currently disabled in the service.

### 8.2 Loyalty approval and wallet cycle

```text
Customer request → business reviews purchase/context
→ choose loyalty level + optional extra points → approve/reject
→ write immutable transaction/ledger → update points and stamps
→ required stamps reached → reward becomes available
→ counter redemption → wallet marked redeemed → next cycle can begin
```

### 8.3 Subscription purchase

```text
Load pricing → optionally validate promo coupon → create Razorpay order
→ complete hosted checkout → send payment IDs/signature
→ backend verifies signature → capture payment/subscription state
→ reflect access/status in business dashboard
```

### 8.4 AI-assisted review

```text
Customer selects rating → reserve matching template or generate suggestions
→ show five candidate reviews → customer selects/copies one
→ track selection → open configured Google/social review link
→ track outbound click for analytics
```

## 9. Security controls

- Password hashing with Argon2/bcrypt support.
- JWT signature verification and role-based route guards.
- Tenant-bound `requireSameBusiness` checks with owner/staff database fallback.
- Hashed, revocable refresh tokens rather than raw token storage.
- HTTP-only cookies, Secure flag in production, SameSite policy, restricted refresh cookie path.
- Origin validation on authenticated requests and credential-aware CORS.
- Helmet headers and an explicit content security policy.
- Global, authentication, OTP, and check-in rate limiting.
- Zod request and environment validation.
- HMAC-signed QR tokens.
- Audit middleware and rotating application/audit logs.
- Upload size/type handling through Multer configurations.
- Soft deletion for recoverable business/customer lifecycle operations.
- Parameterized Prisma queries, transactions for critical state changes, and non-negative balance protections.

Security notes requiring operational attention:

- Frontend localStorage also holds the access token as a fallback; an XSS flaw could expose it even though cookie auth is supported.
- Allowed-origin logic includes hard-coded production IP/domain patterns and uses prefix/substring checks; centralize and tighten this for new deployments.
- The frontend proxy rewrites cookie SameSite behavior to `Lax`, while backend cookies request `Strict`; confirm the intended deployed result.
- Development/test bypasses rate limiting by design.
- Swagger's CSP requires inline script/style allowances.
- GPS anti-fraud enforcement is disabled in the live check-in service.

## 10. Infrastructure and deployment

### 10.1 Docker Compose topology

| Service | Image/build | Host port | Persistent data |
|---|---|---:|---|
| PostgreSQL | `postgres:16-alpine` | 5434 | `postgres_data` |
| Backend | Node 20 multi-stage build | 6003 → 4000 | `uploads_data`, `logs_data` |
| Frontend | Vite build served by Nginx Alpine | 3004 → 80 | Static image layer |

PostgreSQL has a health check; the backend waits for database health, and the frontend depends on the backend.

### 10.2 Production behavior

- Backend container generates Prisma Client during build.
- Current backend startup runs `prisma db push --accept-data-loss` before starting Express. This is convenient but risky for controlled production migrations; use reviewed Prisma migrations for mature deployments.
- Frontend uses a multi-stage Vite-to-Nginx image.
- Uploaded media and logs are persisted in named volumes.
- The repository also has a host-level Nginx example with TLS/Certbot guidance, reverse proxy headers, gzip, security headers, and rate-limit zones.
- Host-level Nginx contains historical assumptions (including a frontend upstream on port 3000 and a “Next.js” comment) that should be reconciled with the current container ports and Vite architecture before deployment.

### 10.3 Environment configuration

Main categories are database/pooling, JWT secrets and expiries, OTP provider credentials, Razorpay credentials, frontend/backend URLs, loyalty defaults, upload limits, rate limits, QR HMAC secret, Google OAuth, Ollama, VAPID/Web Push, SMTP, and logging.

Required production secrets must never use example defaults. The backend validates key variables at startup.

## 11. Testing and developer tooling

- TestSprite-generated Python API cases cover successful/failed login, authenticated/unauthenticated check-in, invalid/out-of-range location, and business authorization scenarios.
- Repository verification scripts exercise loyalty, GPS/stamps, Google reviews, event coupons, legacy users, database connectivity, and VAPID generation.
- Seed scripts populate baseline plans/admin/business/demo data and review templates.
- Swagger UI provides interactive API exploration.
- There is no standard `npm test` script in either package, no frontend unit-test runner, and no evident CI workflow. The TestSprite artifacts are useful but do not replace a maintained automated test suite.

## 12. Known inconsistencies, gaps, and technical risks

1. **Documentation drift:** README says Next.js 15 + TypeScript; actual frontend is Vite + React + JavaScript. It also advertises a staff panel that is absent.
2. **GPS contradiction:** product docs and UI describe radius validation, while the current check-in service explicitly disables it. Existing GPS-oriented tests may no longer describe runtime behavior.
3. **Coexisting loyalty systems:** traditional, manual-approval, and hybrid wallet implementations overlap. This offers flexibility but increases conceptual and data-maintenance complexity.
4. **Generated-looking frontend source:** many `.js` pages contain `_optionalChain` helpers and `React.createElement` output, suggesting transpiled code is checked in. This reduces maintainability compared with clean JSX source.
5. **Production schema mutation:** `prisma db push --accept-data-loss` at every backend start can make destructive schema changes without a reviewed migration step.
6. **Limited automated testing:** no package test scripts, frontend tests, coverage gates, or visible CI pipeline.
7. **No Redis/queue:** rate limits are process-local and push/email tasks run inline; horizontal scaling needs shared limiting and background jobs.
8. **Local uploads:** persistent Docker volumes work on one host, but multi-instance deployment needs object storage/CDN or a shared filesystem.
9. **Ollama dependency:** AI review quality/availability relies on a separately reachable Ollama service that is not defined in Docker Compose.
10. **Partial PWA:** push/installability exist, but offline caching is intentionally absent.
11. **Mixed authentication storage:** cookie and localStorage Bearer mechanisms coexist; simplify if possible and harden CSP/XSS controls.
12. **Configuration duplication:** `.env.example`, backend defaults, Docker ports, README URLs, and Nginx samples are not fully aligned.
13. **Potential unimplemented integrations:** Razorpay webhook secrets are configured, but payment reliability should be validated against actual webhook handling and reconciliation.
14. **Separate creator identity system:** creators do not use the main `User` model, which is valid but duplicates authentication/account lifecycle logic.

## 13. Recommended engineering priorities

1. Decide whether GPS validation is required, then either restore and test it or remove contradictory radius claims/settings.
2. Replace production `db push --accept-data-loss` with versioned `prisma migrate deploy` and database backups.
3. Establish backend integration tests and frontend component/e2e tests; run them in CI with linting and build checks.
4. Normalize the loyalty domain and publish which engine is canonical for new businesses.
5. Restore maintainable JSX source where transpiled output appears committed.
6. Align README, ports, environment examples, Nginx, and deployment docs with the current Vite implementation.
7. Add a dedicated staff UI or remove staff-panel claims until it exists.
8. Move uploads to object storage and introduce Redis/queues before horizontal scaling.
9. Tighten allowed-origin rules and settle on a single preferred token transport.
10. Add payment webhook processing/reconciliation and idempotency tests if not already deployed externally.

## 14. Repository map

```text
Digital Loyalty Voucher SaaS/
├── frontend/
│   ├── src/                 React SPA, pages, layouts, components, state, API client
│   ├── public/              PWA, SEO, brand and marketing assets
│   ├── Dockerfile           Vite build → Nginx runtime
│   └── nginx.conf           SPA/static/API proxy configuration
├── backend/
│   ├── src/
│   │   ├── modules/         16 REST feature modules
│   │   ├── middlewares/     authentication, RBAC, validation, audit, errors, limits
│   │   ├── config/          environment, Prisma, Swagger
│   │   └── utils/           email, OTP, QR, PDF, pagination, logging, IP, distance
│   ├── prisma/              schema, migrations, seeds
│   ├── scripts/             verification and operational scripts
│   ├── testsprite_tests/    generated API tests/reports
│   ├── uploads/             local uploaded media
│   └── Dockerfile           Node/Prisma production image
├── docs/                    database and deployment notes
├── nginx/                   host reverse-proxy example
├── docker-compose.yml       PostgreSQL/backend/frontend orchestration
├── .env.example             environment-variable reference
├── PRD.md                   product requirements
└── PROJECT_ANALYSIS.md      this source-based technical/product analysis
```

## 15. Final assessment

The project is a broad, functioning SaaS codebase rather than a simple loyalty demo. Its strongest areas are tenant-aware operational coverage, comprehensive loyalty/coupon/reward workflows, flexible business branding/posters, integrated billing, notification support, and a sizable super-admin surface. The main engineering concern is not missing feature breadth; it is consolidation and production hardening. Aligning documentation with reality, choosing a canonical loyalty/check-in behavior, adding automated quality gates, and replacing risky deployment shortcuts will make the system substantially easier to operate and evolve.
