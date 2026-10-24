# 📋 HeyLane / KLYRO / ScanLoyal (by LogiSaar) — Comprehensive Project Overview & Architecture Guide

> **Flagship Brand:** HeyLane ([heylane.in](https://heylane.in))  
> **Commercial Suite:** KLYRO ERP, POS & Hospitality Operating System  
> **Loyalty Engine:** ScanLoyal Digital Loyalty Voucher SaaS (by LogiSaar)  
> **Platform Version:** 4.2.0 (Enterprise Multi-Tenant Monorepo)  
> **Status:** Production-Ready / Active Monorepo Evolution  
> **Last Comprehensive Audit:** October 2026  

---

## 📌 Table of Contents

1. [Executive Summary & Evolution](#1-executive-summary--evolution)
2. [Target Monorepo Architecture](#2-target-monorepo-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Project Directory Structure](#4-project-directory-structure)
5. [User Roles, Personas & Access Hierarchy](#5-user-roles-personas--access-hierarchy)
6. [Backend Architecture (`apps/api` — NestJS + Fastify)](#6-backend-architecture-appsapi--nestjs--fastify)
7. [Frontend Architecture (`frontend` — React 18 + Vite + KLYRO)](#7-frontend-architecture-frontend--react-18--vite--klyro)
8. [Mobile Architecture (`mobile/customer_app` — Flutter + Riverpod)](#8-mobile-architecture-mobilecustomer_app--flutter--riverpod)
9. [Database & Data Model (PostgreSQL 16 + Prisma)](#9-database--data-model-postgresql-16--prisma)
10. [Multi-Vertical Operations & Business Workflows](#10-multi-vertical-operations--business-workflows)
11. [Security, Tenancy & Resilience Architecture](#11-security-tenancy--resilience-architecture)
12. [Recent Project Modifications & Critical Fixes](#12-recent-project-modifications--critical-fixes)
13. [Deployment, Infrastructure & Dev Environment](#13-deployment-infrastructure--dev-environment)
14. [Complete Route & Feature Reference](#14-complete-route--feature-reference)

---

## 1. Executive Summary & Evolution

The project originated as **ScanLoyal**, a multi-tenant digital loyalty stamp card and voucher platform for local businesses. Over subsequent engineering phases, LogiSaar evolved the platform into **HeyLane** and the **KLYRO Commercial Operating Suite**:

1. **HeyLane ([heylane.in](https://heylane.in)):** The primary unified brand and public customer identity. Connects shoppers, diners, and hotel guests to their favorite local businesses with zero-friction mobile check-ins, automated WhatsApp receipts/loyalty, and digital discovery.
2. **KLYRO Commercial Suite:** The enterprise-grade operating system for brick-and-mortar businesses. It unites:
   - **High-Speed Billing & POS:** Sub-second thermal bill generation, F2 Blitz mode, multi-terminal counter management, barcode scanning, and GST e-invoicing.
   - **Hotel PMS & Operations:** Real-time room tape chart matrix, 45-second guest check-ins with digital Aadhaar scan, rate plan pricing engines, booking calendars, housekeeping boards, and guest checkout folios.
   - **Restaurant & Cafe Suite:** Interactive dining floor plans, table order taking, Kitchen Display System (KDS) routing, and live order Kanban pipelines.
   - **Inventory & Supply Chain:** Batch and expiry tracking (grocery, retail, pharmacy), stock valuations, purchase orders, goods receipt notes (GRN), and supplier ledgers.
   - **Automated WhatsApp Loyalty:** Points accrual, tiered rewards, digital vouchers, campaign broadcasts, and AI review generation.
   - **Super Admin Platform:** Multi-tenant lifecycle controls, subscription tier billing, creator partner affiliate program, fraud audits, and centralized ads/posters management.
3. **Cross-Platform Delivery:** 
   - Strict TypeScript **NestJS / Fastify** backend (`apps/api`) backed by PostgreSQL 16, Redis, and BullMQ.
   - **React 18 / Vite 5** web application (`frontend`) with the unified KLYRO Design System and Shadow-DOM isolated HeyLane marketing portal.
   - **Flutter 3 / Riverpod** mobile app (`mobile/customer_app`) for seamless native iOS and Android customer experiences.

---

## 2. Target Monorepo Architecture

```text
                               +-------------------------------------+
                               |         Nginx Reverse Proxy         |
                               |    (SSL, Gzip, Port 80/443 Gateway) |
                               +------------------+------------------+
                                                  |
           +--------------------------------------+--------------------------------------+
           |                                      |                                      |
           v                                      v                                      v
+-----------------------+              +----------------------+              +-----------------------+
|   Vite + React SPA    |              | NestJS / Fastify API |              | HeyLane Marketing App |
| (frontend, Port 3000) |              | (apps/api, Port 4000)|              | (Homepage Port 4173)  |
| - KLYRO Admin & POS   |              | - REST API /api/v1   |              | - Static Brand Portal |
| - Customer PWA Shell  |              | - Fastify HTTP Engine|              | - Isolated CSS Tokens |
| - Portal Mount Root   |              | - Swagger /api/docs  |              +-----------------------+
+-----------+-----------+              +----------+-----------+
            |                                     |
            | Axios / Bearer Token Proxy          |
            +------------------------------------>|
                                                  |
                     +----------------------------+----------------------------+
                     |                                                         |
                     v                                                         v
         +------------------------+                                +------------------------+
         |    PostgreSQL 16 DB    |                                |      Redis 7 Node      |
         |  (104 Models, 57 Enums)|                                | - Token Blacklist / OTP|
         | - Authoritative State  |                                | - BullMQ Async Queues  |
         | - Row-Level Security   |                                | - Cache & Locks        |
         +------------------------+                                +------------------------+
```

---

## 3. Technology Stack

### 3.1 Backend (`apps/api`)
| Technology | Version / Specification | Role in Architecture |
|---|---|---|
| **Node.js** | v20+ LTS (ESM) | Core JavaScript runtime |
| **NestJS** | v10.x | Enterprise application framework with modular architecture |
| **Fastify** | v4.x (`@nestjs/platform-fastify`) | Ultra-low overhead HTTP engine (3-4x faster than Express) |
| **TypeScript** | v5.x (Strict mode) | Type safety, DTO validation, and domain contracts |
| **Prisma ORM** | v5.x | High-performance PostgreSQL database client & schema migrations |
| **PostgreSQL** | v16 | Authoritative relational database (104 models, 57 enums) |
| **Redis** | v7.x (`ioredis`) | Session cache, OTP rate limits, rate limiting, and BullMQ worker queue |
| **Argon2** | `argon2id` | Cryptographic password hashing (OWASP recommended standard) |
| **UUID v7** | `uuidv7` | Time-sortable, cryptographically safe identifiers for offline generation |
| **Pino Logger** | `nestjs-pino` | High-throughput structured JSON logging with request tracing |
| **Class-Validator** | `class-validator` + `class-transformer` | DTO validation with strict whitelist and forbidden unknown keys |
| **Swagger / OpenAPI** | `@nestjs/swagger` | Real-time OpenAPI documentation served at `/api/docs` |
| **Razorpay SDK** | Official Node SDK | Subscriptions, customer payments, webhooks, and UPI checkout |

### 3.2 Frontend Web App (`frontend`)
| Technology | Version / Specification | Role in Architecture |
|---|---|---|
| **React** | v18.3.1 | Core UI library with concurrent rendering & suspense |
| **Vite** | v5.4.x | Next-gen lightning-fast dev server and Rollup production bundler |
| **React Router** | v6.28.x | Client-side routing with nested layouts and route-level code splitting |
| **TailwindCSS** | v3.4.x | Utility-first styling with custom KLYRO design tokens |
| **KLYRO Design System** | Custom tokens | Plus Jakarta Sans (headlines) + Inter (tabular body), Teal `#0F766E` |
| **Zustand** | v4.5.x | Client state management (`authStore`, `mockSessionStore`) |
| **TanStack Query** | v5.x (React Query) | Server state management, auto-caching, refetching, and mutations |
| **Radix UI** | Primitives | Accessible headless dialogs, dropdowns, popovers, and accordions |
| **Recharts** | v2.12.x | High-performance SVG charts for sales, inventory, and hotel revenue |
| **React Leaflet** | Leaflet 1.9.x | Branch GPS geofencing maps and customer store locator |
| **html5-qrcode** | HTML5 Camera API | Paytm-style real-time QR code scanner overlay |
| **jsPDF & html2canvas** | Client PDF / Canvas | In-browser bill printing, thermal receipt rendering, and poster generator |

### 3.3 Mobile Customer App (`mobile/customer_app`)
| Technology | Version / Specification | Role in Architecture |
|---|---|---|
| **Flutter** | v3.x | Native cross-platform framework for Android & iOS |
| **Dart** | v3.x | Sound null-safe client language |
| **Riverpod** | v2.x (`flutter_riverpod`) | Reactive state management and dependency injection |
| **Dio** | v5.x | Resilient HTTP client with bearer token interception |
| **Mobile Scanner** | Camera Kit | Native camera QR code scanner for 1-second in-store check-ins |
| **Cached Network Image** | Disk + RAM cache | Instant avatar, product, and hotel room picture rendering |

---

## 4. Project Directory Structure

```text
Digital Loyalty Voucher SaaS/
├── apps/
│   └── api/                           # NestJS 10 + Fastify Enterprise API
│       ├── prisma/
│       │   ├── schema.prisma          # Authoritative Schema (104 Models, 57 Enums)
│       │   └── seed.ts                # Plan tier & baseline seed
│       ├── scripts/                   # Migration, ETL, Cutover & Catalogue Seeders
│       │   ├── seed.ts                # Full demo business & user seeder
│       │   └── seed-catalogue.ts      # Multi-vertical catalogue & price seeder
│       ├── src/
│       │   ├── bootstrap.ts           # Fastify adapter, Helmet, CORS, Pipes, Swagger
│       │   ├── main.ts                # App listener entry point (Port 4000)
│       │   ├── common/                # Shared Guards, Interceptors, Filters, Auth Decorators
│       │   ├── config/                # Environment schema & validation
│       │   └── modules/               # 14 Production Feature Modules
│       │       ├── identity/          # Auth, login, sessions, password, refresh
│       │       ├── tenancy/           # Business metadata, branch profiles, memberships
│       │       ├── branches/          # Physical stores, geofences, QR poster data
│       │       ├── sales/             # POS orders, invoices, payments, cash drawers
│       │       ├── catalogue/         # Items, variants, units, categories, modifiers
│       │       ├── inventory/         # Stock balance, batches, purchase orders, GRN
│       │       ├── restaurant/        # Tables, sessions, kitchen stations, KDS tickets
│       │       ├── hotel/             # Rooms, ARI, rate plans, bookings, folios, payments
│       │       ├── customer/          # Check-ins, customer profiles, loyalty wallets
│       │       ├── billing-reports/   # Sales reports, tax summaries, analytics
│       │       ├── phase7/            # Offline terminal sync, GST reports
│       │       ├── health/            # Liveness, readiness, DB/Redis health
│       │       └── app-config/        # Client versioning, feature flags
├── frontend/                          # React 18 + Vite SPA (Client Port 3000)
│   ├── vite.config.js                 # Rollup build config, proxy rules (/api -> :4000)
│   ├── tailwind.config.js             # KLYRO design tokens & palette integration
│   ├── src/
│   │   ├── main.jsx                   # React root entry point
│   │   ├── App.jsx                    # Top-level Router, role guards, lazy chunk imports
│   │   ├── index.css                  # Global CSS, base variables, print styles
│   │   ├── store/
│   │   │   ├── authStore.js           # Auth state, token handling, user normalization
│   │   │   └── mockSessionStore.js    # KLYRO role switching, permissions, branch context
│   │   ├── lib/
│   │   │   ├── api.js                 # Axios instance with 401 refresh token interceptor
│   │   │   └── permissions.js         # Granular permission check utilities
│   │   ├── marketing/                 # HeyLane Marketing Portal (heylane.in)
│   │   │   ├── MarketingSite.jsx      # Portal-mounted Shadow DOM host (style isolated)
│   │   │   ├── LandingPage.jsx        # High-impact conversion homepage
│   │   │   ├── MarketingPage.jsx      # Industry & feature deep-dive routes
│   │   │   └── config/launch-config.json
│   │   ├── routes/
│   │   │   └── klyroRoutes.jsx        # Unified KLYRO Business Admin route matrix
│   │   ├── components/layout/         # KLYRO Layouts
│   │   │   ├── AppShell.jsx           # Main admin shell with collapsible/pinned sidebar
│   │   │   ├── PosLayout.jsx          # Dedicated distraction-free billing terminal layout
│   │   │   ├── FullscreenLayout.jsx   # Kitchen Display System (KDS) wallboard layout
│   │   │   └── AuthLayout.jsx         # Clean split-screen authentication container
│   │   └── pages/                     # 60+ Enterprise Routed Views
│   │       ├── (auth)/                # Login, Register Business, Forgot Password
│   │       ├── (business-admin)/      # Dashboards, Inventory, Hotel, Restaurant, Reports
│   │       ├── (customer)/            # Customer Wallet, QR Checkin, History, Reviews
│   │       ├── (pos)/                 # Counter, Fast Terminal, Pharmacy, Clinic
│   │       └── (super-admin)/         # Super Admin platform controls
├── mobile/
│   └── customer_app/                  # Flutter 3 / Riverpod iOS & Android App
│       ├── lib/
│       │   ├── app/                   # App theme, router, global observers
│       │   ├── core/                  # HTTP clients (Dio), storage, constants
│       │   └── features/              # 20 Modular Mobile Features
│       │       ├── auth/              # Mobile login, OTP verification
│       │       ├── checkin/           # High-speed QR scanner camera flow
│       │       ├── wallet/            # Stamp cards, vouchers, points balance
│       │       ├── hotel/             # Hotel room discovery, booking & folio review
│       │       └── dashboard/         # Customer home feed & nearby merchant discovery
├── packages/
│   └── contracts/                     # Shared DTOs, Enums, and TypeScript Interfaces
├── HeyLane_Homepage/                  # Standalone HeyLane Marketing Presentation App
├── docs/                              # Architectural decisions, runbooks, and API specs
├── docker-compose.yml                 # Multi-service local & production container config
└── PROJECT_OVERVIEW.md                # THIS COMPREHENSIVE OVERVIEW DOCUMENT
```

---

## 5. User Roles, Personas & Access Hierarchy

The platform enforces a multi-tier security model spanning **Platform Roles**, **Business Membership Roles**, and **Customer Identities**:

```text
                                  +-----------------------+
                                  |      SUPER_ADMIN      |
                                  | (Full Platform Scope) |
                                  +-----------+-----------+
                                              |
                     +------------------------+------------------------+
                     |                                                 |
                     v                                                 v
        +-------------------------+                       +-------------------------+
        |   BUSINESS MEMBERSHIP   |                       |    CUSTOMER & CREATOR   |
        |  (Scoped to BusinessId) |                       |  (Scoped to Individual)|
        +------------+------------+                       +------------+------------+
                     |                                                 |
        +------------+------------+                       +------------+------------+
        | OWNER      (All access) |                       | CUSTOMER   (Wallet/QR)  |
        | ADMIN      (Management) |                       | CREATOR    (Affiliate)  |
        | MANAGER    (Ops & POS)  |                       +-------------------------+
        | CASHIER    (Billing)    |
        | FRONT_DESK (Hotel PMS)  |
        | KITCHEN    (KDS Only)   |
        | STAFF      (Basic)      |
        +-------------------------+
```

### 5.1 Super Administrator (`SUPER_ADMIN`)
- **Scope:** Global cross-tenant visibility.
- **Capabilities:** Manages SaaS subscription plans, approves new businesses, investigates fraud records, manages global ad banners and poster templates, audits system logs, and oversees Creator Partner commissions and payout releases.
- **Base Route:** `/dashboard/super/*`

### 5.2 Business Owner & Admin (`BUSINESS_ADMIN` / `OWNER` / `ADMIN`)
- **Scope:** Scoped strictly to their registered `businessId`.
- **Capabilities:** Complete operational control over business settings, multi-branch network, staff invites, industry pack toggles, pricing lists, inventory valuation, supplier purchase orders, hotel room rate matrix, restaurant table floor plans, WhatsApp campaigns, and financial reports.
- **Base Route:** `/dashboard/business/*`, `/dashboard/*`, `/reports/*`, `/settings/*`

### 5.3 Specialized Operational Roles
- **Branch Manager (`MANAGER`):** Controls day-to-day branch inventory, approves staff check-ins, handles customer adjustments, and views branch-specific sales analytics.
- **Cashier (`CASHIER`):** Dedicated access to `/pos/counter` and `/pos/terminal`. Can look up items, scan barcodes, apply verified discounts, collect cash/card/UPI, and issue printed or WhatsApp tax invoices.
- **Hotel Front Desk (`FRONT_DESK`):** Dedicated access to `/hotel/front-desk`, `/hotel/rates-availability`, and `/hotel/bookings`. Handles 45-second guest check-ins, room assignment, key delivery, folio charges, and checkout folios.
- **Kitchen Chef (`KITCHEN`):** Fullscreen `/restaurant/kds` access. Views live incoming tickets grouped by course, changes ticket status (`PREPARING`, `READY`, `SERVED`), and tracks prep elapsed timers.

### 5.4 Customer (`CUSTOMER`)
- **Scope:** Individual consumer profile.
- **Capabilities:** Scans in-store QR codes via web PWA or Flutter app, verifies proximity GPS geofencing, earns loyalty stamps/points, claims digital discount vouchers, tracks hotel stays and folio receipts, and receives notification updates.
- **Base Route:** `/customer/dashboard`, Mobile App Features.

### 5.5 Creator Partner (`CREATOR`)
- **Scope:** Affiliate / Growth Partner.
- **Capabilities:** Dedicated portal at `/partner-program` and `/dashboard/creator`. Generates merchant referral codes, tracks merchant onboardings, calculates tiered commissions, and requests direct UPI/bank payouts.

---

## 6. Backend Architecture (`apps/api` — NestJS + Fastify)

The primary production API runs as a high-performance **NestJS 10** application utilizing the **Fastify** HTTP adapter.

### 6.1 Architectural Principles
1. **Controller-Service-Repository Segregation:** Controllers handle only HTTP requests, route mapping, and Swagger metadata. Business logic, state transitions, and calculations reside exclusively in Services.
2. **Strict Request Context:** Fastify requests pass through `attachRequestContext`, extracting `requestId`, verified `userId`, `businessId`, IP, and user-agent.
3. **Idempotency & Outbox:** Critical financial endpoints (orders, checkout, invoice issuance) require an `Idempotency-Key` header stored in the `IdempotencyKey` table to prevent double-charging or duplicate invoices during network drops.
4. **Fastify Native Performance:** Replaced Express middleware with Fastify plugins (`@fastify/cookie`, `@fastify/helmet`) delivering sub-15ms baseline response times.

### 6.2 Module Breakdown (14 Modules)
| Module Path | Route Prefix | Primary Purpose |
|---|---|---|
| `modules/identity` | `/api/v1/auth`, `/api/v1/identity` | Register, login, password verification, refresh token family rotation, user sessions |
| `modules/tenancy` | `/api/v1/tenancy` | Business profile, tax settings, active industry packs, membership verification |
| `modules/branches` | `/api/v1/branches` | Branch creation, GPS coordinates, geofence radius, branch QR code generation |
| `modules/sales` | `/api/v1/business/sales` | POS sales orders, invoices, payment splitting (Cash/Card/UPI), cash drawers |
| `modules/catalogue` | `/api/v1/business/catalogue` | Item master, variants, barcodes, unit conversions, modifier groups, recipes |
| `modules/inventory` | `/api/v1/business/inventory` | Multi-warehouse stock balances, batch & expiry dates, purchase orders, GRN |
| `modules/restaurant` | `/api/v1/business/restaurant` | Dining floor plan, tables, table sessions, KDS order tickets, courses |
| `modules/hotel` | `/api/v1/business/hotel/*` | Hotel property, room types, rooms, ARI matrix, bookings, folios, Razorpay advance |
| `modules/customer` | `/api/v1/customer`, `/api/v1/checkins` | QR code scan processing, haversine geofence check, wallet balance, stamp cards |
| `modules/billing-reports` | `/api/v1/business/reports` | Sales reports, item sales breakdown, hotel RevPAR/ADR metrics, GST summaries |
| `modules/phase7` | `/api/v1/business/phase7` | Offline POS terminal sync, batch reconciliation, GST JSON export |
| `modules/health` | `/api/v1/health` | Automated health check for load balancers (PostgreSQL & Redis ping) |
| `modules/app-config` | `/api/v1/app` | Client version checking, force upgrade requirements, feature flags |

---

## 7. Frontend Architecture (`frontend` — React 18 + Vite + KLYRO)

### 7.1 Multi-Shell Layout System
The frontend application uses **React Router v6** with four distinct structural shells configured in `frontend/src/routes/klyroRoutes.jsx`:

1. **`AppShell` (Primary Business Operating System):**
   - Features a collapsible and pinnable desktop sidebar (`AppSidebar`), global search command palette (`CommandPalette` — `Ctrl+K`), quick branch switcher, role badge, notification drawer, and dev toolbar.
   - Houses the Executive Dashboard, Today Live Feed, Inventory Hub, Hotel Front Desk, Reports Hub, and Settings.
2. **`PosLayout` (Dedicated Billing Environment):**
   - Distraction-free, zero-clutter fullscreen viewport optimized for 16-hour cashier shifts.
   - Hotkey blitz bar (`F2` Bill, `F4` Hold, `F8` Discount, `F10` Pay), barcode auto-focus, thermal receipt auto-trigger.
3. **`FullscreenLayout` (Kitchen Display System):**
   - High-contrast, large-typography wallboard display for kitchen staff.
   - Audio beep on new tickets, order timer color coding (Green `<10m`, Amber `<20m`, Red `>20m`).
4. **`AuthLayout`:**
   - Premium split-screen layout with value proposition carousel on the left and accessible form components on the right.

### 7.2 The KLYRO Design System
- **Typography:** Plus Jakarta Sans (for prominent titles, KPI cards, currency metrics) and Inter (for dense data tables, POS line items, forms).
- **Core Palette:**
  - **Primary Brand Teal:** `#0F766E` / `#0D9488` (Stable, high-trust commercial feeling)
  - **Loyalty Saffron:** `#F59E0B` (Rewards, points accrual, VIP indicators)
  - **Offer Coral / Alert:** `#E5484D` / `#DC2626` (Expiring stock, urgent alerts, deletions)
  - **Surface Canvas:** Neutral Slate scale (`bg-slate-50` light / `bg-slate-900` dark)
- **Token Gallery:** Accessible in development at `/dev/design-system`.

### 7.3 HeyLane Marketing Portal (`frontend/src/marketing`)
- The public-facing site (`heylane.in`) runs inside the SPA under the `/`, `/platform`, `/industries`, `/customer-app`, and `/book-demo` routes.
- **CSS Isolation via Shadow DOM:** To prevent marketing styles from leaking into enterprise admin tables (and vice-versa), `MarketingSite.jsx` mounts the marketing application into a Shadow DOM host container using React's **`createPortal`**, ensuring standard React Context (including React Router navigation) remains 100% intact.

---

## 8. Mobile Architecture (`mobile/customer_app` — Flutter + Riverpod)

The customer app is built with **Flutter 3** and organized around feature-driven clean architecture:

1. **State Management:** Uses **Riverpod 2.x** (`NotifierProvider`, `AsyncNotifierProvider`) for unidirectional data flow and automatic lifecycle teardown.
2. **Fast QR Scanner (`features/checkin`):** Uses camera hardware acceleration to decode branch QR codes in under 1 second. Automatically queries device geolocation to validate the physical branch distance.
3. **Loyalty Wallet (`features/wallet`):** Live interactive stamp cards with haptic feedback on stamp collection, barcode and QR rendering for reward redemption, and balance ledgers.
4. **Hotel Stays (`features/hotel`):** Seamless hotel booking management, check-in countdowns, digital key access instructions, and real-time room folio billing inspection.

---

## 9. Database & Data Model (PostgreSQL 16 + Prisma)

The primary database schema in `apps/api/prisma/schema.prisma` is an enterprise-grade schema consisting of **104 Models** and **57 Enums**.

```text
+---------------------------------------------------------------------------------------------------+
|                                     PRISMA SCHEMA DOMAINS                                         |
+---------------------------------------------------------------------------------------------------+
| 1. Multi-Tenancy & Identity   : User, AuthSession, Business, Membership, Branch, Plan, Subscriptions|
| 2. Catalogue & Item Master    : Item, ItemVariant, ItemCategory, PriceList, ModifierGroup, Recipe |
| 3. Stock & Supply Chain       : StockLocation, StockBatch, StockLedger, PurchaseOrder, GoodsReceipt |
| 4. POS, Billing & Cash Desk   : SalesDocument, SalesLine, BillingPayment, CashDrawerSession       |
| 5. Dining & Restaurant        : DiningTable, TableSession, KitchenOrderTicket, KitchenStation    |
| 6. Hotel PMS & Reservation    : HotelProperty, HotelRoomType, HotelRoom, HotelBooking, HotelFolio |
| 7. Loyalty & Engagement       : LoyaltyProgram, LoyaltyWallet, LoyaltyTransaction, CheckIn        |
| 8. Enterprise & Migration     : IdempotencyKey, AuditLog, OutboxEvent, MigrationRun, Cutover      |
+---------------------------------------------------------------------------------------------------+
```

### 9.1 Key Entity Highlights
- **`Business` & `Branch`:** Multi-branch hierarchy supporting independent geofences, tax profiles, price lists, and stock locations.
- **`Membership`:** Many-to-many relationship between `User` and `Business` with granular roles (`OWNER`, `ADMIN`, `MANAGER`, `CASHIER`, `FRONT_DESK`, `KITCHEN`, `STAFF`).
- **`SalesDocument` & `SalesLine`:** Authoritative POS tax invoices. Stores immutable financial snapshots, CGST/SGST/IGST breakdown, item discounts, and payment splits.
- **`HotelBooking` & `HotelFolio`:** End-to-end hospitality ledger. Links room nights, daily tariff rate plans, additional guest charges (room service, laundry, restaurant bills), and advance payments.
- **`StockLedger` & `StockBatch`:** Double-entry perpetual inventory movement log. Tracks every item change with FIFO / batch expiry tracking.
- **`LoyaltyWallet` & `LoyaltyTransaction`:** Immutable point and stamp transaction history preventing duplicate rewards or negative balances.

---

## 10. Multi-Vertical Operations & Business Workflows

### 10.1 High-Speed Retail & Grocery Billing Flow
```text
[Cashier Opens Terminal] ──> [Barcode Scanner / F2 Search] ──> [Auto-fetch Batch & MRP]
                                                                        │
                                                                        ▼
[WhatsApp E-Bill Sent] <── [Thermal Print Triggered] <── [Split Payment: Cash/UPI]
```

### 10.2 Hotel 45-Second Guest Check-in Flow
```text
[Guest Arrives] ──> [Lookup Booking / Tape Chart] ──> [Digital Aadhaar Scan]
                                                              │
                                                              ▼
[Folio Active for Charges] <── [Key Card Assigned] <── [Collect Advance / Deposit]
```

### 10.3 Restaurant Table & Kitchen Flow
```text
[Host Assigns Table] ──> [Waiter Takes Order on Tablet] ──> [KOT Dispatched to KDS]
                                                                    │
                                                                    ▼
[Consolidated Bill Issued] <── [Chef Marks Item Ready] <── [Display by Kitchen Station]
```

### 10.4 Customer In-Store QR Loyalty Flow
```text
[Customer Scans Branch QR] ──> [Browser/App Verifies GPS Proximity (<100m)]
                                                 │
                                                 ▼
[Auto-Reward Unlocked] <── [Stamp / Points Credited] <── [Validation Passed]
```

---

## 11. Security, Tenancy & Resilience Architecture

1. **Cryptographic Identity & Password Hashing:** All user passwords use Argon2id with memory-hard parameters (`m=65536, t=3, p=4`).
2. **Session Family Rotation:** Refresh tokens are stored strictly as SHA-256 hashes. Attempting to replay an old refresh token instantly revokes the entire session family, stopping token hijacking in its tracks.
3. **Cross-Tenant Data Isolation:** Every database read and write requires verified membership tenancy verification. A user cannot read another merchant's records by altering URL parameters.
4. **Idempotency Safeguards:** Sensitive mutation endpoints enforce RFC-compliant idempotency checking, returning the cached response if a duplicate request arrives.
5. **Decimals for Financial Invariants:** Floating-point math is banned. All prices, GST values, discounts, and payments are stored and calculated using exact `Decimal(12,2)`.

---

## 12. Recent Project Modifications & Critical Fixes

### 12.1 Marketing Site Shadow DOM Portal Architecture
- **Problem:** Embedding the new HeyLane marketing application inside the main React Router tree triggered `Uncaught TypeError: Cannot destructure property 'basename' of 'React2.useContext(...)' as it is null` whenever `<Link>` components rendered, accompanied by React 18 synchronous root unmount warnings.
- **Root Cause:** An isolated `createRoot()` call was being used inside `useLayoutEffect`, severing the React Router context from the host component tree.
- **Resolution:** Refactored [MarketingSite.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/marketing/MarketingSite.jsx) to utilize **`createPortal`** (`react-dom`). This cleanly mounts the DOM into the Shadow DOM root for complete CSS encapsulation while preserving full React Context and router ancestry.

### 12.2 Authentication Normalization & Post-Login Redirection Loop
- **Problem:** Business owners attempting to log in on `/login` saw the page load for half a second and immediately kick them back to `/login` ("i login it not login").
- **Root Cause:** 
  1. `normalizeNestUser` in [authStore.js](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/store/authStore.js) set `user.role = "OWNER"`.
  2. [LoginPage.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(auth)/login/page.jsx) checked strictly `role === 'BUSINESS_ADMIN'`. Because `"OWNER" !== "BUSINESS_ADMIN"`, it navigated to `/customer/dashboard`.
  3. [CustomerLayout](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(customer)/layout.js) checked `if (user.role !== "CUSTOMER") navigate('/login')`, creating an immediate bounce loop.
- **Resolution:**
  - Updated `normalizeNestUser` to set `role: "BUSINESS_ADMIN"` with `membershipRole: "OWNER"` (or specific role) for any user with business affiliations.
  - Upgraded [LoginPage.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(auth)/login/page.jsx), [App.jsx](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/App.jsx) (`LandingGuard`), and [BusinessAdminLayout](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/frontend/src/pages/(business-admin)/layout.js) to recognize all membership roles (`OWNER`, `ADMIN`, `MANAGER`, `CASHIER`, `FRONT_DESK`, `STAFF`).
  - Added safety catch in `CustomerLayout` to redirect logged-in business users to `/dashboard/business` instead of kicking them out to `/login`.

### 12.3 Seed Database & Password Integrity
- **Problem:** Database seed accounts (`owner@kalingaresidency.com`) had `passwordHash: null`, causing credential verification failures.
- **Resolution:** Updated [seed.ts](file:///d:/Logisaar-product/Digital%20Loyalty%20Voucher%20SaaS/apps/api/scripts/seed.ts) to generate secure Argon2id hashes for demo accounts.

---

## 13. Deployment, Infrastructure & Dev Environment

### 13.1 Local Development Quick Start
```bash
# 1. Install root dependencies
npm install

# 2. Start PostgreSQL (Port 5432) & Redis (Port 6379)
docker-compose up -d postgres redis

# 3. Setup database schema & seed demo data
cd apps/api
npx prisma migrate deploy
npm run seed

# 4. Start NestJS Fastify Backend (Port 4000)
npm run dev

# 5. In a second terminal, start React / Vite Frontend (Port 3000)
cd frontend
npm run dev

# 6. (Optional) Run Mobile Customer App
cd mobile/customer_app
flutter run
```

### 13.2 Port Allocations
| Service | Local Dev Port | Production Docker Port | Notes |
|---|---|---|---|
| **Frontend Web** | `http://localhost:3000` | Container port 80 (mapped to 3004) | Proxies `/api` to port 4000 |
| **Backend API** | `http://localhost:4000` | Container port 4000 (mapped to 6003) | Fastify HTTP server |
| **Swagger Docs** | `http://localhost:4000/api/docs` | Public `/api/docs` | Interactive OpenAPI playground |
| **HeyLane Marketing** | `http://localhost:4173` | Container port 4173 | Standalone preview server |
| **PostgreSQL** | `localhost:5432` | Container port 5432 (mapped to 5434) | Authoritative database |
| **Redis** | `localhost:6379` | Container port 6379 | Cache, BullMQ queues, rate limiting |

---

## 14. Complete Route & Feature Reference

### 14.1 Web Application Routes (`frontend`)
```text
PUBLIC & MARKETING
/                                   HeyLane Public Homepage
/platform                           Platform capabilities overview
/platform/customer-inbox            WhatsApp & customer messaging feature
/industries                         Industry solutions directory
/industries/grocery-kirana          Grocery & Kirana workflows
/industries/retail                  Retail & apparel workflows
/industries/restaurants             Restaurant, cafe & bar workflows
/industries/hotels                  Hotel PMS & room management workflows
/about                              Company & vision
/customer-app                       Customer mobile app download
/book-demo                          Interactive demo & onboarding inquiry

AUTHENTICATION & ONBOARDING
/login                              Unified Sign In (Phone OTP / Password)
/register-business                  Business registration & store creation
/verify-email                       Email OTP verification
/forgot-password                    Password reset flow
/onboarding/create-business         Store setup wizard
/onboarding/overview-flow           Platform visual tour
/onboarding/getting-started         Hardware checklist & launch steps

KLYRO BUSINESS ADMIN (AppShell Layout)
/dashboard                          Executive dashboard & analytics
/dashboard/business                 Unified store summary & metrics
/dashboard/today                    Real-time transaction feed
/dashboard/branches-comparison      Multi-branch comparative analytics
/reports                            Reports hub & financial exports
/reports/sales                      Granular sales & item ledger
/reports/hotel                      Hotel performance (RevPAR, ADR, Occupancy)

POINT OF SALE (PosLayout & FullscreenLayout)
/pos/counter                        High-speed counter billing terminal
/pos/terminal                       F2 Blitz fast barcode POS
/pos/standalone/counter             Independent counter terminal view
/restaurant/tables/:id/order        In-dining table order pad
/restaurant/kds                     Kitchen Display System (Fullscreen)

HOSPITALITY & HOTEL PMS
/hotel/front-desk                   Front desk dashboard & live tape chart
/hotel/front-desk/today             Daily arrivals, stays, and departures
/hotel/rates-availability           Rate matrix, occupancy & restriction calendar
/hotel/rooms-types                  Room inventory & category configuration
/hotel/bookings                     Booking directory & advance payments
/hotel/housekeeping                 Housekeeping board & room status toggles
/hotel/settings                     Property settings, taxes & check-in policies

INVENTORY & SUPPLY CHAIN
/inventory/items                    Item master, barcodes & variants
/inventory/items/new                Product creation wizard
/inventory/stock-adjustment         Manual count & write-off adjustment
/inventory/suppliers                Vendor directory & payment terms
/inventory/purchase-orders          PO creation & supplier dispatch
/inventory/goods-receipt            Goods Receipt Note (GRN) inwarding
/inventory/pharmacy/expiry          Batch expiry & disposal tracking

CUSTOMER RETENTION & LOYALTY
/customers                          Customer master directory & CRM
/customers/:id                      Customer profile, spend history & visits
/loyalty/directory                  Loyalty program member list
/loyalty/settings                   Stamp cards, points rules & tiers
/loyalty/rewards                    Reward catalog & redemption thresholds
/loyalty/coupons                    Coupon creation & campaign scheduling
/marketing/campaigns                Automated WhatsApp promotional broadcasts

SYSTEM CONTROLS & DEV TOOLS
/settings/modules                   Business vertical pack toggles
/settings/roles                     Staff permissions & pin codes
/settings/audit                     Tamper-evident system audit log
/settings/printers                  ESC/POS thermal printer setup
/account/profile                    Store profile, logo & tax GSTIN
/dev/design-system                  Live KLYRO Design System token gallery
```

### 14.2 API Endpoint Summary (`apps/api`)
```text
IDENTITY & SESSIONS
POST   /api/v1/auth/register/business        Create owner, business & membership
POST   /api/v1/auth/register/customer        Create customer account
POST   /api/v1/auth/login                    Password authentication & JWT issuance
POST   /api/v1/auth/refresh                  Rotate refresh token & issue new access token
GET    /api/v1/auth/me                       Fetch authenticated principal profile
POST   /api/v1/auth/logout                   Revoke refresh token & session

TENANCY & BRANCHES
GET    /api/v1/tenancy/current               Current tenant business metadata
GET    /api/v1/branches                      List all branches for active tenant
POST   /api/v1/branches                      Create new branch with GPS coordinates
GET    /api/v1/branches/:id/qr               Generate encrypted branch check-in QR

CATALOGUE & INVENTORY
GET    /api/v1/business/catalogue/items      Search item master & variants
POST   /api/v1/business/catalogue/items      Create item with pricing & tax rates
GET    /api/v1/business/inventory/balances   Warehouse stock levels by batch
POST   /api/v1/business/inventory/grn        Record goods receipt note & update stock

SALES & BILLING
POST   /api/v1/business/sales/orders         Create POS order (Idempotent)
POST   /api/v1/business/sales/checkout       Process payment & finalize tax invoice
POST   /api/v1/business/sales/cash-drawer    Open / Close cashier shift

HOTEL OPERATIONS
GET    /api/v1/business/hotel/properties     List properties & room types
GET    /api/v1/business/hotel/ari            Fetch availability, rates & inventory
POST   /api/v1/business/hotel/bookings       Create reservation & issue hold
POST   /api/v1/business/hotel/checkin        Guest check-in & room assignment
GET    /api/v1/business/hotel/folio/:id      Retrieve real-time guest folio charges

CUSTOMER CHECK-INS
POST   /api/v1/checkins                      Process QR scan with GPS distance check
GET    /api/v1/customer/wallet               Fetch active stamp cards & points
```

---

*Document verified against authoritative repository source files in `apps/api/`, `frontend/`, `mobile/customer_app/`, and `packages/` as of October 2026.*
