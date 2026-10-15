# Complete Platform Architecture, Feature Catalog & API Integration Blueprint
**Platform**: Klyro / Digital Loyalty Voucher SaaS (Multi-Tenant Enterprise Operating System for Retail, F&B, Hotel PMS, Pharma, Loyalty & Clinic Services)  
**Document Updated**: October 2026  
**File**: `new.md`  

---

## Table of Contents
1. [Executive Summary & Monorepo Architecture](#1-executive-summary--monorepo-architecture)
2. [Global Application Layouts & Navigation Architecture](#2-global-application-layouts--navigation-architecture)
3. [End-to-End Feature Catalog (Every Module, Big & Small)](#3-end-to-end-feature-catalog-every-module-big--small)
   - [3.1 Authentication, Onboarding & Identity Lifecycle](#31-authentication-onboarding--identity-lifecycle)
   - [3.2 Executive & Real-Time Analytics Dashboards](#32-executive--real-time-analytics-dashboards)
   - [3.3 Retail & Specialized POS Counter Billing](#33-retail--specialized-pos-counter-billing)
   - [3.4 Restaurant, Dining Tables & Kitchen Display System (KDS)](#34-restaurant-dining-tables--kitchen-display-system-kds)
   - [3.5 Hotel Property Management System (PMS) & Front Desk](#35-hotel-property-management-system-pms--front-desk)
   - [3.6 Inventory, Supply Chain, Suppliers & Expiry Tracking](#36-inventory-supply-chain-suppliers--expiry-tracking)
   - [3.7 Customer CRM, Loyalty Tiers, Points & Vouchers](#37-customer-crm-loyalty-tiers-points--vouchers)
   - [3.8 Marketing Broadcast Campaigns & Reviews Management](#38-marketing-broadcast-campaigns--reviews-management)
   - [3.9 System Configuration, Roles, Hardware & Audit Logs](#39-system-configuration-roles-hardware--audit-logs)
   - [3.10 Customer Web Portal & Self-Service Experience](#310-customer-web-portal--self-service-experience)
   - [3.11 Super Admin SaaS Management & Billing Console](#311-super-admin-saas-management--billing-console)
   - [3.12 Creator & Influencer Partner Program](#312-creator--influencer-partner-program)
   - [3.13 Flutter Mobile Customer App Features](#313-flutter-mobile-customer-app-features)
4. [Universal UI Components, Utilities & Developer Shell](#4-universal-ui-components-utilities--developer-shell)
5. [Complete Frontend-to-Backend API Mapping Matrix](#5-complete-frontend-to-backend-api-mapping-matrix)
6. [Offline Sync, Idempotency & Financial Concurrency](#6-offline-sync-idempotency--financial-concurrency)
7. [System Verification & Verification Evidence](#7-system-verification--verification-evidence)
8. [Comprehensive Technology Stack, Libraries & Dependencies](#8-comprehensive-technology-stack-libraries--dependencies)
   - [8.1 Backend API Stack (apps/api)](#81-backend-api-stack-appsapi)
   - [8.2 Frontend Web Stack (frontend)](#82-frontend-web-stack-frontend)
   - [8.3 Mobile Application Stack (mobile/customer_app)](#83-mobile-application-stack-mobilecustomerapp)
   - [8.4 Monorepo, Database & Tooling Architecture](#84-monorepo-database--tooling-architecture)

---

## 1. Executive Summary & Monorepo Architecture

The platform is an enterprise-grade multi-tenant software suite that powers distinct business archetypes with unified data storage, multi-outlet synchronization, and real-time operations.

```
d:\Logisaar-product\Digital Loyalty Voucher SaaS\
├── apps/
│   └── api/                    # Primary NestJS 10 + Fastify Production Backend (:4000)
│       ├── prisma/             # Authoritative schema (schema.prisma) & migrations
│       └── src/
│           ├── common/         # JWT, Permissions Guards, RLS & Exception Filters
│           ├── config/         # Environment, Database & JWT secrets
│           └── modules/        # 13 Domain Modules (identity, sales, hotel, etc.)
├── frontend/                   # React 18 + Vite 5 SPA (:3000)
│   └── src/
│       ├── components/         # Design system tokens, layouts, cards & tables
│       ├── config/             # sidebarConfig.js (permissions & navigation)
│       ├── contexts/           # Auth, Cart, Language & Session contexts
│       ├── lib/                # api.js (Axios client + token refresh queue)
│       ├── pages/              # 40+ Route pages across all business domains
│       └── routes/             # klyroRoutes.jsx (declarative route matrix)
├── mobile/
│   └── customer_app/           # Flutter 3.47 native customer app (Riverpod + Drift)
├── backend/                    # Legacy Express backend (reference code)
└── packages/                   # Shared types, contracts & OpenAPI specification
```

---

## 2. Global Application Layouts & Navigation Architecture

The web application uses 4 distinct layouts tailored to the operational scenario:

1. **`AppShell` Layout**:
   - **Auto-Collapsing / Hover-Expanding Sidebar**: Collapses to a 68px mini icon rail and expands to 256px on hover or pin.
   - **TopBar**: Dynamic breadcrumbs, offline sync badge, quick jump search bar (`Ctrl+K`), New Bill shortcut (`F2`), multi-branch switcher dropdown, notifications bell with live badge count, and user profile drawer.
   - **Command Palette (`CommandPalette.jsx`)**: Global spotlight modal for fast fuzzy navigation across all screens, bills, and customers.
   - **Notifications Drawer (`NotificationsPanel.jsx`)**: Slide-out tray for real-time order alerts, low-stock warnings, and staff activity.
   - **Developer Toolbar (`DevToolbar.jsx`)**: Floating development pill to instantly switch simulated roles (`OWNER`, `MANAGER`, `CASHIER`, `WAITER`, `HOTEL_FRONTDESK`), toggle operational modules on/off, switch branches, and simulate offline connectivity.
2. **`PosLayout`**: High-focus, distraction-free layout with sticky header, high contrast typography, and full keyboard-first bindings (`F2` search, `F7` hold, `F12` tender).
3. **`FullscreenLayout`**: Dedicated dark-mode UI for kitchen wall displays (KDS) and queue order boards.
4. **`AuthLayout`**: Split-screen brand layout with promotional cards, registration wizards, and onboarding checklists.

---

## 3. End-to-End Feature Catalog (Every Module, Big & Small)

### 3.1 Authentication, Onboarding & Identity Lifecycle
- **Unified Login (`/login`, `/auth/login`)**: Supports email/password credentials or phone OTP login. Automatically redirects users based on role (`SUPER_ADMIN`, `BUSINESS_ADMIN`, `CUSTOMER`).
- **Business Registration Wizard (`/register-business`, `/onboarding/create-business`)**: Step-by-step onboarding capturing business name, industry archetype (Retail, F&B, Hotel, Clinic, Pharma), GSTIN, currency, and initial outlet address.
- **Onboarding Overview Flow (`/onboarding/overview-flow`)**: Interactive walkthrough guiding new owners through catalogue upload, tax configuration, and printer setup.
- **Getting Started Checklist (`/onboarding/getting-started`)**: Persistent task checklist tracking completion of business setup steps.
- **Account & Profile Management (`/account/profile`)**: Update business profile logo, contact phone, operating hours, and admin password.
- **Single-Flight Token Refresh Interceptor**: Transparently handles expired access tokens via `POST /api/v1/auth/refresh` without losing in-flight form data or cart states.

### 3.2 Executive & Real-Time Analytics Dashboards
- **Executive Dashboard (`/dashboard`, `/dashboard/business`)**:
  - Revenue summary cards (Gross sales, net revenue, average order value, customer footfall).
  - Multi-series revenue line chart with daily/weekly/monthly breakdowns.
  - Payment mode distribution (Cash, Credit/Debit Card, UPI QR, Loyalty Wallet).
  - Top-selling products and categories leaderboard.
- **Today's Performance Dashboard (`/dashboard/today`)**: Real-time sales ticker, open tables count, hotel check-ins due today, active KDS tickets, and shift cash balance.
- **Branch Comparison Analytics (`/dashboard/branches-comparison`)**: Side-by-side performance matrix comparing multiple outlets on sales volume, average ticket size, and inventory turnover.

### 3.3 Retail & Specialized POS Counter Billing
- **Fast POS Terminal (`/pos/terminal`)**: Extreme speed barcode scanning, instant line item addition, keyboard numeric pad, and one-tap checkout.
- **Counter Billing Engine (`/pos/counter`)**:
  - **Live Product Catalogue**: Category filtering, instant search, stock balance badge, and veg/non-veg indicator.
  - **Cart Management**: Real-time quantity adjustments, price override, line-level discount, and clear cart actions.
  - **Customer Loyalty Lookup**: Mobile number search popover displaying loyalty tier (Silver, Gold, Platinum), accrued coin balance, and one-click coin redemption.
  - **Bill Hold & Recall (`F7`)**: Suspend open carts to serve next customers; resume suspended carts at any time.
  - **Multi-Tender Payments**: Cash tender with change calculator, dynamic UPI QR code generator, Credit/Debit Card, and Split Payment mode.
  - **Receipt Printing & Digital Invoices**: 80mm/58mm thermal receipt generation, browser print dialog, and SMS/WhatsApp bill share link.
- **Pharmacy Billing (`/pos/pharmacy`)**:
  - Batch number selection and expiry date validation at checkout.
  - Schedule H / Prescription requirement warning dialogs.
  - Substitute drug lookup based on generic drug composition.
- **Clinic Billing (`/pos/clinic`)**: Doctor consultation fee billing, patient history lookup, and diagnostic lab test itemization.
- **Offline Billing Safeguard (`/pos/offline-banner`)**: Automatic fallback when internet drops. Caches transactions in IndexedDB with visual offline badge and autosync upon reconnection.
- **Tax Invoices Master Ledger (`/billing/invoices`, `/settings/tax-invoices`)**: Complete search and audit ledger of all issued GST tax invoices, credit notes, and full/partial refund actions.

### 3.4 Restaurant, Dining Tables & Kitchen Display System (KDS)
- **Visual Tables & Floor Plan (`/restaurant/tables`)**:
  - Multi-floor / dining area layouts (Main Dining, Outdoor Patio, AC Hall, Bar, Rooftop).
  - Real-time table status indicators: **Available** (Green), **Occupied** (Red), **Billed** (Yellow), **Reserved** (Blue).
  - Table transfer and bill merge operations.
- **Table Order Taking (`/restaurant/tables/:id/order`)**:
  - Waiter mobile order pad for dine-in tables.
  - Course-wise item tagging (Starters, Mains, Drinks, Desserts).
  - Custom dish preparation instructions (e.g., "Less spicy", "No onion/garlic").
- **Live Orders Kanban Board (`/restaurant/live-orders`)**: Visual drag-and-drop workflow tracking orders across `New`, `In Kitchen`, `Ready to Serve`, and `Served`.
- **Kitchen Display System (KDS) (`/restaurant/kds`)**:
  - High-visibility fullscreen dark mode designed for kitchen monitors.
  - Live ticket cards showing table number, waiter name, elapsed prep timer, and item modifiers.
  - Color-coded aging alerts (Green: <10m, Amber: 10-20m, Red: >20m).
  - One-tap item mark-ready and complete ticket bump action.

### 3.5 Hotel Property Management System (PMS) & Front Desk
- **Front Desk Dashboard (`/hotel/front-desk`, `/hotel/front-desk/today`)**:
  - Daily room status ribbon: Total Rooms, Clean/Inspected, Dirty/Occupied, Arriving Today, Departing Today.
  - Quick check-in modal with guest ID capture, advance deposit, and keycard assignment.
  - Fast check-out with instant folio balance settlement.
- **Room Types & Room Inventory (`/hotel/rooms-types`)**:
  - Setup room categories (Deluxe, Executive Suite, Standard Double, Family Suite).
  - Base occupancy, extra bed charges, and room amenities configuration (WiFi, AC, Jacuzzi, Balcony).
- **Rates & Availability Matrix (`/hotel/rates-availability`, `/hotel/calendar`)**:
  - Calendar tape chart showing day-by-day availability per room category.
  - Bulk rate update modal (`/hotel/rates/bulk-update`) for weekend surges and seasonal tariffs.
- **Bookings Management (`/hotel/bookings`, `/hotel/bookings/:id`)**:
  - Comprehensive reservation search by guest name, phone, or booking reference (`HTL-XXXXX`).
  - Booking status tracking (`CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELLED`).
  - Transactional date-range overlap protection preventing double bookings.
- **Check-Out & Folio Settlement (`/hotel/bookings/:id/folio`)**:
  - Itemized guest folio combining room charges, restaurant room-service bills, mini-bar, and laundry.
  - Tax invoice generation with split room GST / food GST.
- **Housekeeping Board (`/hotel/housekeeping`)**:
  - Room cleaning tracker (`DIRTY`, `CLEANING_IN_PROGRESS`, `INSPECTED`, `OUT_OF_ORDER`).
  - Housekeeper staff assignment and maintenance note logging.
- **Room Tape Chart (`/hotel/tape-chart`)**: Multi-day horizontal timeline tape chart displaying room allocations and stay extensions.
- **Property Settings (`/hotel/settings`)**: Check-in/check-out policies, child stay rules, pet policies, and cancellation refund percentages.
- **Hotel Performance Reports (`/reports/hotel`)**: Occupancy rate percentage, RevPAR (Revenue Per Available Room), and ADR (Average Daily Rate).

### 3.6 Inventory, Supply Chain, Suppliers & Expiry Tracking
- **Items Directory (`/inventory/items`, `/inventory/items/new`)**:
  - Complete SKU creation with name, barcode/UPC, HSN/SAC code, tax slab (0%, 5%, 12%, 18%, 28%), cost price, and MRP.
  - Product variants (Size, Color, Flavour) and category hierarchy.
  - Veg, Non-Veg, and Alcohol classification flags.
- **Stock Overview & Valuation (`/inventory/stock`)**:
  - Current physical stock count per branch.
  - Reorder level thresholds with visual low-stock warning chips.
  - Stock valuation calculations (FIFO / Weighted Average Cost).
- **Stock Adjustments & Write-Offs (`/inventory/stock/adjust`)**: Reason-coded adjustments (Wastage, Expiry, Theft, Physical Audit Variance, Complimentary).
- **Pharmacy & Perishable Expiry Tracker (`/inventory/expiry`)**: Filterable timeline of products expiring in 30, 60, or 90 days with batch numbers and vendor return options.
- **Suppliers & Vendor Ledger (`/inventory/suppliers`)**: Vendor directory, GSTIN, payment terms, outstanding credit ledger, and purchase history.
- **Purchase Orders (`/inventory/purchases`)**: Create and send formal POs to vendors with expected delivery dates and item prices.
- **Goods Receipt Notes (GRN) (`/inventory/grn`)**: Inward stock inspection against POs, receiving item quantities, and updating inventory balances automatically.

### 3.7 Customer CRM, Loyalty Tiers, Points & Vouchers
- **Customers Directory (`/customers`)**: Searchable customer CRM showing lifetime spend, visit count, last visit date, and loyalty tier.
- **Customer CRM Profile (`/customers/:id`)**: Detailed purchase history, item preference breakdown, reward coin balance, and assigned coupons.
- **Membership Tiers & Rules (`/customers/loyalty`, `/loyalty/settings`)**:
  - Tier thresholds (e.g., Bronze: 0-1,000 pts, Silver: 1,000-5,000 pts, Gold: 5,000+ pts).
  - Points accrual ratios (e.g., Earn 1 coin per ₹100 spent; 1 coin = ₹1 at checkout).
  - Expiry policies and minimum redemption thresholds.
- **Offers & Coupon Codes (`/loyalty/coupons`)**:
  - Create discount vouchers: Percentage off, Flat amount, Buy-1-Get-1, or Free Item.
  - Minimum cart spend requirements and usage limits (per customer / total campaign).
- **Rewards Catalogue (`/loyalty/rewards`)**: Redeemable perk catalogue where customers trade reward points for free products or gift vouchers.
- **Check-ins Queue (`/loyalty/checkins`)**: Live feed of customer self-checkins via store QR codes.
- **Manual Approvals Queue (`/loyalty/approvals`)**: Manager approval queue for high-value bill uploads or retroactive reward claims.

### 3.8 Marketing Broadcast Campaigns & Reviews Management
- **Broadcast Campaigns (`/marketing/campaigns`)**:
  - Compose SMS / WhatsApp promotional announcements for customer segments (e.g., "Inactive for 30 days", "Gold Tier VIPs").
  - Campaign scheduling and estimated recipient reach calculator.
- **Feedback & Google Reviews (`/marketing/reviews`, `/restaurant/reviews`)**:
  - Feed of customer star ratings and feedback submitted after store visits or stays.
  - Prompt happy customers (4-5 stars) to publish their review directly on Google Maps.

### 3.9 System Configuration, Roles, Hardware & Audit Logs
- **Business Modules Manager (`/settings/modules`)**: Toggle active business features on/off per outlet (Restaurant Dining, Hotel PMS, Pharmacy Batching, Loyalty Club, Barcode POS).
- **Staff Directory & Access Control (`/settings/staff`)**:
  - Add staff members with name, mobile, email, and PIN.
  - Granular role assignment (`OWNER`, `STORE_MANAGER`, `CASHIER`, `WAITER`, `HOTEL_FRONTDESK`, `KITCHEN_STAFF`).
  - View-only vs edit permission toggles per module.
- **Printers & POS Hardware Terminals (`/settings/printers`)**:
  - Network thermal printer configuration (IP address, Port 9100, USB, Bluetooth).
  - Receipt template designer (Logo, Header text, GSTIN display, Footer return policy).
  - Cash drawer kick pulse and auto-cutter settings.
- **System Audit Log (`/settings/audit`)**: Immutable chronological activity trail recording every user login, bill cancellation, price override, discount applied, and stock adjustment with timestamp and IP address.

### 3.10 Customer Web Portal & Self-Service Experience
- **Customer Portal Dashboard (`/dashboard`)**: Displays customer wallet coins, tier status bar, recent transactions, and recommended merchant offers.
- **Transaction History (`/history`, `/loyalty-history`)**: Itemized history of all past purchases, invoices, and points accrued/spent.
- **QR Self Check-in (`/checkin`)**: Web camera QR scanner allowing customers to check in at store counters or dining tables.
- **Hotel Stays & Reservations (`/hotel-bookings`)**: Customer view of upcoming hotel reservations, room check-in times, and cancellation options.
- **Leave a Review (`/review`)**: Post-visit feedback form with star ratings and comments.

### 3.11 Super Admin SaaS Management & Billing Console
- **Super Admin Dashboard (`/dashboard/super`)**: SaaS macro metrics: Total active tenants, monthly recurring revenue (MRR), active outlets, and server health.
- **Tenants & Businesses Directory (`/dashboard/super/businesses`)**: Manage SaaS tenant subscriptions, activate/suspend accounts, and manage license plans.
- **Fraud & Anomaly Detection (`/dashboard/super/fraud`)**: Flags suspicious point redemptions, high-frequency discount voids, and abnormal voucher generation.
- **Platform Support Desk (`/dashboard/super/support`)**: Central support ticket inbox for tenant assistance.
- **Platform Ads & Banners (`/dashboard/super/ads`)**: Manage global banner advertisements across customer mobile and web portals.
- **SaaS Platform Payments (`/dashboard/super/payments`)**: Subscription billing history and payment gateway reconciliation.

### 3.12 Creator & Influencer Partner Program
- **Creator Authentication (`/partner-program`)**: Dedicated creator registration and login.
- **Creator Dashboard (`/dashboard/creator`)**: Affiliate link generator, commission earnings tracker, referral clicks, and payout requests.

### 3.13 Flutter Mobile Customer App Features (`mobile/customer_app`)
- **Native Splash & Onboarding**: Smooth welcome carousel introducing rewards, nearby deals, and contactless table ordering.
- **OTP & Password Login (`/auth/login`)**: Mobile authentication using Riverpod state management and encrypted token storage.
- **Personal Loyalty Wallet (`/wallet`)**: Offline-capable wallet powered by Drift SQLite. Displays dynamic barcode/QR for cashier scanning even without internet.
- **Nearby Outlet Discovery (`/nearby`, `/explore`)**: GPS map showing partnered retail stores, cafes, and hotels with distance and active discounts.
- **Contactless Table Check-in (`/checkin`)**: Native camera scanner using `mobile_scanner` to scan table QR codes and open in-store menus.
- **Hotel Discovery & Booking (`/hotel`)**: Search hotels by city, view room photos, select check-in/out dates, and book with loyalty coin discounts.
- **Support & Ticket Registration (`/support/contact`)**: Submit priority support tickets with topic selection and image attachments.

---

## 4. Universal UI Components, Utilities & Developer Shell

The frontend contains a complete atomic design system:

| Component | Path | Purpose |
|---|---|---|
| `DataTable.jsx` | `components/ui/DataTable.jsx` | Reusable data table with sortable columns, pagination, and empty states. |
| `FilterBar.jsx` | `components/ui/FilterBar.jsx` | Universal search input with date-range picker and status dropdowns. |
| `KPICard.jsx` | `components/ui/KPICard.jsx` | Metric card with icon, percentage change chip, and sparkline. |
| `MoneyText.jsx` | `components/ui/MoneyText.jsx` | Standard currency renderer with precision formatting and symbol. |
| `StatusChip.jsx` | `components/ui/StatusChip.jsx` | Color-coded status badge (`SUCCESS`, `WARNING`, `DANGER`, `INFO`). |
| `PointsBadge.jsx`| `components/ui/PointsBadge.jsx`| Highlighted coin icon with numeric loyalty balance. |
| `OfferBadge.jsx` | `components/ui/OfferBadge.jsx` | Discount tag for promotional percentage and coupons. |
| `KeyHint.jsx`    | `components/ui/KeyHint.jsx`    | Keyboard shortcut tag (e.g. `Ctrl K`, `F2`, `F12`, `Esc`). |
| `LoadingSkeleton.jsx` | `components/ui/LoadingSkeleton.jsx` | Shimmer placeholder for smooth async data fetching. |
| `EmptyState.jsx` | `components/ui/EmptyState.jsx` | Friendly illustration and CTA for screens with zero data. |
| `ErrorState.jsx` | `components/ui/ErrorState.jsx` | Resilient network error screen with retry button. |

---

## 5. Complete Frontend-to-Backend API Mapping Matrix

| Domain | Frontend Route | Page Component | User Action | Client API Method | NestJS Endpoint & Method |
|---|---|---|---|---|---|
| **Identity** | `/auth/login` | `LoginPage.jsx` | Submit login credentials | `authApi.login(credentials)` | `POST /api/v1/auth/login` |
| **Identity** | `/register-business` | `RegisterBusiness.jsx` | Register business | `authApi.registerBusiness(payload)` | `POST /api/v1/auth/register/business` |
| **Identity** | `/auth/refresh` | `api.js (interceptor)` | Transparent token refresh | `authApi.refreshToken()` | `POST /api/v1/auth/refresh` |
| **Identity** | TopBar Profile | `AppTopBar.jsx` | Terminate all sessions | `authApi.logoutEverywhere()` | `POST /api/v1/auth/logout-everywhere` |
| **Tenancy** | TopBar Switcher | `AppTopBar.jsx` | Change outlet branch | `branchesApi.switchBranch(id)` | `POST /api/v1/branches/:id/switch` |
| **Tenancy** | `/settings/modules` | `BusinessModulesPage.jsx` | Toggle operational modules | `settingsApi.updateModules(data)`| `PATCH /api/v1/tenancy/modules` |
| **Dashboard** | `/dashboard` | `ExecutiveDashboard.jsx` | Fetch macro KPIs & charts | `reportsApi.getExecutiveDashboard()` | `GET /api/v1/business/reports/executive` |
| **Dashboard** | `/dashboard/today` | `TodayDashboard.jsx` | View real-time daily metrics| `reportsApi.getTodayKPIs()` | `GET /api/v1/business/reports/kpis/today` |
| **POS** | `/pos/counter` | `CounterBillingPage.jsx` | Scan barcode to add item | `catalogueApi.lookupBarcode(code)` | `GET /api/v1/business/catalogue/items/barcode/:code` |
| **POS** | `/pos/counter` | `CounterBillingPage.jsx` | Lookup customer by phone | `posApi.lookupCustomer(phone)` | `GET /api/v1/customer/lookup?phone=:phone` |
| **POS** | `/pos/counter` | `CounterBillingPage.jsx` | Create order & print receipt | `posApi.createOrder(payload)` | `POST /api/v1/business/sales/orders` |
| **POS** | `/pos/counter` | `CounterBillingPage.jsx` | Suspend cart / hold bill | Local & `posApi.holdBill(cart)` | `POST /api/v1/business/sales/orders/hold` |
| **POS** | `/billing/invoices` | `TaxInvoicesMasterPage.jsx`| Filter past tax invoices | `posApi.getOrders(filters)` | `GET /api/v1/business/sales/orders` |
| **POS** | `/billing/invoices` | `TaxInvoicesMasterPage.jsx`| Issue credit note / refund | `posApi.refundOrder(id, reason)` | `POST /api/v1/business/sales/orders/:id/refund` |
| **Restaurant**| `/restaurant/tables` | `BusinessRestaurantTables.jsx` | Load tables & floor layout | `restaurantApi.getFloors()` | `GET /api/v1/business/restaurant/floors` |
| **Restaurant**| `/restaurant/tables` | `BusinessRestaurantTables.jsx` | Transfer table items | `restaurantApi.transferTable(src, dst)` | `POST /api/v1/business/restaurant/tables/transfer` |
| **Restaurant**| `/restaurant/kds` | `BusinessKitchenDisplay.jsx` | Stream live kitchen tickets | `restaurantApi.getKdsTickets()` | `GET /api/v1/business/restaurant/kds/tickets` |
| **Restaurant**| `/restaurant/kds` | `BusinessKitchenDisplay.jsx` | Mark item / ticket ready | `restaurantApi.updateTicketStatus(id)` | `PATCH /api/v1/business/restaurant/kds/tickets/:id` |
| **Hotel** | `/hotel/front-desk` | `BusinessHotel.jsx` | Check-in guest to room | `hotelApi.checkIn(bookingId, room)` | `POST /api/v1/business/hotel/bookings/:id/check-in` |
| **Hotel** | `/hotel/bookings` | `BusinessHotelBookings.jsx` | Create reservation | `hotelApi.createBooking(payload)` | `POST /api/v1/business/hotel/bookings` |
| **Hotel** | `/hotel/rates-availability` | `BusinessHotelCalendar.jsx` | Fetch room tape calendar | `hotelApi.getTimelineGrid(range)` | `GET /api/v1/business/hotel/rooms/calendar` |
| **Hotel** | `/hotel/rates/bulk-update` | `RatesAvailabilityMatrix.jsx` | Bulk rate plan adjustment | `hotelApi.updateRatePlan(planId)` | `POST /api/v1/business/hotel/rates` |
| **Hotel** | `/hotel/bookings/:id/folio` | `CheckOutFolio.jsx` | Settle folio & check-out | `hotelApi.checkOut(bookingId, folio)` | `POST /api/v1/business/hotel/bookings/:id/check-out` |
| **Hotel** | `/hotel/housekeeping` | `HousekeepingBoard.jsx` | Update room cleaning status| `hotelApi.updateHousekeeping(id)`| `PATCH /api/v1/business/hotel/rooms/:id/housekeeping` |
| **Inventory**| `/inventory/items` | `BusinessInventory.jsx` | List catalogue items | `inventoryApi.getItems(params)` | `GET /api/v1/business/catalogue/items` |
| **Inventory**| `/inventory/items/new` | `AddItemPage.jsx` | Create product SKU | `inventoryApi.createItem(data)` | `POST /api/v1/business/catalogue/items` |
| **Inventory**| `/inventory/stock/adjust`| `StockAdjustmentPage.jsx` | Record stock write-off | `inventoryApi.createAdjustment(data)`| `POST /api/v1/business/catalogue/adjustments` |
| **Inventory**| `/inventory/purchases` | `PurchaseOrdersPage.jsx` | Generate vendor PO | `inventoryApi.createPO(data)` | `POST /api/v1/business/catalogue/purchases` |
| **Customers**| `/customers` | `CustomersDirectoryPage.jsx` | Search customer CRM | `loyaltyApi.getCustomers(params)` | `GET /api/v1/customer/list` |
| **Customers**| `/customers/:id` | `CustomerProfilePage.jsx` | View spend & coin history | `loyaltyApi.getCustomerHistory(id)`| `GET /api/v1/customer/:id/history` |
| **Loyalty** | `/loyalty/coupons` | `BusinessCoupons.jsx` | Issue discount voucher | `loyaltyApi.createVoucher(voucher)` | `POST /api/v1/customer/vouchers` |
| **Loyalty** | `/loyalty/settings`| `LoyaltySettingsPage.jsx` | Update tier earn ratios | `loyaltyApi.updateRules(rules)` | `PATCH /api/v1/customer/loyalty-rules` |
| **Marketing**| `/marketing/campaigns` | `MarketingCampaignsPage.jsx` | Dispatch broadcast SMS | `marketingApi.sendCampaign(data)` | `POST /api/v1/customer/campaigns/send` |
| **Marketing**| `/marketing/reviews` | `FeedbackReviewsPage.jsx` | List store feedback | `marketingApi.getReviews()` | `GET /api/v1/customer/reviews` |
| **Settings** | `/settings/staff` | `StaffRolesPage.jsx` | Add cashier / manager | `settingsApi.inviteStaff(user)` | `POST /api/v1/identity/staff` |
| **Settings** | `/settings/audit` | `AuditLogPage.jsx` | Fetch activity trail | `settingsApi.getAuditLogs(params)` | `GET /api/v1/tenancy/audit-logs` |

---

## 6. Offline Sync, Idempotency & Financial Concurrency

- **Idempotency Safeguard**: Every POS order checkout generates a client-side UUID v7 (`idempotencyKey`). Re-submitting the same key replays the original invoice without creating duplicate transactions or double-deducting stock.
- **Stock Integrity**: Stock deductions use Prisma interactive database transactions with row-level locks. If an item runs out of stock concurrently, the transaction rolls back cleanly with a structured conflict error (`409 Conflict`).
- **Offline Sync Engine**:
  1. Offline sales transactions are stored locally with status `PENDING_SYNC`.
  2. The window event listener detects when the device comes back online.
  3. Batched transactions are posted to `POST /api/v1/business/phase7/sync`.
  4. The server transactionally reconciles sales, creates invoices, deducts inventory, and updates customer coin balances.

---

## 7. System Verification & Verification Evidence

All 3 client surfaces and backend modules have been compiled and verified:
- **NestJS 10 Fastify API (`apps/api`)**:
  - `npm test`: **15/15 test suites passed, 52/52 tests passed**.
  - `npm run build`: Production build verified with zero errors.
- **React 18 Web Frontend (`frontend`)**:
  - `npx cross-env NODE_OPTIONS="--max-old-space-size=4096" vite build`: Production bundle packaged in 31.68s (`dist/`).
- **Flutter Customer Mobile App (`mobile/customer_app`)**:
  - `flutter test`: **142/142 tests passed**.
  - Verified on physical Android device (`I2202`) via `adb reverse tcp:4000 tcp:4000`.

---

## 8. Comprehensive Technology Stack, Libraries & Dependencies

This section details every core technology, production framework, runtime library, and dev dependency used across all platform surfaces.

### 8.1 Backend API Stack (`apps/api`)

| Category | Technology / Library | Version | Role & Architectural Purpose |
|---|---|---|---|
| **Core Framework** | `@nestjs/core`, `@nestjs/common` | `11.2.7` | Modular enterprise architecture, dependency injection, controllers, providers, and interceptors. |
| **HTTP Engine** | `fastify`, `@nestjs/platform-fastify` | `5.11.3` / `11.2.7` | High-performance, low-overhead asynchronous HTTP engine (replacing default Express). |
| **ORM & Database Client** | `@prisma/client`, `prisma` | `6.19.3` | Type-safe database queries, schema migrations, and interactive multi-tenant transactions. |
| **Authentication & Tokens** | `@nestjs/jwt` | `11.0.1` | Access and refresh token generation, verification, and claims decoding. |
| **Password Hashing** | `argon2` | `0.44.0` | State-of-the-art memory-hard cryptographic hashing for user credentials. |
| **Validation & DTOs** | `class-validator`, `class-transformer` | `0.14.2` / `0.5.1` | Declarative payload validation pipes and transformation decorators. |
| **Schema Validation** | `zod` | `4.1.12` | Runtime schema definitions and type inferences. |
| **Security & Cookies** | `@fastify/helmet`, `@fastify/cookie` | `13.0.2` / `11.0.2` | HTTP security headers, CSP rules, and HttpOnly session cookie parsing. |
| **Static Files** | `@fastify/static` | `10.1.5` | Serving generated PDF invoices, exports, and public brand assets. |
| **Cache & Realtime** | `ioredis` | `5.8.1` | In-memory distributed caching, rate-limiting, and Pub/Sub channel synchronization. |
| **Structured Logging** | `pino`, `pino-http`, `nestjs-pino` | `9.12.0` / `10.5.0` / `4.4.1` | High-speed JSON structured logger with request tracing and correlation IDs. |
| **API Documentation** | `@nestjs/swagger` | `11.2.0` | Automatic OpenAPI 3.0 specification and interactive Swagger UI documentation. |
| **Identifiers & Utilities** | `uuid`, `rxjs`, `reflect-metadata` | `14.0.2` / `7.8.2` / `0.2.2` | UUID v7 generation, reactive stream handlers, and TypeScript metadata reflection. |
| **Testing & Tooling** | `jest`, `ts-jest`, `supertest`, `testcontainers` | `30.2.0` / `29.4.5` / `7.1.4` / `11.7.2` | Unit testing, e2e integration testing, and isolated containerized database fixtures. |
| **TypeScript Tooling** | `typescript`, `tsx`, `ts-node`, `eslint` | `5.9.3` / `4.20.6` / `10.9.2` / `9.39.0` | Type checking, fast ESM script execution, and code linting. |

### 8.2 Frontend Web Stack (`frontend`)

| Category | Technology / Library | Version | Role & Architectural Purpose |
|---|---|---|---|
| **Core UI Library** | `react`, `react-dom` | `18.3.1` | Declarative component UI engine with React concurrent features and hooks. |
| **Build & Bundler** | `vite`, `@vitejs/plugin-react` | `5.3.1` / `4.3.1` | Next-generation fast HMR dev server and optimized Rollup production bundler. |
| **Client Routing** | `react-router-dom` | `6.30.4` | Declarative routing with nested layouts (`AppShell`, `PosLayout`, `FullscreenLayout`, `AuthLayout`). |
| **Styling & Tokens** | `tailwindcss`, `postcss`, `autoprefixer` | `3.4.6` / `8.4.39` / `10.4.19` | Utility-first CSS engine with custom brand colors, spacing, and responsive breakpoints. |
| **CSS Utilities** | `clsx`, `tailwind-merge`, `class-variance-authority` | `2.1.1` / `2.4.0` / `0.7.0` | Conditional class name joining, conflict resolution, and component variants. |
| **Micro-Animations** | `tailwindcss-animate` | `1.0.7` | Smooth transitions, keyframe animations, fade-ins, and dialog slide-overs. |
| **UI Primitives (Radix UI)** | `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`, `@radix-ui/react-toast`, `@radix-ui/react-avatar`, `@radix-ui/react-switch` | `1.1.x` - `2.1.x` | Accessible, unstyled headless UI components (modals, dropdowns, tooltips, toasts). |
| **State Management** | `zustand` | `4.5.4` | Lightweight state management for user authentication (`authStore`) and simulated session state (`mockSessionStore`). |
| **Server State & Querying** | `@tanstack/react-query` | `5.50.0` | Asynchronous data fetching, background caching, and automatic refetching. |
| **HTTP Client** | `axios` | `1.7.2` | Promise-based HTTP client with single-flight 401 token refresh interceptors. |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` | `7.52.1` / `3.9.0` / `3.23.8` | High-performance uncontrolled form state management and Zod schema validation. |
| **Charts & Analytics** | `recharts` | `2.12.7` | SVG charts (Area, Bar, Line, Pie) for executive metrics and hotel performance. |
| **Icons** | `lucide-react` | `0.407.0` | Clean vector iconography across all navigation groups, status chips, and buttons. |
| **Interactive Maps** | `leaflet`, `react-leaflet` | `1.9.4` / `4.2.1` | Interactive store locator and nearby branch maps without proprietary API key locks. |
| **QR Code Scanner** | `html5-qrcode` | `2.3.8` | Browser webcam QR scanner for customer check-ins and coupon redemptions. |
| **PDF Generation** | `jspdf` | `4.2.1` | Client-side 80mm/A4 tax invoice and sales report export to PDF. |
| **API Mocking** | `msw` (Mock Service Worker) | `2.3.5` | Network-level request interceptor for development and offline fallback. |

### 8.3 Mobile Application Stack (`mobile/customer_app`)

| Category | Technology / Library | Version | Role & Architectural Purpose |
|---|---|---|---|
| **Mobile SDK** | `Flutter`, `Dart` | `3.47.6` / `3.13.5` | Cross-platform native mobile engine targeting Android (API 21 - 34) and iOS. |
| **State Management** | `flutter_riverpod`, `riverpod_annotation` | `3.4.3` / `4.0.7` | Compile-safe reactive state management with dependency injection and overrides. |
| **Navigation & Deep Links** | `go_router` | `14.6.2` | Declarative routing with URL parsing, path parameters, and transition animations. |
| **Networking & HTTP** | `dio` | `5.7.0` | Powerful HTTP client with interceptors, timeout handling, and SSL pinning support. |
| **Local Offline Database** | `drift` | `2.35.2` | Type-safe SQLite database with reactive streams for offline wallet and coupon caching. |
| **Encrypted Storage** | `flutter_secure_storage` | `10.0.0` | Hardware-backed keystore/keychain storage for session refresh tokens. |
| **Camera & Barcode Scanner**| `mobile_scanner` | `6.0.2` | High-speed native camera barcode and QR code scanner for counter check-in. |
| **Location & Geofencing** | `geolocator`, `latlong2` | `13.0.2` / `0.10.1` | Device GPS positioning to calculate distance to nearby partner outlets. |
| **Interactive Map** | `flutter_map` | `8.3.2` | OpenStreetMap vector map rendering for exploring merchants and hotels. |
| **Push Notifications** | `firebase_core`, `firebase_messaging`, `flutter_local_notifications` | `4.4.0` / `16.7.0` / `20.1.0` | Cloud messaging (FCM) and foreground local notification alert trays. |
| **QR Display** | `qr_flutter` | `4.1.0` | Dynamic vector QR code generator for cashier loyalty scanning. |
| **Screen & Hardware Controls**| `wakelock_plus`, `screen_brightness` | `1.6.1` / `2.1.11` | Keeps screen awake and boosts brightness on wallet QR display for easy scanning. |
| **Typography & Assets** | `google_fonts`, `image_picker` | `6.2.1` / `1.1.2` | Outfit/Inter typography rendering and profile avatar/attachment selection. |
| **Code Generation** | `build_runner`, `freezed`, `json_serializable`, `drift_dev` | `2.16.2` / `4.0.2` / `6.14.1` / `2.35.1` | Immutable data classes, JSON serialization/deserialization, and SQLite DAOs. |

### 8.4 Monorepo, Database & Tooling Architecture

- **Node.js Runtime**: `v20.x` / `v22.x` (ESM and CJS support).
- **Workspace Architecture**: `npm workspaces` managing `apps/*` and `packages/*`.
- **Database Engine**: **PostgreSQL 15+** with row-level security (RLS) support for multi-tenancy; SQLite compatible for development.
- **In-Memory Store**: **Redis 7.x** for real-time pub/sub notifications, rate limiting, and temporary cache locks.
- **Testing Discipline**:
  - `apps/api`: Jest + Supertest (52 passing tests across all domain modules).
  - `frontend`: Vite bundle verification + MSW request mocking.
  - `mobile/customer_app`: Flutter Test framework (142 passing widget, unit, and screen tests).

