# Platform Application Master Reference (`application.md`)

> **Comprehensive feature documentation for the HeyLane Unified Business & POS Platform.**  
> Covers Web Application, Business Admin Portal, POS Engines, F&B Restaurant Tools, Hotel PMS, Supply Chain & Inventory, Loyalty & Marketing, Native Flutter Mobile App, Super Admin, and Backend APIs.

---

## 1. High-Level System Architecture

| Component | Technology | Role & Deployment |
|---|---|---|
| **API Backend** | **NestJS 2.0 (Fastify, TypeScript, Prisma ORM)** | Unified modular REST API running on `http://localhost:4000/api/v1`. Exposes identity, tenancy, branches, sales billing, catalogue, restaurant, hotel PMS, and customer endpoints. |
| **Database** | **PostgreSQL (`dlv_db`)** | Production relational database featuring **104 Prisma models** with relational integrity, UUIDv7 primary keys, and multi-tenant schema isolation. |
| **Cache & Queue** | **Redis (Port 6379 / 6380)** | In-memory session store, distributed mutex locks, and outbox event queue. |
| **Web Frontend** | **React 18 + Vite + TailwindCSS** | High-performance Single Page Application (SPA) with lazy-loaded route chunks, AppShell layout, PosLayout, and Fullscreen KDS view. |
| **Customer Mobile App** | **Flutter (Dart 3.x, Riverpod, GoRouter, Drift SQLite)** | Cross-platform Android & iOS customer app for digital loyalty passbooks, offline QR presentation, table ordering, and hotel reservations. |

---

## 2. Authentication, Onboarding & Tenancy Foundation

### 2.1 Access Management & Security
* **Email & Password Login (`/auth/login`, `/login`)**: Fastify-backed authentication with argon2id password hashing, single-flight refresh token interceptor, and secure JWT cookies.
* **Business Registration Wizard (`/onboarding/create-business`, `/register-business`)**:
  * Multi-step self-onboarding wizard.
  * Captures business name, slug, industry category (Retail, Dining, Lodging, Healthcare), GSTIN, and currency defaults.
* **Onboarding Overview & Guided Checklist (`/onboarding/overview-flow`, `/onboarding/getting-started`)**: Step-by-step progress checklist for new merchants (Set up menu, add first branch, configure loyalty rewards, test first sale).
* **Multi-Branch Tenant Isolation (`/settings/branches`, TopBar)**:
  * Seamless branch switching in the top navigation header.
  * Branch-level GSTIN, location coordinates, and address management.

---

## 3. Executive & Operational Dashboards

### 3.1 Executive Leadership Dashboard (`/dashboard`, `/dashboard/business`)
* **KPI Metrics**: Gross sales revenue, total transaction volume, Average Order Value (AOV), footfall count, and active loyalty members.
* **Payment Mode Breakdown**: Real-time sales splits across Cash, UPI QR, Cards, and Split tenders.
* **Best-Seller Leaderboard**: High-velocity items ranked by revenue and quantity sold.
* **Interactive Revenue Charts**: Recharts line/area charts visualizing weekly, monthly, and yearly sales performance.

### 3.2 Today Operations Dashboard (`/dashboard/today`)
* **Real-time Live Counters**: Current shift sales, pending kitchen orders, open hotel folios, and checked-in loyalty members.
* **Immediate Operational Alerts**: Low-stock warnings, unpaid table bills, and pending customer loyalty approvals.

### 3.3 Multi-Branch Comparison Dashboard (`/dashboard/branches-comparison`)
* Side-by-side branch benchmarks comparing sales, transaction count, average ticket size, and customer retention across outlets.

---

## 4. Point of Sale (POS) & Counter Billing Engines

### 4.1 General Counter Billing POS (`/pos/counter`)
* **Layout**: Optimized 62% item catalog / 38% live billing register split.
* **Barcode Scanner Integration (F2 shortcut)**: Instant SKU/barcode lookup with autofocus input.
* **Quick Speed-Keys Strip**: One-click frequent tap buttons for rapid counter punch during rush hours.
* **Cart Calculations**: Real-time subtotal, line discounts, points redemption deduction, 5% GST (CGST + SGST split), and rounding off.
* **Bill Hold & Recall (F7 shortcut)**: Park active carts into held queues and restore instantly for multi-customer queues.
* **Multi-Tender Settlement**: Cash calculation with change due, UPI dynamic QR presentation, and Card terminals.
* **Invoice Generation**: Dispatches `POST /api/v1/business/sales` to create official tax invoices stored directly in PostgreSQL `sales_documents`.

