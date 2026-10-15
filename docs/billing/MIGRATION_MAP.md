# Billing and inventory migration map

## Target landing status (2026-10-09)

The NestJS target now has a checked-in Phase 1 migration for pack/tax configuration, catalogue/pricing, locations/batches/balances/ledger, sales documents/lines/discounts/payments and drawer sessions. It does **not** have migration jobs, staging tables, source adapters, reconciliation commands or billing APIs. The migration file being present does not prove it is applied in any environment.

Landing must therefore proceed in this order: inventory source snapshots -> immutable staging with source keys/checksums -> tenant/branch identity crosswalk -> catalogue/unit/tax normalization -> opening stock ledger plus independently reconciled balances -> historical document snapshots -> loyalty links. Purchasing and all industry extension data remain blocked on target tables as well as absent source evidence.

The target `SalesDocument.idempotencyKey` can hold a deterministic legacy key (for example, source-system + source tenant + source record ID), but it must not replace a dedicated source-ID crosswalk. Re-running ETL must update neither finalized financial snapshots nor ledger rows; corrections require reversal and replacement events.

## Source availability and cut-over rule

Only the legacy Express ScanLoyal schema in `backend/prisma/schema.prisma` is available. The described Logisaar commerce and pharmacy/clinic schemas are absent, so their mappings below are provisional contracts derived from the brief and **cannot authorize ETL or cut-over**. Obtain schema files, migrations, route handlers, screens and representative database extracts before Phase 1 schema freeze.

All ETL jobs must be idempotent and resumable with `migration_run`, `migration_entity_map(source_system, source_table, source_id, target_id, checksum, status)`, dry-run output, rejects, and per-business reconciliation. Legacy systems remain read-only.

## Tenant and identity mapping (available sources)

| Legacy source | Target | Field/rule mapping |
| --- | --- | --- |
| `Business` | existing Nest `Business` | CUID→new UUID via entity map; name/category/timezone/status retained; address/phone/social/review/branding move to appropriate profile/settings tables; owner relation becomes membership `OWNER`; missing GST/legal fields stay null and require onboarding |
| `User` business owner/staff | existing `User` + `Membership` | normalize email/phone; preserve active/deleted flags; role maps to platform/person role plus tenant membership; never copy raw refresh tokens; preserve password hash only if algorithm/parameters accepted, otherwise force reset |
| `Staff` | `Membership` plus branch assignment extension | role/permissions translated to explicit membership role and grants; `branchId` mapped through branch entity map |
| `Branch` | existing `Branch` plus future default `StockLocation` | name/address/GPS/radius retained; generate deterministic branch code when absent; QR token/image are not stock data and migrate to QR module; one sellable default location created per branch |
| `Plan`, `Subscription`, legacy `Payment` | existing subscription domain | keep separate from operational sales/payment tables; Decimal values copied exactly; provider IDs/status retained; not imported as customer invoices |
| `AuditLog` | archive or target `AuditLog` | preserve metadata and source ID; actor/business resolution when possible; immutable imported marker |

## ScanLoyal loyalty/coupon mapping (available sources)

| Legacy source | Target/integration destination | Mapping and policy |
| --- | --- | --- |
| `Coupon` | coupon service + `discount_application` reference | Definition migrates to coupon module. No historical invoice discount is invented. `discountValue` Decimal retained; code uniqueness becomes tenant-scoped unless product requires global campaigns |
| `ClaimedCoupon`, `CouponUsage` | coupon claim/redemption history | Preserve claim/redeem dates/status/customer; link to invoice only if an evidence-bearing legacy reference exists |
| `Reward`, `CustomerReward` | reward definitions/entitlements | Preserve state/code/dates. Redemption without invoice remains legacy-origin event |
| `LoyaltyProgram`, `LoyaltyLevel` | loyalty configuration | Integer thresholds retained; Float rates converted as described below and flagged for review |
| `LoyaltyRequest`, `LoyaltyTransaction` | loyalty approval/event history | Decimal spend retained; do not treat as sales. Preserve approver and source check-in |
| `CustomerPoints` | loyalty balance projection | Rebuild from authoritative events where reconciliation succeeds; otherwise import an explicit opening balance with source timestamp |
| `UserWallet`, `WalletTransaction`, `CustomerLoyaltyWallet`, `LoyaltyPointsLedger` | consolidated loyalty ledger/wallet | Deduplicate overlapping systems by business configuration/version. Never sum all balances blindly. Choose one authoritative lineage per business and reconcile before import |
| `CheckIn` | check-in history | Not stock/sales. May become loyalty evidence; no invoice generated |
| `Notification`, review, poster, brand, creator tables | their target modules/archive | Outside billing core; migrate independently and retain business/user mappings |

### Float-to-Decimal policy

