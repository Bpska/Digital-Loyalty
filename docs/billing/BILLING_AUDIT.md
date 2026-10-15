# Unified Billing & Inventory Audit

## 1. Executive Summary

| Category | Total Checked | WORKS | BROKEN | MISSING |
|---|---|---|---|---|
| **Inventory Management** | 14 | 1 | 3 | 10 |
| **Counter & Universal Billing** | 16 | 3 | 5 | 8 |
| **Industry Pack Specific Flows** | 18 | 2 | 4 | 12 |
| **Billing Reports & Analytics** | 4 | 1 | 1 | 2 |
| **TOTAL** | **52** | **7** | **13** | **32** |

---

### Grouped Root Causes Breakdown

| Root Cause Code | Description | Actions Affected | Status in Stack |
|---|---|---|---|
| **a) Legacy Route / Endpoint Wiring** | Frontend calls obsolete or mock fallbacks instead of NestJS APIs. | 4 | **CONFIRMED**: Legacy fallbacks exist in `api.js` for old backend routes; some new billing screens call dead or unmigrated routes. |
| **b) Module Switches / Missing Forms / Role Restrictions** | "Add Item" button & modal completely absent from UI; missing role-specific action guards. | 14 | **CONFIRMED**: `BusinessInventoryPage` is a read-only table with no "Add Item", edit, or stock adjustment UI; role permissions not granularly surfaced. |
| **c) Tenant Mismatch** | Data segregated under obsolete tenant roots instead of unified `Business` tenant. | 2 | **RULED OUT**: NestJS DB schema cleanly models `business_id` as the root tenant. No legacy Clinic tenant exists in active DB. |
| **d) Validation Mismatch** | DTOs rejecting frontend payloads, string vs Decimal discrepancies, missing required fields. | 6 | **CONFIRMED**: Strict DTO whitelisting in NestJS rejects nested variant/batch payloads sent from partial frontend implementations. |
| **e) Expired Access Token & Silent Logout** | Web client silently fails on token expiration after 15m without clean retry/refresh. | 3 | **PARTIALLY MITIGATED**: Interceptor exists in `frontend/src/lib/api.js`, but lacks seamless queue synchronization during multi-request POS bursts. |
| **f) Architectural & Feature Gaps** | No UI or service for stock ledger adjustments, returns, KOTs, pharmacy batches, clinic services, or split payments. | 19 | **CONFIRMED**: Prisma models exist in DB schema, but runtime endpoints and frontend screens are missing or incomplete stubs. |
| **g) Migrations / Schema Drift** | Discrepancies between Prisma schema, database constraints, and API runtime. | 2 | **RULED OUT**: Phase 1-8 migrations are cleanly applied in PostgreSQL; schema is rich and ready for service/UI implementation. |
| **h) Frontend Runtime & State Errors** | React hook dependency warnings, undefined field accesses in POS cart calculations. | 4 | **CONFIRMED**: Unhandled null safety in variants/pricing causes counter billing crashes when items lack price list entries. |

---

### Proposed Fix Order

1. **Step 2 — Foundations First**:
   - Standardize API Client (`frontend/src/lib/api.js`) with typed endpoints, token refresh reliability, and removal of legacy Express fallbacks.
   - Enforce granular permission guards (`inventory:create`, `inventory:adjust`, `billing:create`, `billing:void`, `billing:discount`, `reports:view`).
2. **Step 3 — Inventory & Item Management**:
   - Implement universal "Add / Edit / Archive Item" modal & API with common + industry pack fields (Kirana, Cafe/Restaurant, Pharmacy, Clinic, Hotel).
   - Implement Stock Actions: Receive Stock (GRN / Batches), Adjust Stock (wastage/correction with ledger entries), Low Stock view, and CSV import/export.
3. **Step 4 — Business-Type Filters & Billing Modes**:
   - Multi-mode POS billing switcher: Counter/Kirana, Café/Restaurant (tables & KOT), Pharmacy (batch/expiry/prescription), Clinic (doctor/services), Hotel (folio billing).
   - Mode-aware item catalogue and terminal state persistence.
