# Unified billing and inventory data model proposal

## Checked-in scaffold comparison (2026-10-09)

The Phase 1 Prisma schema and migration now implement part of this proposal, but no runtime module uses it yet.

| Proposal area | Checked-in coverage | Material gap before runtime |
| --- | --- | --- |
| Pack/tax setup | `BusinessIndustryPack`, `BusinessTaxProfile`, `TaxRate` | Typed pack settings, overlap prevention for effective dates, validated GST rules |
| Catalogue/pricing | Items, variants, units/conversions, categories, price lists | Price precedence/overlap constraint, barcode uniqueness policy, item-pack extension tables |
| Inventory | Locations, batches, balances, ledger; partial balance uniqueness | Posting/reversal service, tenant-consistent composite FKs, valuation, transfers/counts/reservations |
| Sales | Documents, lines, discounts, payments, terminal/number series | Atomic finalization, legal series allocation, returns/document links, tender/refund rules |
| Cash | Drawer session shape | One-open-session rule, movement/count records, close approvals |
| Purchasing | None | Supplier, purchase order, GRN, bill, payable and return models |
| Industry extensions | Generic flags/JSON only | Restaurant, pharmacy, clinic and hotel typed extension models |

Important integrity gaps in the current scaffold: tenant ownership is duplicated on child rows but is not consistently enforced by composite foreign keys; `StockLedger` is not database-protected from update/delete; effective-date overlaps are possible; and nullable components in ordinary unique constraints require explicit PostgreSQL partial/exclusion indexes where “one active/default” semantics are intended. These are refinements to make before treating the schema as frozen.

## Design decisions refined from repository evidence

1. `Business` remains the tenant root and `Branch` the operating branch. All operational rows carry `business_id`; branch/location rows also carry the narrower scope.
2. `ModuleSetting` is not sufficient as an industry contract. Add typed `BusinessIndustryPack` records with application-side Zod validation and a schema version. Domain services ask capabilities, never category strings.
3. Use PostgreSQL `numeric(14,2)` for money and `numeric(14,4)` for quantities/rates/conversion factors. Never convert money to JavaScript `number`; use Prisma Decimal plus one shared decimal calculation library/policy.
4. Tax and price values are snapshotted on finalized document lines. Later master-data edits cannot change historical documents.
5. `StockLedger` and `Payment` are append-only. Corrections are compensating entries. Finalized sales documents are immutable except tightly scoped metadata/provider acknowledgements.
6. `StockBalance` is a synchronous projection updated with its ledger entry in one transaction. Lock balance rows in deterministic `(location_id, variant_id, batch_key)` order. Use conditional updates or `SELECT ... FOR UPDATE`; retry deadlocks/serialization failures.
7. PostgreSQL unique constraints treat `NULL` values as distinct. For unbatched stock, do not rely on `UNIQUE(location_id, variant_id, batch_id)`. Use `UNIQUE NULLS NOT DISTINCT` (PostgreSQL 15+) or two partial unique indexes.
8. Idempotency is enforced by `(business_id, key)` plus request hash. A replay with another hash is rejected; an identical completed request returns its stored response.
9. Outbox rows are written in the same transaction as every state change. Consumers are at-least-once and deduplicate by event ID.
10. RLS is defense in depth, not a substitute for predicates. Every repository method still includes `business_id`; checked-in SQL policies exist; separate owner/app/migration roles and enforcement tests are still required.

## Core configuration

- `business_industry_pack`: business, pack enum, enabled, settings JSON, schema_version, timestamps. Unique `(business_id, pack)`.
- `business_tax_profile`: legal/trade name, GSTIN, state code, registration type, place of supply, reverse-charge defaults, e-invoice/e-way flags, effective dates.
- `stock_location`: branch, kind, negative-stock policy, sellable/reservable flags.
- `billing_terminal`: branch, default location, invoice-series configuration and printer JSON.
- `number_series`: business/branch/terminal scope, document type, financial year, prefix, next number, allocation mode/version.

