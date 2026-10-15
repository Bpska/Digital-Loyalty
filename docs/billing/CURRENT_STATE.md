# Billing and inventory current state

## Scope and evidence

This review covers the code available in this workspace on 2026-10-09. It distinguishes **database scaffold**, **runtime implementation**, and **verified deployment**; a Prisma model is not counted as a working feature.

- `apps/api`: target NestJS 11/Fastify/Prisma API.
- `backend`: legacy Express/Prisma ScanLoyal API, treated as read-only migration input.
- `frontend`: Vite/React business, customer, and platform-admin screens.
- `packages/contracts`: small shared enum package.

The requested `[LOGISAAR_REPO_PATH]` Next.js commerce and pharmacy/clinic repository is **not present**. Searches found none of the stated models (`Product`, `CommerceOrder`, `CommerceInvoice`, `Medicine`, `MedicineBatch`, `Sale`, `Bill`, `Patient`, `Prescription`, `PurchaseOrder`, `StockMovement`, etc.) and no Next.js route handlers. Consequently, those systems cannot be truthfully inventoried field-by-field in this phase. Their supplied description is treated as a requirement, not as verified current code.

## Target NestJS state (`apps/api`)

### Runtime and cross-cutting foundation

- NestJS 11, Fastify 5, Prisma 6, PostgreSQL; global prefix `/api/v1`.
- Strict DTO validation: whitelist, reject unknown properties, transform enabled.
- Authentication: password business registration/login, opaque rotating refresh sessions, session listing/revocation, logout everywhere.
- Tenant root: `Business`; user-to-tenant role is `Membership` (`OWNER`, `ADMIN`, `MANAGER`, `CASHIER`, `KITCHEN`, `STAFF`).
- `TenantPrismaService.forTenant()` opens a transaction and calls `set_config('app.business_id', ..., true)`. The Phase 1 migration creates tenant RLS policies, including special read/write policies for global-or-tenant tax rates. Deployment, ownership/`BYPASSRLS` behavior and cross-tenant integration tests are not verified, so operational enforcement is still unproven.
- Permission guards exist. Current permissions cover branches/settings/staff/loyalty/reports at a coarse level, not the proposed billing permissions.
- Foundation tables exist for `IdempotencyKey`, `AuditLog`, and `OutboxEvent`. They are not yet implemented as universal interceptors/services for all writes.
- Branch create/update/delete runs in a tenant transaction and writes an outbox event in the same transaction. Branch deletion is soft and primary-branch deletion is blocked.

### Current models

| Area | Models | Relevant types/rules |
| --- | --- | --- |
| Identity | `User`, `AuthSession`, `Device`, `OtpChallenge` | UUID identifiers; session-family rotation; hashes only |
| Tenancy | `Business`, `Membership`, `Branch`, `StaffInvite` | `Business.gstin`; Decimal(10,7) coordinates; per-business branch code uniqueness |
| Configuration | `ModuleSetting`, `FeatureEntitlement` | JSON settings exist but no per-pack schema validation |
| Subscription | `Plan`, `Subscription` | Decimal(12,2) plan prices; no operational invoice/payment model |
| Reliability | IdempotencyKey, AuditLog, OutboxEvent | Correct building blocks; not wired to billing runtime |
| Billing configuration (schema only) | BusinessIndustryPack, BusinessTaxProfile, BillingTerminal, NumberSeries | Pack settings JSON, effective-dated tax profile, terminal/series keys |
| Catalogue/pricing (schema only) | Unit, TaxRate, ItemCategory, Item, ItemVariant, ItemUnitConversion, PriceList, PriceListItem | Decimal rates/prices, stock/tax capability flags, effective-dated prices |
| Inventory (schema only) | StockLocation, StockBatch, StockBalance, StockLedger | Decimal(14,4) quantities, partial unique balance keys, version columns, append-oriented ledger shape |
| Sales/cash (schema only) | SalesDocument, SalesLine, DiscountApplication, BillingPayment, CashDrawerSession | Decimal money snapshots, document idempotency and numbering uniqueness |

### Current endpoints

- Auth/identity: business registration, login, refresh, sessions, session revoke, logout everywhere (duplicated under controller aliases `auth` and `identity`).
- Tenancy: memberships and current tenant.
- Branches: list/get/create/update/delete.
- Health and app config.

There are no NestJS endpoints or services for catalogue, pricing, tax, inventory, suppliers, purchasing, sales documents, operational payments, cash drawer, reports, printing, sync, or any industry pack. The Phase 1 models therefore remain database scaffolding only.

### Money, tax, numbering, stock, concurrency

- Money: operational columns now use Decimal(14,2); rates and quantities use Decimal(14,4). No calculation engine or rounding tests exist.
- Tax: tax-profile/rate and invoice snapshot columns exist, including HSN/SAC and place of supply. No determination engine, composition handling, e-invoice/GST export adapter or legal-format validation exists.
- Numbering: `NumberSeries` and document uniqueness exist. No atomic allocator, gap policy, fiscal-year rollover or offline allocation protocol exists.
- Stock: ledger/balance/batch/location tables and database checks exist. No posting service, reversal workflow, valuation engine, FEFO picker or reconciliation job exists.
- Concurrency: version fields and uniqueness constraints are present, but there is no implemented compare-and-swap/row-lock protocol, conditional decrement, serializable retry policy or number-series lock.