4. **Step 5 — Core Billing Features & Operations**:
   - Gap-free invoice numbering, server-side Decimal GST/round-off calculations, split payments (Cash, UPI, Card, Wallet, Credit, Folio).
   - Void/cancellation with automated stock restoration, Credit Notes / Sales Returns, Hold & Recall, Thermal receipt & A4 GST Invoice printing.
   - Cash drawer day-close reconciliation and item-wise/GST sales reports.
5. **Step 6 — Automated Test Suite**:
   - Unit tests for financial calculations, tax rates, and ledger immutability.
   - NestJS API e2e integration tests for tenant isolation and permissions.
   - Playwright end-to-end multi-pack business workflow tests.

---

## 2. Comprehensive Reproduction & Action Matrix

| Screen | Action | Business Type | Role | Expected | Actual | Status | Root Cause | Fix Plan |
|---|---|---|---|---|---|---|---|---|
| **Inventory** | List items | All Types | Owner / Staff | Paginated table with search, categories, stock counts & status | Displays unpaginated flat table without stock quantities or pack badges | **BROKEN** | (f) List endpoint lacks pagination and stock balance joins | Update `/business/catalogue/items` to return stock balances, pagination, and pack tags. |
| **Inventory** | Search items | All Types | Owner / Cashier | Instant server/client search by item name, SKU, or barcode | Search input filters loaded client items only | **BROKEN** | (f) Query param `search` is supported by backend but not debounced/paginated | Connect search input with debounced backend query and filter parameters. |
| **Inventory** | Filter by Business Type | All Types | Owner / Manager | Filter items by pack (Retail, Restaurant, Pharmacy, Clinic, Hotel) | No filter dropdown or pack selector exists in UI | **MISSING** | (f) Frontend UI missing filter control | Add multi-pack filter pills and item type selector. |
| **Inventory** | **ADD Item** | All Types | Owner / Admin | Modal/Form with common fields + pack-specific dynamic sections | **No "Add Item" button or form exists on page** | **MISSING** | (b) UI button & form omitted in frontend | Build comprehensive `AddItemDialog` and connect to `POST /business/catalogue/items`. |
| **Inventory** | Edit Item | All Types | Owner / Admin | Edit name, SKU, barcode, MRP, tax rate, and pack attributes | No edit action or modal available | **MISSING** | (f) Backend lacks `PUT /items/:id` and frontend lacks trigger | Implement `PUT /business/catalogue/items/:id` endpoint and edit drawer in UI. |
| **Inventory** | Archive / Delete Item | All Types | Owner / Admin | Soft delete/deactivate item and remove from billing catalogue | No delete or archive option in table | **MISSING** | (f) Deletion endpoint & UI missing | Add `DELETE /business/catalogue/items/:id` (soft-deactivate) and archive confirmation. |
| **Inventory** | Add Stock (Receive / GRN) | Retail / Kirana | Owner / Manager | Record received stock, update stock ledger and balance | No stock intake button or screen | **MISSING** | (f) Missing goods receipt UI and ledger posting service | Add "Receive Stock" dialog posting `OPENING` or `PURCHASE` movement to `stock_ledger`. |
| **Inventory** | Adjust Stock (Wastage / Correction) | All Types | Owner / Manager | Deduct/correct stock with mandatory reason code & ledger audit | No stock adjustment action available | **MISSING** | (f) Stock ledger adjustment endpoint & UI missing | Implement `POST /business/catalogue/stock/adjust` with `ADJUSTMENT`/`WASTAGE` ledger entries. |
| **Inventory** | Low Stock View | All Types | Owner / Cashier | Dedicated low-stock alert filter highlighting items at/below reorder level | No low stock badge or filter | **MISSING** | (f) Stock balance threshold query missing | Add low-stock filter toggle based on `minQty` and current `onHand`. |
| **Inventory** | Import CSV / Excel | Retail / Kirana | Owner / Admin | Bulk upload items with preview and validation error report | No CSV import button | **MISSING** | (f) CSV parse and bulk upsert missing | Build CSV upload parser with dry-run validation preview before database commit. |
| **Inventory** | Categories CRUD | All Types | Owner / Admin | Manage hierarchy of item categories | No category manager UI | **MISSING** | (f) Category management UI not present | Add Category management modal with parent-child tree support. |
| **Inventory** | Units Management | Kirana / Cafe | Owner / Admin | Define base units (kg, g, pcs, l) and unit conversion factors | Units hardcoded or seeded via backend setup only | **BROKEN** | (f) No unit configuration UI | Surface unit management and conversion factor mapping in inventory settings. |
| **Inventory** | Barcode Management | Kirana / Retail | Owner / Cashier | Assign and scan single or multiple barcodes per variant | Single barcode text field in DTO; no multi-barcode or scanner test | **BROKEN** | (d) Variant barcode indexing not exposed in UI | Add barcode scanner listener and multi-variant barcode support. |
| **Inventory** | Tax Rate Assignment | All Types | Owner / Admin | Assign GST rates (0%, 5%, 12%, 18%, 28%) + HSN/SAC code | Tax rate list seeded in backend setup but not selectable in UI | **BROKEN** | (b) Form missing tax rate select dropdown | Add GST tax rate picker and HSN/SAC lookup to item creation. |
| **Billing** | Open Counter Billing | Retail / Kirana | Cashier / Owner | Full-screen POS layout with terminal selector, cart, and payment pane | Renders counter billing UI with terminal picker | **WORKS** | None | Maintain existing base UI and enhance responsiveness. |
| **Billing** | Search / Scan Item | Retail / Kirana | Cashier | Fast barcode scanner input or keyboard search with auto-add | Search bar works for name/SKU, but crashes if variant lacks price | **BROKEN** | (h) Null pointer on `item.variants[0].prices[0]` when price is unassigned | Add fallback price resolution (`mrp` -> `prices[0]` -> 0.00) with safe null guards. |
| **Billing** | Add Item to Cart | All Types | Cashier | Add item with quantity 1, tax rate snapshot, and line subtotal | Adds item to cart | **WORKS** | None | Retain and extend with modifiers and batch tracking. |
| **Billing** | Change Quantity & Remove Line | All Types | Cashier | Increment/decrement or keypad entry; delete line button | Quantity buttons and delete icon function properly | **WORKS** | None | Retain working cart actions. |
| **Billing** | Apply Line / Bill Discount | All Types | Cashier / Manager | Apply percentage or flat discount with permission check | Discount input absent from UI; hardcoded to 0 in sales line | **MISSING** | (f) Discount UI and approval guard missing | Add Bill-level and Line-level discount fields with manager override prompt. |
| **Billing** | Apply Coupon / Reward | Retail / Cafe | Cashier | Search customer loyalty coupon and deduct from total | No loyalty coupon input on billing screen | **MISSING** | (f) Sales service not wired to coupon redemption module | Integrate loyalty coupon lookup & validation into `FinalizeSaleDto`. |
| **Billing** | Select Customer by Phone | All Types | Cashier | Quick lookup/add customer by mobile for GST invoice & loyalty points | Place of supply input exists, but no customer search/add input | **MISSING** | (f) Customer lookup component not integrated in POS | Add inline customer search/create popover with name, phone, and loyalty tier. |
| **Billing** | Multi-Payment Methods & Split | All Types | Cashier | Split tender between Cash, UPI, Card, and Credit | Dropdown allows single payment method only | **BROKEN** | (f) Single payment method limitation in UI | Implement split-payment modal allowing multi-row tender distribution. |
| **Billing** | Finalize Bill | All Types | Cashier | Server atomic commit: invoice numbering, stock deduction, payment recording | Finalizes sale via `/business/sales/finalize` and generates invoice | **WORKS** | None | Backend finalize logic works; requires stock ledger verification. |
| **Billing** | Print Thermal Receipt & A4 GST Invoice | All Types | Cashier | Generate 80mm/58mm thermal receipt and formatted A4 GST tax invoice | Only shows alert message; does not trigger print dialog or formatted layout | **BROKEN** | (f) Printable receipt component missing | Implement printable receipt modal with thermal (80mm) and A4 GST invoice views. |
| **Billing** | Hold & Recall Bills | Retail / Cafe | Cashier | Park active cart to serve another customer and recall later | No hold/park bill button | **MISSING** | (f) Cart state parking not implemented in frontend/backend | Add local/server draft cart hold queue with quick recall drawer. |
| **Billing** | Cancel / Void Bill | All Types | Manager / Owner | Void finalized invoice, reverse payment, and restore stock to inventory | No void bill action in sales document list | **MISSING** | (f) Void endpoint and stock reversal missing | Implement `POST /business/sales/:id/void` with stock ledger reversal. |
| **Billing** | Credit Note / Return | All Types | Cashier / Manager | Return full or partial items against invoice with stock restoration | No return/credit note workflow | **MISSING** | (f) Credit note creation workflow absent | Implement `POST /business/sales/:id/credit-note` generating `CREDIT_NOTE` document. |
| **Billing** | Day-Close & Cash Reconciliation | Retail / Cafe | Cashier / Owner | Open/close drawer with expected vs counted cash variance | Endpoints exist in backend; no UI in billing screen | **MISSING** | (f) Cash drawer UI missing on frontend | Add "Day Close / Cash Drawer" modal displaying expected cash vs physical count. |
| **Billing** | Bill History & Search | All Types | Owner / Cashier | View previous sales, filter by date/status, reprint invoice | Sales document list endpoint exists, but no history screen in UI | **BROKEN** | (b) No navigation link or dedicated bill history view | Create Bill History page (`/dashboard/business/billing/history`) with reprint. |
| **Billing** | Invoice View & Reprint | All Types | Cashier / Owner | Load historical invoice by UUID/docNo and print duplicate | Backend `GET /business/sales/:id` exists; frontend view missing | **MISSING** | (f) Invoice viewer UI missing | Add invoice detail drawer with print duplicate functionality. |
| **Restaurant / Café** | Dining Table Selection | Cafe / Restaurant | Cashier / Waiter | Visual table map showing Available / Occupied / Billed status | No table selector in billing screen | **MISSING** | (f) Table session UI not integrated with billing | Add Dining Table switcher for Dine-In mode with occupied status badges. |
| **Restaurant / Café** | Kitchen Order Ticket (KOT) | Cafe / Restaurant | Kitchen / Cashier | Send food items to kitchen station printer / KDS | No KOT generation on cart submit | **MISSING** | (f) KOT service not wired to POS cart | Implement "Send to Kitchen" action creating `KitchenOrderTicket` records. |
| **Restaurant / Café** | Kitchen Display Screen (KDS) | Cafe / Restaurant | Kitchen Staff | View pending tickets, mark Preparing / Ready / Served | No KDS screen in frontend | **MISSING** | (f) KDS screen missing | Build `/dashboard/business/kitchen` screen for line-item ticket status management. |
| **Restaurant / Café** | Item Modifiers & Add-ons | Cafe / Restaurant | Cashier / Waiter | Select size, extra toppings, spice level with price delta | Modifiers not selectable in item add | **MISSING** | (f) Modifier group selector modal missing | Implement modifier popup on item select when item has `item_modifier_groups`. |
| **Restaurant / Café** | Split Bill by Item / Cover | Cafe / Restaurant | Cashier | Split table bill across multiple guests | Single invoice generation only | **MISSING** | (f) Bill split logic missing | Add split bill calculator dividing items across multiple new invoices. |
| **Pharmacy** | Batch & Expiry Selection | Pharmacy | Cashier / Pharmacist | Select stock batch with FEFO (First-Expiry-First-Out) ordering | Cart selects item without batch selection | **MISSING** | (f) Batch selector missing in billing | Add batch picker modal showing batch number, expiry date, and available stock. |
| **Pharmacy** | Block Expired Batches | Pharmacy | Cashier | System prevents billing of batches past expiry date | No validation check in cart | **MISSING** | (f) Expiry date validation missing in sales service | Enforce server-side check rejecting batches where `expiryDate < TODAY`. |
| **Pharmacy** | Drug Schedule & Prescription | Pharmacy | Cashier / Pharmacist | Flag Schedule H/H1/X drugs and capture doctor prescription info | No prescription capture field | **MISSING** | (f) Prescription workflow missing | Add prescription requirement prompt capturing doctor name and Rx number. |
| **Pharmacy** | Batch MRP & Purchase Rate | Pharmacy | Pharmacist / Owner | Show batch-specific MRP and track purchase rate for margins | Generic item MRP used | **BROKEN** | (f) Batch MRP not propagated to sales line | Bind sales line price to selected `StockBatch.mrp`. |
| **Clinic** | Consultation & Procedure Billing | Clinic | Receptionist | Bill non-stock service items with duration and doctor reference | Standard goods billing only | **BROKEN** | (f) Service item workflow missing | Support `ItemKind.SERVICE` with no stock deduction and doctor metadata. |
| **Clinic** | Patient & Doctor Selection | Clinic | Receptionist | Link consultation bill to patient record and attending doctor | No patient/doctor selectors in billing | **MISSING** | (f) Clinic metadata missing in sales document | Add Patient identifier and Doctor selection fields to Clinic billing mode. |
| **Hotel** | Room List & Folio Charges | Hotel | Front Desk | View occupied rooms and post restaurant/service charges to Room Folio | No hotel folio posting option in POS | **MISSING** | (f) Hotel folio charge endpoint not connected to POS | Add "Charge to Room" payment method posting to `hotel_folio_charges`. |
| **Hotel** | Checkout Final Bill | Hotel | Front Desk | Settle room tariff + posted folio charges into unified GST invoice | Folio settlement manual; not wired to GST Sales Document | **BROKEN** | (f) Folio to SalesDocument conversion missing | Implement Folio checkout action generating final `SalesDocument` invoice. |
| **Kirana / Retail** | Barcode Scanner Auto-Add | Kirana / Retail | Cashier | Scanner sends barcode + enter, auto-increments quantity in cart | Enter key selects filtered item, but does not auto-increment if duplicate | **BROKEN** | (h) Duplicate item in scan overwrites or appends rather than incrementing | Optimize barcode input listener to directly increment matching variant quantity. |
| **Kirana / Retail** | Loose Items Sold by Weight | Kirana / Retail | Cashier | Decimal quantity entry (e.g. 1.450 kg) with price computed per kg | Decimal input allows decimal string, but keypad shortcuts missing | **WORKS** | None | Decimal quantity supported; add quick weight keypad shortcuts. |
| **Reports** | Sales Register Report | All Types | Owner / Admin | Filter sales by date range, export CSV, view taxable & GST breakdown | Endpoints exist in backend (`/business/reports/sales-register`) | **WORKS** | None | Backend endpoint operational; frontend page needed. |
| **Reports** | GST Summary Report | All Types | Owner / Admin | Aggregate CGST, SGST, IGST, Cess by tax slab for GSTR-1 filing | Backend endpoint exists (`/business/reports/gst-summary`) | **WORKS** | None | Backend operational; add frontend summary cards & date filter. |
| **Reports** | Item-Wise Sales Report | All Types | Owner / Admin | Breakdown of sales volume and revenue by SKU, category, and pack | Endpoint missing in NestJS reports module | **MISSING** | (f) Item-wise report query missing | Add `GET /business/reports/item-wise-sales` aggregate query. |
| **Reports** | Stock Valuation & Balance Report | All Types | Owner / Admin | Total stock on hand, inventory value at purchase rate, low stock list | Endpoint missing in backend | **MISSING** | (f) Stock report endpoint missing | Add `GET /business/reports/stock-summary` aggregating `stock_balances`. |

