# Architecture decisions

## ADR-001: Target repository layout

- Status: Accepted
- Date: 2026-10-05

The supplied target specification says this repository is already a Logisaar npm-workspace monorepo. The checked-out repository is instead the standalone ScanLoyal React/Express application.

To avoid deleting working code or inventing unavailable Logisaar source, the existing `backend/` and `frontend/` directories remain untouched as legacy migration inputs. The target platform is introduced alongside them under `apps/`, `packages/`, `infra/`, and `scripts/`. Data migration will read the legacy Prisma schema and database; traffic will move only after reconciliation and cutover approval.

## ADR-002: Authentication model

- Status: Accepted from product specification
- Date: 2026-10-05

Creators are ordinary users with the `CREATOR` person role. Business authorization comes only from an active `Membership`; a client-supplied business ID is never an authority. Mobile receives bearer access and opaque refresh tokens. Web may receive the same tokens in HttpOnly cookies. Refresh tokens rotate on every use, are stored only as SHA-256 hashes, and reuse revokes the entire session family.

## ADR-003: IDs and database ownership

- Status: Accepted
- Date: 2026-10-05

All public IDs are application-generated UUID v7 values so mobile clients can safely generate offline IDs. PostgreSQL is authoritative for transactional state. Tenant data is protected by explicit repository scoping and PostgreSQL RLS. The application database role does not own tables or bypass RLS.

## ADR-004: Baseline and cutover

- Status: Accepted
- Date: 2026-10-05

The new platform gets one clean baseline migration. The legacy migration chain is not reused. Production uses `prisma migrate deploy`; `prisma db push` and `--accept-data-loss` are forbidden. The baseline is additive because it targets a new database. Destructive legacy cutover is deferred until ETL reconciliation is approved.

## ADR-005: Monetary values

- Status: Accepted
- Date: 2026-10-05

INR amounts use `Decimal(12,2)` in PostgreSQL/Prisma. Prices, discounts, GST, totals, wallet movements, payments, commissions, and reconciliation never use floating-point values. Clients submit intent and quantities; the server computes authoritative totals.

## ADR-006: Delivery phases

- Status: Accepted
- Date: 2026-10-05

The backend is delivered in the seven phases defined by the product specification. A phase must build and pass its tests before the next phase begins. Performance and availability numbers remain targets until k6 results prove them.

## ADR-007: Phase delivery scope and API compatibility

- Status: Accepted
- Date: 2026-10-06

The checked-in target implementation is an incomplete Phase 1 scaffold. Delivery continues at the explicit phase gates instead of mixing unfinished order, loyalty, and payment code into the foundation. The legacy Express API remains available during migration. New endpoints use the specified `/api/v1/{realm}` surfaces; compatibility aliases may be removed only after client migration is measured.

## ADR-008: Frontend Structure and KLYRO Design System

- Status: Accepted
- Date: 2026-10-11

The repository frontend operates as a Vite + React Router single-page application under `frontend/`. In accordance with the project specification for repositories built on Vite + React Router, the KLYRO Business Admin design system and route hierarchy are implemented within `frontend/` using modular feature architecture:
- Design tokens are specified in `frontend/src/styles/tokens.css` with CSS variables for light and dark modes (Primary Teal `#0F766E`, Loyalty Saffron `#F59E0B`, Offer Coral `#E5484D`, semantic feedback colors, surface elevations, and typography scale).
- Font pairings: Plus Jakarta Sans (headlines, KPI metrics) and Inter (tabular data, body, inputs), loaded non-blockingly.
- Component tokens integrate into Tailwind CSS config (`frontend/tailwind.config.js`) and theme shadcn/ui primitives.
- A live design system gallery is provided at `/dev/design-system` for token, typography, and component verification.