### 4.2 Fast Billing POS Terminal (`/pos/terminal`)
* **Operational Modes**: One-click mode toggle between **Dine-In**, **Takeaway**, **Room Service**, and **Delivery**.
* **Table Assignment**: Dynamic table tagging (e.g. `T-01`, `T-04`).
* **KOT Dispatch**: One-click kitchen ticket creation before settlement.

### 4.3 Pharmacy Billing POS (`/pos/pharmacy`)
* **Batch & Lot Tracking**: Select specific item batch numbers with visible manufacturing and expiration dates.
* **Schedule H / H1 Drug Warnings**: Regulatory indicator tags for controlled pharmaceutical items.
* **Patient & Doctor Prescription Entry**: Capture patient name and prescribing doctor registration number.

### 4.4 Clinic & Consultation POS (`/pos/clinic`)
* **OPD Consultation Billing**: Select doctor, appointment slot, and consultation fee slab.
* **Patient Directory Integration**: Auto-suggest returning patients with medical history lookup.

### 4.5 Offline POS Billing Engine (`/pos/offline-banner`)
* **IndexedDB Local Storage**: Automatically queues sales when network connection drops.
* **Auto-Reconnection Sync**: Background replay queue pushing cached bills to `POST /api/v1/business/sales` once connectivity restores.

---

## 5. Restaurant, Bar & F&B Operations

### 5.1 Floor Plan & Table Management (`/restaurant/tables`)
* **Interactive Floor Grid**: Visual table layout with seat capacities and section filters (Main Dining, AC Hall, Rooftop, Terrace).
* **Live Table Status**: Color-coded states — **Vacant (Green)**, **Occupied (Blue)**, **Billed (Amber)**, **Reserved (Purple)**.
* **Table Operations**: Table transfers, bill merging across tables, and active dining timers.

### 5.2 Waiter Table Order Taking (`/restaurant/tables/:id/order`)
* Touch-friendly digital menu categorized by Appetizers, Main Course, Beverages, Breads, and Desserts.
* Course assignment (Starter, Main, Dessert) with custom preparation notes (e.g., *"less spicy"*, *"no onion"*).

### 5.3 Kitchen Display System — KDS (`/restaurant/kds`)
* **Dedicated Fullscreen Layout**: Dark-mode, high-contrast kitchen screen.
* **Live Ticket Cards**: Chronological order tickets with order number, table ID, items, and preparation notes.
* **Aging & Urgency Timers**: Visual warning chips when an order exceeds standard kitchen prep thresholds (>15 mins).
* **Station Actions**: One-click "Mark Ready", item strike-through, and ticket completion.

### 5.4 Live Orders Kanban Board (`/restaurant/live-orders`)
* 4-column operational Kanban tracking orders through:
  `Incoming / Placed` $\rightarrow$ `In Preparation` $\rightarrow$ `Ready for Pickup / Serving` $\rightarrow$ `Dispatched / Delivered`.

---

## 6. Hotel Property Management System (PMS) & Lodging

### 6.1 Hotel Front Desk Operations (`/hotel/front-desk`, `/hotel/front-desk/today`)
* Central operational desk tracking arrivals, departures, in-house guests, and available rooms.
* Quick check-in modal and instant room keycard assignment.

### 6.2 Room Tape Chart (`/hotel/tape-chart`)
* Multi-day Gantt timeline grid displaying all rooms across floors with visual reservation bars, guest names, and stay durations.

### 6.3 Room Types & Inventory Directory (`/hotel/rooms-types`)
* Management of room inventory: Deluxe Room, Super Deluxe, Presidential Suite, Executive Suite.
* Configuration of max occupants, bed types, base tariffs, and room amenities.

### 6.4 Rates & Dynamic Availability Matrix (`/hotel/rates-availability`, `/hotel/rates/bulk-update`)
* Calendar-based rate management matrix.
* Bulk rate adjustments, weekend surge pricing, and date blocking.

### 6.5 Guest Bookings, Folios & Check-Out (`/hotel/bookings`, `/hotel/bookings/:id/folio`)
* Detailed reservation view with guest identification (Aadhaar/Passport/Driving License).
* **Live Guest Folio**: Itemized charges including room tariff, restaurant room service orders, and laundry expenses.
* **Settlement**: Advance payment tracking, balance collection, and final tax invoice generation on check-out.

### 6.6 Housekeeping Board (`/hotel/housekeeping`)
* Room cleaning task management: **Clean**, **Dirty / Needs Cleaning**, **Inspected**, and **Out of Service**.
* Staff assignment and maintenance reporting.

### 6.7 Hotel Performance Analytics (`/reports/hotel`)
* Real-time calculation of key hospitality metrics:
  * **Occupancy Rate (%)**
  * **RevPAR (Revenue Per Available Room)**
  * **ADR (Average Daily Rate)**

---

## 7. Inventory, Supply Chain, Suppliers & Expiry Tracking