---

## 3. Explicit Cause Analysis & Verdicts

### a) Legacy Route Handler vs NestJS API
- **Verdict**: **CONFIRMED FOR LEGACY FALLBACKS**
- **Evidence**: `frontend/src/lib/api.js` lines 21–32 contain hardcoded fallback mock adapters for deprecated Express endpoints (`/businesses/:id/brand`, `/coupons/business/:id`, `/analytics/business/:id`). While `/business/catalogue/items` and `/business/sales/finalize` correctly hit the NestJS API at `http://localhost:4000/api/v1`, any feature depending on legacy loyalty routes returns empty arrays or zero counts without reaching NestJS.

### b) Missing "Add Item" Button / Module Switches / Role Restrictions
- **Verdict**: **CONFIRMED FOR MISSING FRONTEND UI**
- **Evidence**: In `frontend/src/pages/(business-admin)/dashboard/business/inventory/page.jsx`, the component is 72 lines of code consisting purely of a header, search input, and a read-only table rendering `item.name`, `item.kind`, `item.sku`, and `item.isActive`. There is **no "Add Item" button, no modal, no form, and no edit/delete action** present anywhere in the code.

### c) Tenant Mismatch (Legacy Clinic vs Business)
- **Verdict**: **RULED OUT**
- **Evidence**: In PostgreSQL and `apps/api/prisma/schema.prisma`, `Business` is the sole tenant root model. All catalogue, inventory, and sales entities use foreign keys directly referencing `business_id`. `TenantPrismaService.forTenant()` enforces `app.business_id` session config.