Number policy: legal invoice numbers are allocated in the finalization transaction under row lock. Offline terminals receive explicit non-overlapping blocks recorded in `number_series_allocation`; unused numbers are reported, not silently reused. “Gap-free” is an operational goal with an auditable void/gap register, not a claim that crashes can never create statutory gaps.

## Catalogue, pricing and tax

- `item_category`, `item`, `item_variant`, `unit`, `item_unit_conversion`.
- Item capability columns: stock/batch/expiry/serial/weight/prescription/MRP/service/recipe/kitchen flags. Add check constraints for combinations (for example expiry implies batches; service items do not track stock).
- `tax_rate` is effective-dated and optionally platform-provided; `item_tax_assignment` supports effective history rather than overwriting a rate.
- `price_list`, `price_list_item` with branch/channel/effective interval and Decimal price.
- `modifier_group`, `modifier`, `recipe`, `recipe_line`, `combo_line`.
- SKU uniqueness should be `(business_id, sku)` and barcode indexed `(business_id, barcode)`; because the variant derives tenant through item, either denormalize immutable `business_id` on variant or enforce via database trigger.

## Inventory

- `batch`: tenant, variant, batch number, dates, MRP, purchase rate, supplier; tenant/variant/batch uniqueness.
- `stock_balance`: on-hand, reserved, average cost, optimistic version; nonnegative `reserved`; `on_hand - reserved` sale check unless the location permits negative.
- `stock_ledger`: append-only quantity delta in base units, unit cost, movement type, source reference, reversal-of ID, actor and timestamp. Monthly range partitioning is deferred until measured volume justifies it, but schema keys must be partition-compatible.
- `stock_reservation`: explicit reservation lifecycle prevents reconstructing reservations from aggregate ledger rows alone.
- `stock_transfer`/lines, `stock_count`/lines, `reorder_rule`.

Weighted average after a positive-cost receipt:

`new_avg = ((old_on_hand * old_avg) + (received_qty * landed_unit_cost)) / (old_on_hand + received_qty)`

Define behavior for zero/negative starting stock explicitly; returns reference original cost where available. Sales do not change average cost. FEFO sorts non-expired batches by expiry then receipt date then ID; override requires permission and reason.

## Purchasing

- `supplier`, `purchase_order`/lines, `goods_receipt`/lines, `purchase_bill`/lines, `supplier_payment`, `purchase_return`/lines.
- State transitions use compare-and-set version/status conditions.
- A GRN creates batches, ledger entries and balance updates atomically. Free quantity affects stock and landed unit cost but not taxable purchase quantity in an undocumented way; allocation policy is explicit and tested.

## Sales and payments

- `sales_document` is the shared order/invoice/credit-note/quote/folio header.
- `sales_line` stores variant/unit/batch, quantity, MRP, price, discounts and complete tax snapshots.
- `sales_document_link` represents order→invoice, invoice→credit note, and folio→invoice relationships.
- `discount_application` records manual, scheme, coupon and loyalty sources. Enforce total allocated discount equals header/line totals.
- `payment` is append-only; refunds are negative rows linked to original payment. Provider status transitions are idempotent.
- `cash_drawer_session` and `cash_movement` support opening float, pay-ins/outs and close variance.
- Add `document_tax_summary` grouped by rate/HSN for deterministic printing/reporting.
- Patient, doctor, table and room-stay references are optional extension links; invoices copy only minimum permitted identity.

Server calculation order must be a written, versioned policy: normalize base quantity → choose price → price inclusion extraction → discount allocation → taxable value → CGST/SGST or IGST/cess → line rounding → document aggregation → cash round-off. The policy version is stored on the document.

## Pack extensions

