# HeyLane System — Comprehensive Project Analysis, Features, Architecture & Operational Guide

> **Authoritative Technical Specification & Codebase Analysis**  
> **Brand & Platforms:** **HeyLane** (Hyperlocal Consumer Super-App & Discovery) & **KLYRO by Logisaar** (Merchant ERP, Multi-Terminal POS & Hotel PMS Operating System)  
> **Version:** 4.2.0 (Enterprise Multi-Tenant Monorepo)  
> **Monorepo Workspaces:** `apps/api`, `frontend`, `mobile/customer_app`, `super-admin`, `packages/*`  
> **Status:** Production-Ready & Actively Verified (PostgreSQL 16, NestJS/Fastify, React 18, Flutter 3)  

---

## 1. Executive Summary & Brand Evolution

The project originated as **ScanLoyal** (a digital stamp-card and voucher platform) and has evolved into **HeyLane** — an end-to-end hyperlocal commerce ecosystem built by **Logisaar Technologies Pvt Ltd** in Bhubaneswar, Odisha:

1. **HeyLane ([heylane.in](https://heylane.in)) Consumer Super-App:**  
   "Your neighbourhood. All connected." A cross-platform hyperlocal lifestyle, discovery, and loyalty super-app:
   - **Lane Maps & Directory:** Geo-located discovery of dining, cafés, stays/hotels, kirana/supermarkets, salons, pharmacies, and clinics.
   - **HeyLane Dining & Table QR:** Digital table menus, real-time live ordering, bill settlement, and instant reward point credits.
   - **HeyLane Stays & Hotel Booking:** Direct guest booking, live ARI (Availability, Rates & Inventory), room type selection, booking holds, and instant confirmations.
   - **HeyLane Salon & Grooming:** Real-time salon discovery, service catalog selection, slot bookings, and appointment tracking.
   - **HeyLane Kirana & Quick Retail:** Neighborhood grocery catalogs, instant store orders, manual digital receipts, and low-stock replenishment tracking.
   - **HeyLane Chat & Support:** Live in-app messaging, automated AI Concierge in English, Odia & Hindi, 24/7 hotline integration, and ticket tracking.
   - **Points & Member Passes:** Business-specific points, validity tiers, digital stamp passes, and milestone vouchers.

2. **KLYRO Commercial Suite (Merchant ERP, POS & Hospitality OS):**  
   Enterprise operations suite for local businesses, merchants, hoteliers, and restaurateurs:
   - **High-Speed Billing & POS:** Sub-second thermal invoice printing, F2 Blitz mode, barcode scanning, multi-terminal cash drawers, and GST compliance.
   - **Hotel Property Management System (PMS):** Room tape-chart matrix, 45-second digital check-in with KYC/Aadhaar capture, rate plans, room holds, night audits, and housekeeping boards.
   - **Restaurant Operations & KDS:** Dynamic dining floor plans, table sessions, Kitchen Display System (KDS) stations, and kitchen order ticket (KOT) workflows.
   - **Inventory, Batches & Purchasing:** Multi-location stock tracking, batch/expiry controls, purchase orders, goods receipts (GRN), and supplier ledgers.
   - **Merchant Growth & Marketing:** Automated loyalty points, digital coupon redemption, WhatsApp messaging, and AI review prompts.

3. **Super-Admin Platform (`super-admin`):**  
   Centralized platform governance for Logisaar administrators: multi-tenant provisioning, subscription tiers, fraud detection, ad banners, and creator partner affiliate payouts.

---

## 2. Monorepo Architecture & Directory Structure

```text
HeyLane_System/
├── apps/
│   └── api/                         # NestJS + Fastify high-throughput backend
│       ├── prisma/                  # Prisma 6 schema (100+ tables) & versioned migrations
│       └── src/
│           ├── common/              # Auth guards, decorators, error filters, redis cache
│           └── modules/             # 17 Feature Domain Modules
│               ├── admin/           # Super-admin operations, fraud, tenant controls
│               ├── app-config/      # Dynamic runtime environment & system settings
│               ├── billing-core/    # Core sales documents, series, lines, discounts
│               ├── billing-reports/ # P&L, sales, tax, inventory valuation reports
│               ├── branches/        # Multi-branch geofencing, addresses, phone mapping
│               ├── catalogue/       # Items, categories, variants, units, price lists
│               ├── customer/        # Customer endpoints: nearby, dining, kirana, support, FAQs
│               ├── health/          # Kubernetes/system health & uptime probes
│               ├── hotel/           # Stays, ARI engine, rate plans, booking holds, night audits
│               ├── identity/        # Auth, JWT, OTP, session management, RBAC
│               ├── inventory/       # Stock balances, ledger, batches, transfers, counts
│               ├── phase7/          # Offline operations, GST tax exports, loyalty programs
│               ├── restaurant/      # Dining tables, sessions, KOT, kitchen stations
│               ├── sales/           # POS terminals, cash drawers, tender settlement
│               ├── salon/           # Salon services, bookings, staff, attendance, salaries
│               ├── setup/           # First-time business setup wizards & demo data seeds
│               └── tenancy/         # Tenant isolation, business profiles, industry packs
├── frontend/                        # KLYRO Merchant Portal & Business Suite (React 18 + Vite 5)
│   ├── src/
│   │   ├── modules/                 # Merchant modules: billing, inventory, hotel, dining, salon
│   │   ├── shared/                  # KLYRO design system, widgets, tables, modals, forms
│   │   └── routes/                  # React router navigation hierarchy
├── mobile/
│   └── customer_app/                # HeyLane Consumer Super-App (Flutter 3 + Riverpod)
│       ├── lib/
│       │   ├── app/                 # Entry point, theme, router, localizations
│       │   ├── core/                # Dio client, Drift DB, local-first cache, failover
│       │   └── features/            # Feature-first domain modules:
│       │       ├── auth/            # OTP login, session controllers, secure storage
│       │       ├── checkin/         # Camera QR scanner, geofenced venue check-ins
│       │       ├── hotel/           # Hotel stays search, ARI dates, room holds, booking
│       │       ├── kirana/          # Grocery catalog, shopping cart, bill PDF generation
│       │       ├── nearby/          # Interactive Lane Map, OpenStreetMap tiles, geocoding
│       │       ├── ordering/        # Dining floor directory, digital table menus, KOT cart
│       │       ├── salon/           # Salon service browsing, stylist selection, slot booking
│       │       ├── superapp/        # Unified bottom nav, AI concierge, dynamic feeds
│       │       └── support/         # Contact helpdesk, live FAQs, ticket generation
├── packages/                        # Shared monorepo libraries & contracts
├── super-admin/                     # Platform administrator web portal
├── tools/                           # Verification scripts, smoke tests, load tests
└── docker-compose.yml               # PostgreSQL, Redis, backend & web container definitions
```

---

## 3. Technology Stack Matrix

| Layer | Technologies & Libraries |
|---|---|
| **Backend Framework** | Node.js (>=22.12.0), NestJS 11, Fastify HTTP Engine, TypeScript |
| **Database & ORM** | PostgreSQL 16, Prisma ORM 6 with full schema version migrations |
| **Cache & Queue** | Redis, in-memory caching layer, BullMQ background queues |
| **Merchant Web (KLYRO)** | React 18, Vite 5, Tailwind CSS, Lucide Icons, React Router 6 |
| **Customer Mobile App** | Flutter 3.24+, Dart 3.5+, Flutter Riverpod (Notifier/AsyncNotifier), Drift SQLite |
| **Maps & Geolocation** | OpenStreetMap, OpenFreeMap, Leaflet / Flutter Map, Haversine geo-distance |
| **Authentication & Auth** | Argon2id password hashing, Dual JWT (Access + Refresh), Phone/SMS OTP, Multi-tenant RBAC |
| **Payments & Invoicing** | Razorpay PG, UPI Deep-linking, Static & Dynamic BharatQR, GST E-Invoicing |
| **Testing & Quality** | Flutter Widget & Integration tests, Jest / NestJS Controller & Service specs, TestSprite |

---

## 4. Complete Feature Catalogue & Live Functionality

### 4.1 Hyperlocal Discovery & Lane Maps
- **Real-Time Geolocation:** Detects user location or allows manual locality selection across Smart City Bhubaneswar, Puri, and Cuttack.
- **Bounding Box & Geofencing Queries:** `/customer/nearby-branches` returns verified operational merchant locations with calculated distance, vibe scores, and live operational status.
- **Category Filtering:** Filter seamlessly across Cafés, Dining, Hotels & Stays, Salons, and Kirana Supermarkets.

### 4.2 Dining & Table QR Ordering
- **Digital Menu System:** Queries real-time menu variants, modifier groups, and price lists via `/customer/dining/businesses/:id/menu`.
- **Authoritative Tax Calculation:** Automatic GST/composition tax computation (`calculateTax`) based on merchant tax profiles.
- **QR Code Table Sessions:** Scan physical table standees to lock table number and place real-time kitchen orders.
- **Kitchen Display System (KDS):** Direct routing of kitchen order tickets (KOT) to designated kitchen stations (Hot Kitchen, Cold Pantry, Bar).

### 4.3 Stays & Hotel PMS
- **ARI Engine (Availability, Rates & Inventory):** Dynamic daily rates, occupancy restrictions, minimum stays, and stop-sells.
- **Hold & Booking Pipeline:**
  1. Instant Room Rate Quote calculation.
  2. Cryptographic signature and temporary room hold reservation.
  3. Seamless guest confirmation with instant booking voucher.
- **Extranet Operations:** Tape-chart room grid, Aadhaar KYC scanning, digital guest registration cards (GRC), folios, and night audits.

### 4.4 Kirana & Neighborhood Retail
- **Quick Storefront:** Live catalog of daily essentials, dairy, FMCG, and personal care.
- **Local PDF Bill Generation:** Offline-capable bill generation (`kirana_bill_pdf_service.dart`) with store branding and QR verification.
- **Order Tracking:** Real-time state machine for orders: `PENDING` -> `PREPARING` -> `READY_FOR_PICKUP` -> `DELIVERED`.

### 4.5 Salon & Grooming
- **Verified Directory:** Real-time lookup of unisex, men's, and women's luxury salons via `/customer/salon/directory`.
- **Slot & Stylist Booking:** Choose treatments (hair care, facial, spa), pick preferred stylists, and book dedicated time slots.
- **Customer Notifications:** Real-time SMS and in-app alerts on appointment confirmations and queue progress.

### 4.6 Help, Support & AI Concierge
- **Zero-Mock Helpdesk:** All dummy data eliminated. Live tickets generated with tracking IDs (`HL-XXXXX`) via `/customer/support`.
- **Dynamic FAQ Hub:** Searchable, categorized FAQs loaded directly from `/customer/support/faqs`.
- **Multilingual AI Concierge:** Modal assistant supporting Odia (ଓଡ଼ିଆ), Hindi, and English.
- **Direct Redressal Channels:** Integrated 24/7 hotline (`1800-419-LANE`), priority WhatsApp chat, and grievance redressal officer contact.

---

## 5. Security, Tenancy & Resilience Architecture

1. **Multi-Tenant Data Isolation:**  
   Every operational table (`branches`, `items`, `sales_documents`, `dining_tables`, `hotel_rooms`) enforces `business_id` scoping. Backend repositories utilize `TenantContext` to ensure merchants cannot access or alter neighboring tenant records.

2. **Dual-Origin Network Failover:**  
   The mobile client incorporates a `DualOriginFailoverInterceptor`:
   - Primary: Local development backend (`127.0.0.1:4000` or LAN Wi-Fi `192.168.31.46:4000`).
   - Secondary: Production Cloud API (`https://api.heylane.in/api/v1`).
   - Seamlessly switches to ensure continuous availability during local testing or network drops.

3. **Local-First Caching & Offline Continuity:**  
   Drift SQLite local database caches customer profiles, recent orders, and notifications. Screens display warm cached data instantly while refreshing asynchronously in the background.

4. **Zero-Loophole Production Hardening:**  
   - All passwords hashed via Argon2id with unique salts.
   - Idempotency key verification (`Idempotency-Key` header) across financial transactions, booking holds, and order submissions.
   - Comprehensive rate limiting and structured PII masking in production logs.

---

## 6. Verification & Automated Test Status

| Test Suite | Scope | Status |
|---|---|---|
| `dining_flow_test.dart` | Dining directories, QR table menus, KOT orders, Cart state | **12 / 12 Passed** |
| `support_reviews_payment_screens_test.dart` | Helpdesk, live FAQs, ticket submission, dynamic profile greetings | **6 / 6 Passed** |
| `widget_test.dart` | Super-app root initialization, navigation, and entry routing | **1 / 1 Passed** |
| `Prisma Database Migrations` | Baseline, GST rates, dining reads, menu details, cleanup | **18 / 18 Applied** |
| `API Smoke Tests` | `/health`, `/nearby-branches`, `/dining/businesses`, `/support/faqs`, `/salon/directory`, `/kirana/directory` | **100% Passed (200 OK)** |

---

## 7. Operational Commands Quick Reference

```powershell
# 1. Start the API Backend (NestJS on Port 4000)
node apps/api/dist/main.js

# 2. Re-compile API Backend
cd apps/api; npx tsc -p tsconfig.build.json

# 3. Apply Database Migrations
cd apps/api; npx prisma migrate deploy

# 4. Run Mobile App Tests
cd mobile/customer_app; flutter test

# 5. Launch Customer Mobile App
cd mobile/customer_app; flutter run -d chrome
# or for connected Android phone:
flutter run -d <device-id>
```