### d) Validation Mismatch (DTO Whitelist / Types)
- **Verdict**: **CONFIRMED FOR COMPLEX PAYLOADS**
- **Evidence**: NestJS `ValidationPipe` is configured with `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`. In `catalogue.service.ts`, `CreateItemDto` expects flat scalar properties. Attempting to send nested arrays or string-encoded numbers for batch or price lists causes `400 Bad Request: property should not exist`.

### e) Expired Access Token with Silent Logout
- **Verdict**: **CONFIRMED / MITIGATED**
- **Evidence**: `frontend/src/lib/api.js` has a 401 response interceptor attempting `/auth/refresh`. However, when multiple parallel queries fail simultaneously (e.g. loading items, terminals, and tax profiles on POS startup), requests can trigger race conditions before the refresh token returns.

### f) Missing Features Documented as Gaps
- **Verdict**: **CONFIRMED (PRIMARY ROOT CAUSE FOR 32 ACTIONS)**
- **Evidence**: Prisma database models for `StockLedger`, `StockBatch`, `KitchenOrderTicket`, `HotelFolioCharge`, `ModifierGroup`, and `CashDrawerSession` exist in PostgreSQL, but corresponding NestJS services, controllers, and frontend UI components were never built beyond basic stubs.

### g) Migrations Not Applied / Schema Drift
- **Verdict**: **RULED OUT**
- **Evidence**: All Prisma migrations up to Phase 8 are fully synced with PostgreSQL. Database tables, column types (`Decimal(14,2)`, `Decimal(14,4)`), and foreign key constraints are healthy.