- Restaurant/café: `dining_table`, `table_session`, `kitchen_station`, `kot`, `kot_line`; recipes consume the same stock ledger.
- Retail: scale-barcode format configuration and held-bill metadata, not another invoice model.
- Pharmacy: `prescription` and minimal parties/snapshot, drug-schedule policy, dispense register derived from finalized sales lines, supplier-expiry return workflow.
- Clinic: minimal billing `patient`, `doctor`, appointment/package links. Clinical visits/diagnoses/notes remain in a separately permissioned schema/module with read/write audit.
- Hotel: `room_type`, `room`, `rate_plan`, `room_stay`, guest identity reference, and folio links. Restaurant charges link into the same folio document.

## ER diagram (principal relationships)

```mermaid
erDiagram
  BUSINESS ||--o{ MEMBERSHIP : has
  BUSINESS ||--o{ BRANCH : operates
  BUSINESS ||--o{ BUSINESS_INDUSTRY_PACK : enables
  BUSINESS ||--o{ BUSINESS_TAX_PROFILE : uses
  BRANCH ||--o{ STOCK_LOCATION : contains
  BRANCH ||--o{ BILLING_TERMINAL : contains
  BILLING_TERMINAL ||--o{ NUMBER_SERIES : allocates
  BUSINESS ||--o{ ITEM : owns
  ITEM ||--o{ ITEM_VARIANT : has
  ITEM_VARIANT ||--o{ ITEM_UNIT_CONVERSION : sells_as
  UNIT ||--o{ ITEM_UNIT_CONVERSION : defines
  ITEM_VARIANT ||--o{ PRICE_LIST_ITEM : priced
  PRICE_LIST ||--o{ PRICE_LIST_ITEM : contains
  ITEM_VARIANT ||--o{ BATCH : batched
  STOCK_LOCATION ||--o{ STOCK_BALANCE : projects
  ITEM_VARIANT ||--o{ STOCK_BALANCE : balances
  BATCH o|--o{ STOCK_BALANCE : scopes
  STOCK_BALANCE ||--o{ STOCK_LEDGER : evidenced_by
  SUPPLIER ||--o{ PURCHASE_ORDER : receives
  PURCHASE_ORDER ||--o{ PURCHASE_ORDER_LINE : contains
  GOODS_RECEIPT ||--o{ GOODS_RECEIPT_LINE : receives
  GOODS_RECEIPT_LINE ||--o{ STOCK_LEDGER : posts
  BUSINESS ||--o{ SALES_DOCUMENT : issues
  SALES_DOCUMENT ||--o{ SALES_LINE : contains
  SALES_DOCUMENT ||--o{ PAYMENT : settles
  SALES_DOCUMENT ||--o{ DISCOUNT_APPLICATION : discounts
  SALES_DOCUMENT ||--o{ SALES_DOCUMENT_LINK : source
  SALES_LINE ||--o{ STOCK_LEDGER : consumes
  SALES_DOCUMENT o|--o{ KOT : routes
  SALES_DOCUMENT o|--o{ PRESCRIPTION : authorizes
  ROOM_STAY o|--o{ SALES_DOCUMENT : folio
  SALES_DOCUMENT ||--o{ OUTBOX_EVENT : emits
```

## Required database enforcement

- Decimal precision and nonnegative/check constraints.
- Tenant-consistent composite foreign keys where feasible.
- RLS on every tenant table using `current_setting('app.business_id', true)`; deny when unset for app role.
- Immutability triggers/permissions for finalized documents and ledger/payment rows.
- Partial indexes for active records, FEFO and cursor pagination.
- Migration/service roles explicitly bypass RLS only for audited ETL.

## Open design decisions before Phase 1

1. Confirm PostgreSQL major version and whether `UNIQUE NULLS NOT DISTINCT` is available.
2. Approve Decimal library and tax rounding policy (line vs invoice level) with a CA.
3. Decide invoice block allocation and gap reporting for offline terminals.
4. Decide weighted-average behavior when receipts arrive while stock is negative.
5. Define data-retention periods and deletion/legal-hold rules.