- Monetary amounts: parse the database value as a decimal string, quantize HALF_UP to Decimal(14,2), and record original value plus delta. Never pass through JavaScript binary arithmetic.
- Rates/quantities: quantize HALF_UP to Decimal(14,4).
- `LoyaltyPointsLedger.purchaseAmount` → Decimal(14,2); `pointsPerSpendUnit`, `pointsPerRupee`, `pointsPerRupeeAboveThreshold` → Decimal(14,4); `bonusThresholdAmount` → Decimal(14,2).
- A business-level aggregate delta other than exactly 0.00 for money blocks automatic cut-over until reviewed; Float source artifacts are listed individually.

## Provisional Logisaar commerce mapping (source absent)

| Described source | Proposed target | Provisional mapping |
| --- | --- | --- |
| `Product` | `item` | name/category/brand/HSN/tax/stock flags; derive kind and capabilities, never business category branches |
| `ProductCategory` | `item_category` | parent hierarchy and active state |
| product SKU/barcode/options | `item_variant` | one default variant if source has no variants; tenant-scoped SKU/barcode |
| `InventoryLog` | `stock_ledger` plus opening `stock_balance` | import historical movements only if direction, unit and source semantics reconcile; otherwise one `OPENING` entry at cut-over per location/variant/batch |
| `Table` | `dining_table` | branch, label/capacity/status |
| `QRCode`, `CustomerSession` | QR/table-session module | preserve public tokens only after security review; do not use as sales IDs |
| `CommerceOrder` | `sales_document` `ORDER` | status/channel/customer/table/totals; imported/read-only flag |
| `CommerceOrderItem` | `sales_line` | variant/qty/price/tax/discount snapshots; unresolved products go to reject queue |
| `CommerceInvoice` | `sales_document` `INVOICE` | preserve legal number/date and totals; `IMPORTED` immutable status; never allocate new number |
| `CommercePayment` | append-only `payment` | method/amount/reference/status and invoice link; refunds remain separate negative rows |

## Provisional pharmacy/clinic mapping (source absent)

| Described source | Proposed target | Provisional mapping |
| --- | --- | --- |
| `Clinic` | `Business` + packs | one business with `CLINIC` and/or `PHARMACY`; branch/location created; clinic source ID retained in entity map |
| `Medicine`, `MedicineCategory` | item/category/default variant | GOODS, stock+batch+expiry+MRP capabilities; drug schedule and prescription flags mapped |
| `MedicineBatch` | `batch` + opening stock | batch number, dates, MRP, purchase rate, supplier; expired stock imported but blocked from sale |
| `StockMovement` | ledger or opening balance | use movement history only when signed quantity/unit/reference semantics reconcile; otherwise summarized opening with archived source history |
| `Supplier` | `supplier` | GSTIN/state/drug licence/contact/terms |
| `PurchaseOrder`/items | purchase order/lines | statuses normalized; historical closed documents imported read-only |
| `Sale`/`SaleItem` | invoice/sales lines | source legal number/date and Decimal-converted snapshots; marked IMPORTED |
| `SaleReturn` | credit note/lines | link original invoice where present; stock disposition controls restock |
| `Bill` | sales document | classify invoice/quote/clinical bill based on verified semantics; do not duplicate a Sale representing the same transaction |
| `Patient` | minimal billing patient | only billing identity in core; sensitive clinical attributes move to restricted clinical module |
| `PatientVisit` | restricted clinical visit/appointment link | no diagnosis copied to invoice |
| `Prescription`/items | restricted prescription + dispense authorization | image key, doctor registration, patient/date and line links; audit every access |
| `DispensingQueue/Log` | pharmacy workflow/register | link to prescriptions and finalized sales lines |
| `Doctor` | doctor | registration/specialty and business association |
| `EWayBill` | provider acknowledgement | preserve number/status/payload archive linked to document |
| `HealthCardScheme`, `DiscountScheme` | payment/discount rule definitions | explicit rule snapshot on each imported document |
| `PosStation` | billing terminal | branch, series/printer config; no reuse of unsafe secrets |

## Historical strategy

- Import legally relevant finalized invoices, credit notes and payments as immutable `IMPORTED` documents when complete line/tax data exists.
- If only aggregates are trustworthy, keep searchable legacy archive views and import daily/monthly summaries into a reporting schema—not fabricated operational invoices.
- Do not replay historical stock movements into live balances unless the full chain reconciles. Establish cut-over opening entries from verified physical/source balances.
- Do not award loyalty again for imported paid invoices. Mark integration events as already processed or suppress emission during ETL.

## Reconciliation gates per business

1. Tenant, user, branch and pack counts.
2. Item/variant/batch counts and reject reasons.
3. Quantity by location/variant/batch and stock value at Decimal precision.
4. Sales gross/net/tax/discount/payment totals by day; tax by month/rate/interstate classification.
5. Outstanding receivable/supplier balances.
6. Loyalty balances and coupon/reward statuses without double counting.
7. Hash totals and orphan counts. Any unexplained mismatch blocks cut-over.

## Explicitly not migrated

- Raw passwords/tokens/secrets, generated QR images that can be regenerated, transient queues/caches, failed OTPs, stale push endpoints and derived dashboard aggregates.
- Clinical free text into billing tables.
- Unverifiable Float-derived totals as authoritative legal values.
- Duplicate legacy representations with no selected source of truth.