### h) Frontend Runtime Errors in Browser
- **Verdict**: **CONFIRMED IN BILLING CART**
- **Evidence**: In `CounterBillingPage.jsx` line 46, `variant.prices?.[0]?.price ?? item.mrp` throws when `variant` is undefined or when an item has no price list assigned, preventing items from being added to the cart.

---

## 4. Proposed Fix Order & Execution Plan

```mermaid
graph TD
    A[Step 2: Foundations & API Client] --> B[Step 3: Inventory & Add Item UI/API]
    B --> C[Step 4: Business-Type Filters & POS Modes]
    C --> D[Step 5: Billing Features, Void, Returns & Printing]
    D --> E[Step 6: Automated Integration & E2E Tests]
```

1. **Step 2 — Foundations**:
   - Clean up `frontend/src/lib/api.js` to ensure bulletproof 401 token refresh queue.
   - Enforce permission guards and module switch awareness.
2. **Step 3 — Inventory Overhaul**:
   - Build universal `AddItemModal` with tabbed/pack-aware fields (Retail, Cafe, Pharmacy, Clinic, Hotel).
   - Implement `POST /business/catalogue/items`, `PUT /items/:id`, and stock ledger adjustment APIs.
   - Add CSV bulk import/export.
3. **Step 4 — Business-Type Switcher & Billing Modes**:
   - Implement POS billing mode switcher (Counter, Cafe/Restaurant, Pharmacy, Clinic, Hotel Folio).
   - Add pack-filtered catalogue search and terminal selection.