### 7.1 Items & SKU Master Directory (`/inventory/items`, `/inventory/items/new`)
* Complete catalog item creation: Name, Barcode/UPC, HSN/SAC code, Category, Cost Price, and MRP.
* Classification tags: Product, Service, Raw Material, Food, Medicine.
* Dietary tags: Vegetarian, Non-Vegetarian, Alcohol.
* **Bulk CSV Import**: High-volume spreadsheet upload for thousands of catalog items with schema validation.

### 7.2 Stock Balances & Valuation (`/inventory/stock`)
* Live physical stock count across outlets and storage locations.
* Reorder level thresholds with visual low-stock warning chips.
* Inventory valuation reports (FIFO / Weighted Average Cost).

### 7.3 Stock Adjustments & Write-Offs (`/inventory/stock/adjust`)
* Reason-coded inventory write-offs: Wastage, Expiry, Breakage, Theft, Audit Variance, Complimentary.

### 7.4 Suppliers Master (`/inventory/suppliers`)
* Vendor directory with contact person, phone, email, GSTIN, payment terms (Net 15, Net 30), and ledger balance.

### 7.5 Purchase Orders & Goods Receipt Note — GRN (`/inventory/purchases`, `/inventory/grn`)
* Procurement workflow: PO creation $\rightarrow$ Goods Receipt against PO $\rightarrow$ Stock ledger increment $\rightarrow$ Supplier invoice ledger.

### 7.6 Pharmacy & Perishable Expiry Tracking (`/inventory/expiry`)
* Near-expiry alerts categorized into: Expiring in 30 Days, 60 Days, 90 Days, and Expired.

---

## 8. Customer Loyalty, Rewards & Marketing Automations

### 8.1 Customer Loyalty Directory (`/customers`, `/customers/loyalty`, `/customers/:id`)
* Central customer profiles with phone numbers, lifetime visits, total spend, points balance, and loyalty tier badges (Bronze, Silver, Gold, Platinum).
* Full audit trail of points earned via purchases and redeemed for rewards.

### 8.2 Digital Stamp Cards & Vouchers (`/loyalty/coupons`, `/loyalty/rewards`)
* Configurable reward rules: Points per rupee spent (e.g. ₹100 = 10 pts) or visits-based stamp cards.
* Voucher catalog with point thresholds, validity dates, and redemption limits.

### 8.3 In-Store QR Check-Ins & Staff Approvals (`/loyalty/checkins`, `/loyalty/approvals`)
* Customer in-store visit check-in queue with staff confirmation buttons to award visit stamps.

### 8.4 Marketing Campaigns & Promo Blasts (`/marketing/campaigns`)
* Promotional SMS and WhatsApp broadcast tool targeting customer segments (e.g. Inactive for 30 days, VIP spenders, Birthday club).

### 8.5 Customer Review Booster (`/marketing/reviews`)
* Generates branded Google Review QR posters for counters.
* Directs customers to leave 5-star ratings with AI-assisted review prompts.

---

## 9. Enterprise Governance, Staff Roles & System Settings

### 9.1 Staff Directory & Role Access (`/settings/staff`)
* Connected directly to PostgreSQL `memberships` and `staff_invites`.
* **Standardized Roles**:
  * **Owner**: Full platform authority.
  * **Manager**: Store operations, inventory, and reports.
  * **Cashier**: POS billing and customer lookup.
  * **Kitchen**: KDS order tracking.
  * **Front Desk**: Hotel PMS and room folios.
  * **Auditor**: Read-only access to sales, GST reports, and audit logs.
* **Security Credentials**: 4-digit numeric quick-PINs for rapid POS switching and email invitation links.

### 9.2 Operational Modules Toggles (`/settings/modules`)
* Dynamic module activation per business type:
  * Restaurant / F&B Module
  * Hotel PMS Module
  * Retail Billing Module
  * Pharmacy Module
  * Clinic Module

### 9.3 Thermal Printers & POS Hardware (`/settings/printers`)
* Setup for 80mm and 58mm thermal receipt printers via USB, Bluetooth, or Network IP.
* Configurable kitchen KOT routing and automatic cash drawer kick pulses.

### 9.4 System Audit Log & Tamper-Evident Trail (`/settings/audit`)
* Connected to PostgreSQL `audit_logs`.
* Records user actions, IP addresses, entity changes (before/after payloads), timestamps, and request IDs.

### 9.5 Command Palette (`/shared/command-palette`)
* Global quick-action overlay (accessible via `Ctrl + K` or `Cmd + K`) for instant search across all pages, catalog items, and shortcuts.

---

## 10. Native Customer Mobile Application (`mobile/customer_app`)