### Checked-in Phase 1 migration

`20261008000100_phase1_billing_core` creates the scaffold above. Its SQL adds partial unique indexes for batched and unbatched balances; positive/non-negative checks for conversion factors, prices, reserved quantity and sales quantities; non-zero ledger/payment checks; and tenant RLS policies. This review did not establish that the migration has been applied to every environment. Several same-tenant relationships are not guaranteed by composite foreign keys, so services must not assume that matching UUID references prove tenant consistency.

## Legacy Express ScanLoyal state (`backend`)

### Domain coverage

This is a loyalty/check-in/subscription system, not a commerce ERP. It contains:

- Users, business owners, businesses, branches, staff, plans/subscriptions and Razorpay subscription payments.
- GPS/QR check-ins, customer point counters, visit streaks, loyalty programs/levels/approval requests/transactions, wallets/stamps, rewards, coupons/claims/usages and redemptions.
- Notifications/push subscriptions, review-generation configuration/history, branding/posters, audit logs and creator commissions.
- No item master, inventory, batches, purchases, supplier, sale/invoice lines, GST invoice, cash drawer, KOT, recipe, prescription, room, folio, patient or doctor model.

### Billing-adjacent models and money types

| Model/field | Type | Observation |
| --- | --- | --- |
| `Plan.priceMonthly` | Decimal(10,2) | Subscription catalogue only |
| `Payment.amount` | Decimal(10,2) | Razorpay subscription payment only |
| `Coupon.discountValue` | Decimal(10,2) | Meaning depends on percentage/fixed enum |
| `LoyaltyRequest.spendAmount` | Decimal(10,2) | Manually supplied spend, not invoice-derived |
| `LoyaltyTransaction.spendAmount` | Decimal(10,2) | Same limitation |
| `WalletTransaction.purchaseValue` | Decimal(10,2) | Approval flow input, not linked to a sale |
| `CreatorCommission.amount`, `CreatorWithdrawal.amount` | Decimal(10,2) | Partner finance, separate from billing |
| `LoyaltyProgram.pointsPerSpendUnit` | Float | Must not migrate as a financial/rate type |
| `LoyaltyProgramSettings.pointsPerRupee` | Float | Must become Decimal(14,4) configuration |
| `bonusThresholdAmount` | Float | Must become Decimal(14,2) |
| `pointsPerRupeeAboveThreshold` | Float | Must become Decimal(14,4) |
| `LoyaltyPointsLedger.purchaseAmount` | Float | Must become Decimal(14,2) or derive from invoice snapshot |

Geospatial latitude/longitude/distance fields also use Float; these are not money but should be mapped deliberately.

### Existing rules

- Coupon codes are unique globally; one claim/usage per coupon/customer is enforced with composite uniqueness.
- Coupon redemption/admin apply uses a Prisma transaction and increments `totalUsed`, but no sales invoice or immutable discount application exists.
- Check-in and loyalty approval flows use transactions and atomic increments/decrements for counters.
- Loyalty has multiple overlapping representations: `CustomerPoints`, `LoyaltyTransaction`, `UserWallet`, `WalletTransaction`, `LoyaltyPointsLedger`, and `CustomerLoyaltyWallet`. There is no single authoritative financial event source.
- Subscription pricing reads string settings, uses JavaScript `parseFloat` and `toFixed(2)`, and computes platform fee/GST/gateway charge in application code. It is not suitable for the new billing engine.
- A global system setting seeds `gst_percent`; this is subscription pricing configuration, not correct item-level GST data.
- Audit coverage is route-specific. There is no universal outbox in the legacy schema.

### Numbering, tax, stock and concurrency

- Numbering: CUID identifiers and provider references; no legal document series.
- Tax: subscription checkout applies one global GST percentage. No CGST/SGST/IGST determination, HSN/SAC or invoice tax snapshot.
- Stock: absent.
- Concurrency: some transactions and atomic increments exist, but no explicit isolation/locking strategy; coupon limit checks can race unless the update predicate itself enforces remaining capacity.

## Existing business web screens (`frontend`)

Business screens exist for dashboard, branches, check-ins, loyalty approvals/settings, rewards, coupons, redemptions, analytics, notifications, branding, posters and profile. Customer and super-admin screens also exist. These screens target the legacy Express contract; most corresponding NestJS modules are pending and temporary frontend fallbacks currently suppress unavailable read routes.

There are no POS/counter billing, item master, inventory, purchasing, supplier, GST invoice, KOT/kitchen display, pharmacy batch picker, clinic billing or hotel folio screens.

## Current-state conclusion

The repository has a useful multi-tenant foundation plus a substantial **Phase 1 database scaffold**, but no executable unified billing/inventory module. Phase 1 runtime remains greenfield: calculations, workflows, APIs, authorization, transaction boundaries, tests and UI are absent. The unavailable Logisaar/clinic repository must be supplied before its models, rules and data can be signed off.