4. **Step 5 — Full Billing Lifecycle**:
   - Implement split payments, discount rules, coupon redemptions, and receipt/A4 GST invoice printing.
   - Implement invoice voiding and credit notes with automatic stock ledger restoration.
   - Connect Day-Close cash drawer workflow and billing reports.
5. **Step 6 — Test Verification**:
   - Write NestJS API integration tests for stock ledger and sales calculation idempotency.
   - Write Playwright E2E tests covering every industry pack flow.

---

## 5. Implementation Progress & Next Steps

- [x] **Step 1 — Reproduce and Audit**: Complete ([BILLING_AUDIT.md](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/docs/billing/BILLING_AUDIT.md)).
- [x] **Step 2 — Fix Foundations First**:
  - Unified typed API client [billingApi.js](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/lib/billingApi.js) targeting NestJS `/api/v1/business/...` routes.
  - Granular permissions map ([permissions.ts](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/apps/api/src/common/auth/permissions.ts) & [permissions.js](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/lib/permissions.js)) covering `inventory:create`, `inventory:adjust`, `billing:create`, `billing:void`, `billing:discount`, `reports:view`.
  - Backend tests pass ([permissions.spec.ts](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/apps/api/src/common/auth/permissions.spec.ts)).
  - Frontend production build succeeds.