The native mobile app is located in [`mobile/customer_app`](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/mobile/customer_app) and built with **Flutter (Dart 3.x)**.

### Mobile Feature Matrix
1. **Auth & Onboarding**: Phone OTP verification, language selection (English, Hindi, regional), and profile setup.
2. **Customer Home (`/home`)**: Aggregate loyalty wallet points, active stamp cards, flash coupons, and store shortcuts.
3. **QR Check-In Scanner (`/scan`)**: Camera barcode/QR scanner (`mobile_scanner`) with GPS geofence validation to prevent remote fraud.
4. **Digital Loyalty Passbook (`/wallet`)**: Digital membership cards for enrolled stores. Features **Screen Wakelock** and **Auto-Brightness** for seamless scanning at merchant POS terminals.
5. **BharatPerks Rewards (`/rewards`)**: Points redemption catalog generating single-use countdown QR vouchers.
6. **Table QR Ordering (`/order`)**: Contactless dine-in ordering — customer scans table QR, browses categories (Veg/Non-Veg), builds cart, and tracks preparation in real-time.
7. **Hotel Lodging & Stays (`/hotel`, `/trips`)**: Search stays, calendar date/guest picker, room selection, instant reservation confirmation, and "My Trips" dashboard.
8. **Nearby Merchant Discovery (`/explore`, `/nearby`)**: OpenStreetMap (`flutter_map`) displaying pins for nearby enrolled businesses with distance filters and directions launcher.
9. **Ratings & Reviews (`/reviews`)**: Rate visit (dining/retail) or rate stay (hotel) flows.
10. **Offline Capability**: Encrypted SQLite database (`drift`) with PRAGMA cipher caching membership passes offline.

---

## 11. Platform Super Admin & Partner Program

* **Super Admin Dashboard (`/dashboard/super`)**: Platform-wide metrics, active tenant counts, MRR, and system health.
* **Tenant Management (`/dashboard/super/businesses`)**: Activate, suspend, or upgrade business subscriptions.
* **Fraud Detection & Security (`/dashboard/super/fraud`)**: Flag duplicate check-in anomalies and abnormal point spikes.
* **Creator / Partner Program (`/partner-program`, `/dashboard/creator`, `/dashboard/super/creators`)**: Referral link generation, click tracking, merchant onboarding commissions, and payout ledger.

---

## 12. Master Frontend Routes & Endpoints Quick Reference

| Route Path | Page Description | Primary Layout | API Endpoints Called |
|---|---|---|---|
| `/dashboard` | Executive Sales & Operations Dashboard | `AppShell` | `GET /business/sales`, `GET /branches` |
| `/dashboard/today` | Real-Time Shift Operations | `AppShell` | `GET /business/sales`, `GET /tenancy/current` |
| `/pos/counter` | General POS Billing Register | `PosLayout` | `GET /business/catalogue/items`, `POST /business/sales` |
| `/pos/terminal` | Fast Touch POS Terminal | `PosLayout` | `GET /business/catalogue/items`, `POST /business/sales` |
| `/pos/pharmacy` | Batch & Expiry Pharmacy Billing | `PosLayout` | `GET /business/catalogue/items`, `POST /business/sales` |
| `/restaurant/tables` | Floor Plan & Dining Tables | `AppShell` | `GET /business/restaurant/setup` |
| `/restaurant/kds` | Kitchen Display System | `FullscreenLayout` | `GET /business/restaurant/kitchen`, `PATCH /kitchen/:id` |
| `/hotel/front-desk` | Hotel PMS Front Desk & Arrivals | `AppShell` | `GET /business/hotel/properties`, `GET /hotel/bookings` |
| `/hotel/tape-chart` | Multi-Room Timeline Chart | `AppShell` | `GET /business/hotel/properties` |
| `/hotel/rates-availability`| Dynamic Pricing & Rates Matrix | `AppShell` | `GET /business/hotel/properties` |
| `/inventory/items` | Master Items & Catalog Directory | `AppShell` | `GET /business/catalogue/items`, `POST /catalogue/items` |
| `/inventory/stock` | Stock Valuation & Balances | `AppShell` | `GET /business/catalogue/stock/balances` |
| `/customers` | Customer Loyalty Directory | `AppShell` | `GET /tenancy/current`, `GET /customer/dashboard` |
| `/settings/staff` | Staff Directory & Access Control | `AppShell` | `GET /tenancy/staff`, `POST /tenancy/staff/invite` |
| `/settings/modules` | Operational Modules Switcher | `AppShell` | `GET /tenancy/modules`, `POST /tenancy/modules` |
| `/settings/audit` | System Audit Log & Trail | `AppShell` | `GET /tenancy/audit-logs` |

---

*Document generated and validated against the production codebase — October 2026.*