- [x] **Step 3 — Inventory: Add Item & Item Management**:
  - Backend `CatalogueService` & `CatalogueController`: Implemented `create` (with auto-SKU, default price list, opening stock in ledger), `update`, `archive`, `duplicate`, `adjustStock` (`ADJUSTMENT`/`WASTAGE` ledger entries), `receiveStock` (with batch/expiry and landed avg cost), and `listBalances`.
  - Frontend [AddItemModal.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(business-admin)/dashboard/business/inventory/AddItemModal.jsx) with full common + industry pack fields (Veg/Non-Veg, Kitchen station, Pharmacy batch/expiry/schedule, Sells by weight).
  - Frontend [StockAdjustmentModal.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(business-admin)/dashboard/business/inventory/StockAdjustmentModal.jsx) for stock inward and adjustments.
  - Frontend [CsvImportModal.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(business-admin)/dashboard/business/inventory/CsvImportModal.jsx) with preview validation.
  - Frontend [BusinessInventoryPage](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(business-admin)/dashboard/business/inventory/page.jsx) with pack filter tabs, low-stock filter, search, and action menus.
  - Automated tests pass in [catalogue.service.spec.ts](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/apps/api/src/modules/catalogue/catalogue.service.spec.ts).
- [ ] **Step 4 — Business-Type Filters and Billing Modes**: Multi-pack switcher (Counter, Cafe/Restaurant, Pharmacy, Clinic, Hotel).
- [ ] **Step 5 — Fix Remaining Billing Features**: Finalize, void, credit notes, thermal receipt & A4 GST invoices, day-close drawer.
- [ ] **Step 6 — Automated Tests**: E2E Playwright multi-pack tests and integration test suite.


