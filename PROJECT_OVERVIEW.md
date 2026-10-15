# 📋 Digital Loyalty Voucher SaaS — Complete Project Overview

> **Product Name:** ScanLoyal (by LogiSaar)
> **Version:** 1.0.0 (Production-Ready)
> **Domain:** [loyalty.logisaar.in](https://loyalty.logisaar.in)
> **Purpose:** Multi-tenant digital loyalty & customer retention SaaS for brick-and-mortar merchants

---

## 📌 Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Tech Stack](#2-tech-stack)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Project Directory Structure](#4-project-directory-structure)
5. [User Roles & Personas](#5-user-roles--personas)
6. [Backend — Full Architecture](#6-backend--full-architecture)
7. [Frontend — Full Architecture](#7-frontend--full-architecture)
8. [Database Schema (PostgreSQL + Prisma)](#8-database-schema-postgresql--prisma)
9. [Core Business Workflows](#9-core-business-workflows)
10. [Security Architecture](#10-security-architecture)
11. [Deployment & Infrastructure](#11-deployment--infrastructure)
12. [Key Feature Reference](#12-key-feature-reference)
13. [API Route Reference](#13-api-route-reference)

---

## 1. Executive Summary

**ScanLoyal** is a mobile-first, multi-tenant SaaS loyalty platform. Brick-and-mortar merchants (retail, dining, salons) can:

- Create digital stamp cards and custom loyalty tiers
- Generate geofenced QR codes for branch check-ins
- Manage coupons, rewards, and customer notifications
- View analytics, control staff, and configure branding
- Subscribe to plans via Razorpay payment integration

**Customers** visit a shop, scan the QR code on their mobile browser (no app download needed), verify their GPS location, and earn stamps or loyalty points. Rewards unlock automatically or via admin approval.

---

## 2. Tech Stack

### Frontend
| Technology | Role |
|---|---|
| **React 18** | UI framework (SPA) |
| **Vite 5** | Build tool & dev server |
| **TailwindCSS 3** | Utility-first CSS styling |
| **React Router v6** | Client-side routing |
| **TanStack Query v5** | Server state, caching, data fetching |
| **Zustand** | Client-side global state (auth) |
| **Axios** | HTTP client with interceptors |
| **Radix UI** | Headless accessible UI components |
| **Lucide React** | Icon library |
| **Recharts** | Analytics charts |
| **React Leaflet** | Map rendering (branch GPS view) |
| **html5-qrcode** | QR code scanner (Paytm-style overlay) |
| **jsPDF** | Client-side PDF generation |
| **React Hook Form + Zod** | Form handling & validation |

### Backend
| Technology | Role |
|---|---|
| **Node.js (ESM)** | Runtime |
| **Express.js 4** | HTTP framework |
| **Prisma ORM 5** | Database access layer |
| **PostgreSQL 16** | Relational database |
| **Argon2** | Password hashing |
| **jsonwebtoken** | JWT access & refresh tokens |
| **Multer** | File uploads (logos, icons) |
| **PDFKit** | Server-side PDF (QR poster) |
| **qrcode** | QR code generation |
| **Nodemailer** | Email (OTP, password reset) |
| **Razorpay SDK** | Payment gateway |
| **web-push** | Web Push Notifications (VAPID) |
| **Winston** | Structured logging |
| **Zod** | Runtime input validation |
| **Swagger** | API documentation (`/api/docs`) |
| **Helmet, CORS** | Security headers |
| **express-rate-limit** | Rate limiting |

### Infrastructure
| Component | Technology |
|---|---|
| **Containerization** | Docker + Docker Compose |
| **Reverse Proxy** | Nginx (SSL, routing, gzip) |
| **SSL** | Let's Encrypt / Certbot |
| **Database** | PostgreSQL 16 (Docker container) |
| **Production Server** | VPS at `72.61.169.195` |

---

## 3. High-Level Architecture

```
Browser / Mobile PWA
        |
        | HTTPS
        v
 +------------------------+
 |   Nginx Reverse Proxy  |  (Host -- SSL termination, gzip, routing)
 +------+-----------------+
        |
   +----+-----+
   v          v
Frontend   Backend
Container  Container
(Port 3004)(Port 6003)
Nginx+React Node.js/Express
Static SPA    |
              | Prisma Client
              v
         PostgreSQL
          Database
         (Port 5434)
```

### Docker Services
| Service | Container | Ports |
|---|---|---|
| `postgres` | `dlv_postgres` | `5434:5432` |
| `backend` | `dlv_backend` | `6003:4000` |
| `frontend` | `dlv_frontend` | `3004:80` |

---

## 4. Project Directory Structure

```
Digital Loyalty Voucher SaaS/
|-- .env.example               # Environment variable template
|-- .gitignore
|-- PRD.md                     # Product Requirements Document
|-- README.md
|-- docker-compose.yml         # Multi-container orchestration
|-- PROJECT_OVERVIEW.md        # THIS FILE
|
|-- nginx/
|   +-- nginx.conf             # Host-level Nginx config (SSL, proxy)
|
|-- docs/
|   |-- database_schema.md     # ER diagram + table list
|   +-- deployment.md          # Deployment instructions
|
|-- backend/                   # Node.js/Express API
|   |-- Dockerfile
|   |-- package.json
|   |-- .env
|   |-- prisma/
|   |   |-- schema.prisma      # Full DB schema (31 models)
|   |   |-- seed.js            # Seed script
|   |   |-- seed_reviews.js    # Review template seeder
|   |   +-- migrations/        # Prisma migration history
|   +-- src/
|       |-- server.js          # Bootstrap (DB connect, start server)
|       |-- app.js             # Express app factory (middleware, routes)
|       |-- config/
|       |   |-- env.js         # Validated environment variables
|       |   |-- prisma.js      # Singleton Prisma client
|       |   +-- swagger.js     # OpenAPI spec config
|       |-- middlewares/
|       |   |-- auth.middleware.js       # JWT auth, RBAC, token helpers
|       |   |-- error.middleware.js      # Global error handler
|       |   |-- rateLimit.middleware.js  # Rate limiters (4 zones)
|       |   |-- validate.middleware.js   # Zod schema validation
|       |   |-- audit.middleware.js      # Audit log writer
|       |   +-- creatorAuth.middleware.js
|       |-- modules/
|       |   |-- auth/            (auth.routes, auth.controller, auth.service, auth.validator)
|       |   |-- admin/           (admin.routes -- Super Admin panel)
|       |   |-- business/        (business.routes)
|       |   |-- branch/          (branch.routes)
|       |   |-- customer/        (customer.routes)
|       |   |-- checkin/         (checkin.routes, checkin.service)
|       |   |-- loyalty/         (loyalty.routes)
|       |   |-- loyalty-approval/(loyalty-approval.routes)
|       |   |-- reward/          (reward.routes)
|       |   |-- coupon/          (coupon.routes)
|       |   |-- subscription/    (subscription.routes -- Razorpay)
|       |   |-- analytics/       (analytics.routes)
|       |   |-- notification/    (notification.routes)
|       |   |-- reviews/         (review.routes -- AI reviews)
|       |   |-- poster/          (poster.routes, poster.controller)
|       |   +-- creator/         (creator.routes -- Partner program)
|       +-- utils/
|           |-- email.js        # Nodemailer email sender
|           |-- haversine.js    # GPS distance calculation
|           |-- ip.js           # Client IP resolver
|           |-- logger.js       # Winston logger + daily rotation
|           |-- otp.js          # OTP generation & hashing
|           |-- pagination.js   # parsePagination, buildPaginationMeta
|           |-- pdfGenerator.js # A4 QR poster PDF builder (PDFKit)
|           |-- qrGenerator.js  # QR code image generator
|           |-- response.js     # Unified API response helpers
|           +-- update_plan_limit.js
|
+-- frontend/                  # React SPA
    |-- Dockerfile
    |-- package.json
    |-- vite.config.js
    |-- tailwind.config.js
    |-- index.html
    |-- nginx.conf             # Frontend Nginx (static serving + gzip)
    +-- src/
        |-- main.jsx           # React entry point
        |-- App.jsx            # Root router + lazy page loading
        |-- index.css          # Global styles, design tokens
        |-- store/
        |   +-- authStore.js   # Zustand auth store
        |-- lib/
        |   |-- api.js         # Axios client + interceptors + token refresh
        |   |-- pushSubscription.js
        |   +-- utils.js
        |-- hooks/
        |   +-- useGeolocation.js  # Browser GPS hook
        |-- components/
        |   |-- BranchMap.jsx       # React Leaflet map
        |   |-- BusinessBottomNav.jsx
        |   |-- Loader.jsx
        |   |-- SubscriberMap.jsx
        |   +-- ui/                 # Radix UI + shadcn primitives
        +-- pages/
            |-- layout.js           # Root layout
            |-- page.js             # Public landing page
            |-- privacy-policy.js
            |-- terms-of-service.js
            |-- creator-auth.jsx
            |-- creator-dashboard.jsx
            |-- (auth)/
            |   |-- login/page.jsx
            |   |-- verify-email/page.js
            |   |-- forgot-password/page.js
            |   +-- register-business/page.jsx
            |-- (customer)/
            |   |-- layout.js
            |   |-- dashboard/page.js
            |   |-- checkin/page.js
            |   |-- history/page.js
            |   |-- loyalty-history/page.js
            |   |-- profile/page.js
            |   +-- review/page.js
            |-- (business-admin)/
            |   |-- layout.js
            |   +-- dashboard/business/
            |       |-- page.js         (main dashboard)
            |       |-- analytics/
            |       |-- branches/
            |       |-- branding/
            |       |-- checkins/
            |       |-- coupons/
            |       |-- loyalty/
            |       |-- loyalty-config/
            |       |-- notifications/
            |       |-- posters/
            |       |-- profile/
            |       |-- redemptions/
            |       |-- rewards/
            |       +-- approvals/
            +-- (super-admin)/
                |-- layout.js
                +-- dashboard/super/
                    |-- page.js         (main SA dashboard)
                    |-- ads/
                    |-- businesses/
                    |-- creators/
                    |-- fraud/
                    |-- payments/
                    |-- posters/
                    +-- support/
```

---

## 5. User Roles & Personas

There are 4 roles in the system. Every user in the database has a `role` field.

| Role | Who | Auth Method | Access |
|---|---|---|---|
| `SUPER_ADMIN` | Platform owner (LogiSaar team) | Password | Full platform access, manage all businesses, plans, settings, fraud |
| `BUSINESS_ADMIN` | Merchant owner | Password | Own business: branches, loyalty, analytics, staff, coupons, branding |
| `STAFF` | Store employee | Password | Check-in validation, reward redemption |
| `CUSTOMER` | End consumer | OTP (phone) or password | Scan QR, earn points/stamps, redeem rewards, view history |

### Role-Based Dashboard Routing
```
Login --> role check -->
  SUPER_ADMIN    --> /dashboard/super
  BUSINESS_ADMIN --> /dashboard/business
  CUSTOMER       --> /dashboard  (or redirect to pending check-in)
  STAFF          --> /dashboard/business (limited view)
```

---

## 6. Backend — Full Architecture

### 6.1 Server Bootstrap (server.js)

Startup sequence on `npm start`:
1. Load `.env` via `dotenv/config`
2. Ensure required directories exist (`uploads/`, `logs/`)
3. `prisma.$connect()` — verify database connection
4. `seedDefaultSettings()` — insert system settings if missing (platform_fee=999, gst_percent=18, etc.)
5. `seedPosterTemplates()` — insert default poster designs if missing
6. `createApp()` — build Express app
7. `app.listen(PORT)` — start HTTP server
8. `setupGracefulShutdown()` — handle SIGTERM/SIGINT, force exit after 10s

### 6.2 Express App (app.js)

Middleware stack applied in order:
```
trust proxy (1)          -- correct IP behind Nginx
helmet(...)              -- security headers (CSP, HSTS, etc.)
cors(...)                -- allow listed origins + credentials
compression()            -- gzip all responses
cookieParser()           -- parse httpOnly cookies
express.json(10mb)       -- parse JSON body
express.urlencoded()     -- parse form data
morgan(combined)         -- HTTP access logging to Winston
globalRateLimiter        -- 200 req/min per IP
/uploads static serve    -- serve uploaded logo/icon files
/api/docs swagger        -- Swagger UI
/health endpoint         -- health check JSON
/api/v1/* routes         -- all API routes
notFoundHandler          -- 404 handler
globalErrorHandler       -- catch-all error formatter
```

### 6.3 Middleware Layer

| Middleware | Purpose |
|---|---|
| `authenticate` | Verifies JWT from httpOnly cookie OR `Authorization: Bearer` header. Sets `req.user`. |
| `authorize(...roles)` | RBAC guard. Returns 403 if role not in allowed list. Must follow `authenticate`. |
| `requireSameBusiness` | Verifies `req.user.businessId` matches route `:businessId`. SUPER_ADMIN bypasses. Falls back to DB check. |
| `validate(zodSchema)` | Validates `req.body` against Zod schema. Returns 400 with field errors on failure. |
| `auditLog(action, entity)` | Writes to `audit_logs` after successful route handler. |
| `globalRateLimiter` | 200 req/min per IP. |
| `authRateLimiter` | 15 req/15 min per IP for auth routes. |
| `otpRateLimiter` | 3 req/10 min per `IP+phone` for OTP routes. |
| `checkinRateLimiter` | 10 req/1 min per IP for check-in. |
| `globalErrorHandler` | Formats AppError, Prisma errors, Zod errors into consistent `{success, message, errors}` JSON. |

### 6.4 Token System

| Token | Storage | Expiry |
|---|---|---|
| Access Token | httpOnly cookie + localStorage | 15 minutes |
| Refresh Token | httpOnly cookie (path-restricted to `/api/v1/auth/refresh`) | 14 days |

- Refresh token is **SHA-256 hashed** before DB storage. Raw token only in cookie.
- Passwords: **Argon2** hash.
- OTPs: **bcrypt** hash.

### 6.5 API Modules & Routes

All routes mounted at `/api/v1/`. Swagger docs at `/api/docs`.

#### AUTH — `/api/v1/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register customer |
| POST | `/google` | No | Google sign-in |
| POST | `/register-business` | No | Register business + owner |
| POST | `/otp/send` | No | Send phone OTP |
| POST | `/otp/verify` | No | Verify OTP, issue tokens |
| POST | `/login` | No | Password login (all roles) |
| POST | `/refresh` | No | Refresh access token |
| POST | `/logout` | No | Clear cookies + revoke refresh token |
| GET | `/me` | Yes | Get current user |
| PATCH | `/profile` | Yes | Update profile (name, avatar) |
| POST | `/send-email-otp` | No | Send OTP to email |
| POST | `/verify-email-otp` | No | Verify email OTP |
| POST | `/forgot-password` | No | Send password reset email |
| POST | `/reset-password` | No | Reset password |

#### BUSINESSES — `/api/v1/businesses`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | SUPER_ADMIN | Create business for a user |
| GET | `/:businessId` | Yes | Get business details |
| PATCH | `/:businessId` | Owner/SA | Update business profile |
| POST | `/:businessId/logo` | Owner | Upload logo |
| POST | `/:businessId/cover` | Owner | Upload cover image |
| GET | `/:businessId/customers` | BA/SA | List customers + visit counts |
| GET | `/:businessId/redemptions` | BA/SA | All redeemed rewards + coupons |
| POST | `/:businessId/redemptions/:id/undo` | BA/SA | Undo redemption |
| GET | `/:businessId/brand` | Owner | Get brand asset icons |
| POST | `/:businessId/brand` | Owner | Update brand asset icons |
| POST | `/:businessId/brand/upload` | Owner | Upload custom icon |

#### BRANCHES — `/api/v1/branches`
- List branches for a business
- Create branch (GPS coords, auto QR token generation)
- Update branch / rotate QR token
- Delete branch
- Download QR code image
- Download printable A4 PDF poster (PDFKit + QR code embedded)

#### CHECKINS — `/api/v1/checkins`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/public/count` | No | Total check-ins + business count (landing page stat) |
| POST | `/` | CUSTOMER | Process QR check-in with GPS |
| POST | `/redeem` | STAFF/BA | Redeem customer reward by redemption code |
| GET | `/history` | CUSTOMER | Customer's check-in log |
| GET | `/business/:businessId` | BA/SA | Business check-in log |
| PATCH | `/:checkInId/status` | BA/SA | Update check-in status |
| POST | `/:checkInId/cancel` | BA/SA | Cancel check-in + revoke points/stamps |
| DELETE | `/:checkInId` | BA/SA | Delete check-in record |

#### LOYALTY — `/api/v1/loyalty`
- List loyalty programs for a business
- Create loyalty program (VISIT_BASED / POINTS_BASED)
- Update loyalty program
- Delete loyalty program

#### LOYALTY APPROVAL — `/api/v1/loyalty-approval`
- List PENDING/APPROVED/REJECTED requests for a business
- Approve request (select tier, award points + stamps)
- Reject request
- Undo approval (reverse points)
- Edit spend amount of approved request

#### REWARDS — `/api/v1/rewards`
- CRUD rewards for a business
- List customer's earned rewards
- Redemption flow

#### COUPONS — `/api/v1/coupons`
- Create / list / update / delete coupons (% or fixed amount)
- Customer claim coupon (generates unique redemption code)
- Business staff validates and marks redeemed

#### SUBSCRIPTIONS — `/api/v1/subscriptions`
- Create Razorpay subscription order
- Handle webhook (payment.captured, payment.failed, subscription.cancelled)
- Get subscription status for a business
- Grace period management (7 days after failure)

#### ANALYTICS — `/api/v1/analytics`
- Business: daily/weekly/monthly check-ins, top customers, branch breakdown
- Super Admin: platform revenue, active businesses, subscription health

#### NOTIFICATIONS — `/api/v1/notifications`
- List user's notifications
- Mark as read (individual or all)
- Business admin broadcast to all customers
- Register Web Push (VAPID) subscription endpoint

#### REVIEWS — `/api/v1/reviews`
- Configure business review settings (Google Review URL, business type)
- Generate 5 AI-suggested review options based on star rating
- Track which suggestion was selected

#### POSTERS — `/api/v1/posters`
- List poster templates (seeded at server startup)
- Generate customized poster image with business branding
- Super Admin: create/edit/delete templates

#### CREATORS — `/api/v1/creators`
- Creator sign-up and authentication
- Submit business referral
- View commission dashboard
- Super Admin: list creators, manage approvals

#### ADMIN (Super Admin only) — `/api/v1/admin`
- List / suspend / activate businesses
- Manage subscription plans (CRUD + pricing)
- View and filter audit logs
- Manage system settings (key-value)
- Fraud detection log
- Support ticket review

#### CUSTOMER — `/api/v1/customer`
- Customer dashboard data (wallet balances per business)
- Loyalty wallet and ledger summary

### 6.6 Utilities

| Utility | Purpose |
|---|---|
| `haversine.js` | Computes real-world distance (meters) between two GPS coordinates using the Haversine formula |
| `otp.js` | Generates 6-digit OTP, bcrypt/argon2 hash, verify function |
| `email.js` | Nodemailer: sends OTP emails, password reset links |
| `qrGenerator.js` | Generates QR code as Base64 PNG or SVG from a URL |
| `pdfGenerator.js` | PDFKit: A4 portrait PDF with branch info, QR code, instructions |
| `logger.js` | Winston with daily rotating file transport + console (dev) |
| `response.js` | `sendSuccess(res, data, msg)`, `sendCreated(...)`, `sendError(...)`, `Responses.*` |
| `pagination.js` | `parsePagination(query)` → `{page, limit, skip}`, `buildPaginationMeta(...)` |
| `ip.js` | Extracts real client IP from `x-forwarded-for` header (Nginx proxy) |

---

## 7. Frontend — Full Architecture

### 7.1 Routing & Code Splitting

All page components are **lazy-loaded** (`React.lazy + Suspense`). Each page compiles to its own JS chunk downloaded only when visited.

```
App.jsx (BrowserRouter)
|
+-- RootLayout (layout.js)
    |-- QueryClientProvider (TanStack Query)
    |-- Theme Provider
    |-- Toast Provider
    |
    |-- / (LandingGuard)
    |   |-- SUPER_ADMIN   --> /dashboard/super
    |   |-- BUSINESS_ADMIN --> /dashboard/business
    |   |-- CUSTOMER + pendingCheckin --> /checkin?...
    |   +-- default --> Public Landing Page
    |
    |-- /login, /verify-email, /forgot-password, /register-business
    |-- /privacy-policy, /terms-of-service
    |
    |-- CustomerLayout (auth guard: CUSTOMER)
    |   |-- /dashboard           Customer Dashboard
    |   |-- /checkin             QR Scanner + GPS Check-In
    |   |-- /history             Check-In History
    |   |-- /loyalty-history     Loyalty Transaction Log
    |   |-- /profile             Profile & Settings
    |   +-- /review              AI Review Generator
    |
    |-- BusinessAdminLayout (auth guard: BUSINESS_ADMIN)
    |   +-- /dashboard/business/
    |       |-- /               Main Dashboard
    |       |-- /analytics      Charts & Reports
    |       |-- /branches       Branch Manager + Map + QR
    |       |-- /branding       Brand Asset Customization
    |       |-- /checkins       Check-In Log
    |       |-- /coupons        Coupon CRUD
    |       |-- /loyalty        Loyalty Program Builder
    |       |-- /loyalty-config Stamp/Points Settings
    |       |-- /notifications  Broadcast Notifications
    |       |-- /posters        Poster Designer
    |       |-- /profile        Business Profile
    |       |-- /redemptions    Redemption History
    |       |-- /rewards        Reward CRUD
    |       +-- /approvals      Loyalty Request Queue
    |
    |-- SuperAdminLayout (auth guard: SUPER_ADMIN)
    |   +-- /dashboard/super/
    |       |-- /               Platform Overview
    |       |-- /ads            Ads Management
    |       |-- /businesses     All Businesses
    |       |-- /creators       Creator Partners
    |       |-- /fraud          Fraud Detection
    |       |-- /payments       Platform Payments
    |       |-- /posters        Poster Templates
    |       +-- /support        Support Tickets
    |
    +-- Creator Routes
        |-- /partner-program    Creator Auth
        +-- /dashboard/creator  Creator Dashboard
```

### 7.2 State Management

**Zustand** (`authStore.js`) — Single auth store:
- `user` — decoded user object
- `isAuthenticated`
- `accessToken`
- `login(user, token)` — persists to localStorage
- `logout()` — clears state, localStorage, dispatches `auth-changed` event

**TanStack Query** — All server data:
- Automatic caching, background refetch, loading/error states
- `useQuery` for reads, `useMutation` for writes
- Cache invalidation after mutations

### 7.3 API Client (lib/api.js)

Axios instance configuration:
- `baseURL`: `VITE_API_URL` env var (or `http://localhost:4000/api/v1`)
- `withCredentials: true` — sends httpOnly cookies on every request

**Request Interceptor:**
- Reads `accessToken` from localStorage
- Adds `Authorization: Bearer <token>` header

**Response Interceptor:**
- Unwraps `response.data` (our `{success, data, message}` envelope)
- On `401 Unauthorized`:
  - Calls `/auth/refresh` silently
  - Queues concurrent 401 requests while refreshing
  - Updates localStorage with new token
  - Retries original request
  - On refresh failure: clears auth, fires `auth-changed` event

### 7.4 Pages & Features by Role

#### Customer Pages
| Page | Key Features |
|---|---|
| **Dashboard** | Stamp card per business (visual grid), points balance, active rewards, social links (Instagram/WhatsApp/Google Review badges) |
| **Check-In** | Paytm-style QR scanner with emerald corner brackets + animated laser sweep, GPS permission request, result feedback |
| **History** | Paginated check-in log (business name, branch, timestamp, points earned) |
| **Loyalty History** | Manual loyalty approval transaction log (level awarded, points, date) |
| **Profile** | Edit name/avatar, dark/light mode toggle, push notification permissions, logout |
| **Review** | Star rating input, 5 AI-generated review suggestions, select & open Google Review link |

#### Business Admin Pages
| Page | Key Features |
|---|---|
| **Dashboard** | Today's check-ins, total customers, active rewards, recent check-in list |
| **Analytics** | Recharts: check-in trends (daily/weekly/monthly), top customers, branch heatmap |
| **Branches** | List, add/edit/delete branches, Leaflet map view, download PDF poster, rotate QR |
| **Branding** | Upload custom icons for each loyalty card element (stamp, point, reward, wallet, etc.) |
| **Check-ins** | Full log with filter/search, update VALID/SUSPICIOUS/REJECTED, cancel check-in |
| **Coupons** | Create % or fixed coupons with date range and usage limits, view claims |
| **Loyalty** | Create VISIT_BASED or POINTS_BASED program, set threshold + linked reward |
| **Loyalty Config** | Stamps-per-point ratio, daily stamp limit, bonus thresholds, reward name, validity days |
| **Notifications** | Compose and broadcast push/in-app message to all customers of this business |
| **Poster Designer** | Select from templates, customize colors/logo/text, download final image |
| **Profile** | Business name, description, category, social links, cover/logo upload, booking URL |
| **Redemptions** | Unified redeemed rewards + coupons, undo redemption button |
| **Rewards** | Create/edit/toggle rewards (title, description, pointsRequired, expiry, image) |
| **Approvals** | Loyalty request queue with PENDING/APPROVED/REJECTED tabs, approve with tier selection |

#### Super Admin Pages
| Page | Key Features |
|---|---|
| **Dashboard** | Platform-wide: total businesses, check-ins, subscriptions, revenue |
| **Businesses** | Full business list, suspend/activate, view owner, filter by status |
| **Ads** | Platform advertisement banner management |
| **Creators** | Creator partner list, referral counts, commission |
| **Fraud** | Suspicious check-ins grouped by business/IP |
| **Payments** | All platform payment records |
| **Posters** | Create and manage global poster templates |
| **Support** | Support ticket viewer |

---

## 8. Database Schema (PostgreSQL + Prisma)

### 8.1 All 31 Tables

| # | Table Name | Description |
|---|---|---|
| 1 | `users` | All users across roles. Soft-deleted via `deletedAt`. Phone is unique. OTP customers have no `passwordHash`. |
| 2 | `businesses` | Business tenant. Has `status` (PENDING/ACTIVE/SUSPENDED/PAST_DUE/DELETED), `deletedAt`, owner FK, plan FK. |
| 3 | `system_settings` | Key-value platform config (platform_fee, gst_percent, promo_limit, points_per_rupee, etc.). |
| 4 | `branches` | Physical outlet. Has GPS lat/lng, `radiusMeters` (default 100m), HMAC-signed `qrToken`, QR image. |
| 5 | `staff` | Staff profile 1:1 with User. JSON `permissions` field. Links to business + optional branch. |
| 6 | `plans` | Subscription plan (name, priceMonthly, maxBranches, maxCustomers, JSON features). |
| 7 | `subscriptions` | One per business. Razorpay subscription ID, `status`, `currentPeriodEnd`, `gracePeriodEnd`. |
| 8 | `payments` | Per-payment record. Full Razorpay webhook snapshot in JSON `metadata`. |
| 9 | `check_ins` | GPS check-in record. Stores customer coords, `distanceMeters`, `status` (VALID/SUSPICIOUS/REJECTED), IP, `deviceId`. |
| 10 | `loyalty_programs` | Loyalty program per business. `type` (VISIT_BASED/POINTS_BASED/SPEND_BASED), `threshold`, `resetMode`. |
| 11 | `rewards` | Reward offered by business. `pointsRequired`, `expiryDate`, `isActive`. |
| 12 | `customer_rewards` | Specific reward instance per customer. Unique `redemptionCode`. Status: LOCKED/UNLOCKED/REDEEMED/EXPIRED. |
| 13 | `coupons` | Discount coupon (PERCENTAGE or FIXED_AMOUNT). `validFrom`/`validTo`, `usageLimit`, `totalUsed`. |
| 14 | `coupon_usages` | Enforces one-use-per-customer constraint on a coupon. |
| 15 | `claimed_coupons` | When customer claims a coupon — generates unique `redemptionCode`. Status: CLAIMED/REDEEMED/EXPIRED. |
| 16 | `customer_points` | Denormalized counter: `totalPoints`, `totalVisits`, `visitStreak` per customer per business. |
| 17 | `notifications` | In-app notifications. Types: REWARD_UNLOCKED, SUBSCRIPTION_EXPIRING, BUSINESS_SUSPENDED, COUPON_AVAILABLE, GENERAL. |
| 18 | `audit_logs` | Immutable audit trail. `action`, `entityType`, `entityId`, JSON `metadata`, `ipAddress`, `userId`. |
| 19 | `otp_verifications` | Phone OTP. `otpHash` (bcrypt), `expiresAt`, `attempts`. Never stores plain OTP. |
| 20 | `email_verifications` | Email OTP for verification or password reset. `purpose` (EMAIL_VERIFY / PASSWORD_RESET). |
| 21 | `refresh_tokens` | Server-stored refresh token hashes (SHA-256). `revokedAt` for revocation. |
| 22 | `loyalty_levels` | Custom tiers per business (e.g., Bronze=1pt, Gold=5pt, Platinum=10pt). `sortOrder`. |
| 23 | `loyalty_requests` | Loyalty approval queue. Created per check-in. PENDING/APPROVED/REJECTED. |
| 24 | `loyalty_transactions` | Immutable ledger of awarded points from approved requests. |
| 25 | `business_review_settings` | Business review config: Google Review URL, business type (for AI prompt context). |
| 26 | `review_generations` | Analytics: AI review session (5 suggestions, selected review, link clicked). |
| 27 | `push_subscriptions` | Web Push VAPID subscription endpoints per user. |
| 28 | `loyalty_program_settings` | Hybrid stamp-to-points settings (pointsPerRupee, pointsPerStamp, requiredStamps, rewardName, etc.). |
| 29 | `user_wallet` | Current `currentStamps`, `currentPoints`, `pointsBalance` per user per business. |
| 30 | `wallet_transactions` | Each stamp/points award from a purchase (purchase value, stamps given, points given). |
| 31 | `loyalty_points_ledger` | Fine-grained points ledger (type, delta, running balance). |

### 8.2 Key Enums

```
Role:                  SUPER_ADMIN | BUSINESS_ADMIN | STAFF | CUSTOMER
BusinessStatus:        PENDING | ACTIVE | SUSPENDED | PAST_DUE | DELETED
SubscriptionStatus:    TRIAL | ACTIVE | PAST_DUE | CANCELLED
PaymentStatus:         PENDING | CAPTURED | FAILED | REFUNDED
CheckInStatus:         VALID | SUSPICIOUS | REJECTED
LoyaltyType:           VISIT_BASED | POINTS_BASED | SPEND_BASED
LoyaltyResetMode:      FULL_RESET | CARRY_REMAINDER
CustomerRewardStatus:  LOCKED | UNLOCKED | REDEEMED | EXPIRED
DiscountType:          PERCENTAGE | FIXED_AMOUNT
NotificationType:      REWARD_UNLOCKED | SUBSCRIPTION_EXPIRING |
                       BUSINESS_SUSPENDED | COUPON_AVAILABLE | GENERAL
LoyaltyRequestStatus:  PENDING | APPROVED | REJECTED
```

### 8.3 Entity Relationship Summary

```
User ------< Business         (one user owns many businesses)
User ------< CheckIn          (one user has many check-ins)
User ------< CustomerReward   (one user earns many rewards)
User ------< Notification     (receives notifications)
User ------< LoyaltyRequest   (creates loyalty requests)
User ------< UserWallet       (one wallet per business)
User ------ Staff             (one-to-one staff profile)

Business --< Branch
Business --< LoyaltyProgram
Business --< Reward
Business --< Coupon
Business --< CustomerPoints
Business --- Subscription     (one subscription)
Business --- LoyaltyProgramSettings

Branch --< CheckIn
Branch --< Staff

LoyaltyProgram --> Reward
LoyaltyRequest --> LoyaltyTransaction
LoyaltyRequest --> LoyaltyLevel

Subscription --< Payment
Subscription --> Plan
```

---

## 9. Core Business Workflows

### 9.1 Customer Check-In Flow

```
1. Customer arrives at store, sees physical QR poster on counter
2. Opens mobile browser, scans QR code with /checkin page scanner
3. Frontend: html5-qrcode decodes QR URL
   --> extracts { businessId, branchId, qrToken }
4. Frontend: requests browser GPS via useGeolocation hook
5. POST /api/v1/checkins { qrToken, latitude, longitude, deviceId }

[Backend: checkin.service.js processCheckIn()]
6. Look up Branch by qrToken
7. Verify Business.status === ACTIVE
8. Validate GPS (reject null island, impossible values)
9. Compute Haversine distance (customer GPS vs branch GPS)
10. If distance > radiusMeters --> CheckInStatus = SUSPICIOUS
11. Check cooldown (4-hour window per customer per business)
12. Prisma transaction:
    a. CREATE CheckIn record (coords, distance, status, IP, deviceId)
    b. UPSERT CustomerPoints (++ totalVisits, totalPoints, visitStreak)
    c. UPSERT UserWallet (++ currentStamps)
    d. Loyalty engine: if visitStreak >= program.threshold
       --> CREATE CustomerReward (UNLOCKED, unique redemptionCode)
       --> Reset/carry visitStreak based on resetMode
    e. CREATE LoyaltyRequest (PENDING) for manual approval queue
    f. CREATE Notification (REWARD_UNLOCKED if reward unlocked)

13. Response: { pointsEarned, stampsEarned, rewardUnlocked?, message }
14. Frontend: updates stamp card UI, shows toast notification
15. Push notification sent to customer's device (if subscribed)
```

### 9.2 Loyalty Approval Flow

```
1. Business Admin opens /dashboard/business/approvals
2. GET /api/v1/loyalty-approval/business/:id --> list PENDING requests
3. Admin sees: customer name, check-in timestamp, branch, spend amount

[APPROVE PATH]
4. Admin selects LoyaltyLevel from dropdown (Bronze/Gold/Platinum)
5. POST /api/v1/loyalty-approval/:id/approve { levelId, spendAmount }
6. Backend:
   - Update LoyaltyRequest.status = APPROVED
   - CREATE LoyaltyTransaction (points from level)
   - Update UserWallet (++ pointsBalance, ++ currentStamps)
   - CREATE Notification for customer
   - CREATE AuditLog entry

[REJECT PATH]
4. POST /api/v1/loyalty-approval/:id/reject
5. Backend: LoyaltyRequest.status = REJECTED, no points awarded

[UNDO APPROVAL]
4. POST /api/v1/loyalty-approval/:id/undo
5. Backend: Reverses points, removes transaction, restores PENDING status
```

### 9.3 Subscription & Billing Flow

```
1. Business registers via /register-business
   --> Business created (status=ACTIVE, TRIAL subscription)
2. Admin visits billing page, selects plan
   --> UI shows: ~~₹3,500~~ → ₹999/year
   --> Tax breakdown calculated from system_settings (GST 18%, gateway 2.3%)
3. POST /api/v1/subscriptions --> Razorpay subscription created
4. Razorpay checkout opens (Razorpay SDK loaded in browser)
5. Customer completes payment

[Razorpay Webhook]
POST /api/v1/subscriptions/webhook
  payment.captured  --> Subscription.status = ACTIVE, Payment.status = CAPTURED
  payment.failed    --> Subscription.status = PAST_DUE
                        gracePeriodEnd = now + 7 days
  subscription.cancelled --> Subscription.status = CANCELLED

[Grace Period]
6. If gracePeriodEnd passes without payment:
   Business.status = SUSPENDED
   --> All staff logins blocked
   --> Check-in endpoints return 403
```

### 9.4 Authentication Flow

```
LOGIN:
  POST /api/v1/auth/login { phone/email, password }
  1. Find user by phone or email
  2. argon2.verify(password, user.passwordHash)
  3. Generate Access Token (JWT, 15min)
  4. Generate Refresh Token (JWT, 14 days)
  5. SHA-256 hash refreshToken --> store in refresh_tokens table
  6. Set both as httpOnly SameSite=Strict cookies
  7. Return { user, accessToken }

SILENT TOKEN REFRESH (Axios response interceptor):
  Request returns 401
  1. Axios interceptor catches 401
  2. POST /api/v1/auth/refresh (sends httpOnly refresh cookie)
  3. Backend: hash incoming refresh token, look up in DB
  4. Verify not expired, not revoked
  5. Issue new access token
  6. Update localStorage
  7. Retry original failed request

LOGOUT:
  POST /api/v1/auth/logout
  1. Clear accessToken + refreshToken cookies
  2. Update refresh_tokens.revokedAt in DB
  3. Clear localStorage + fire auth-changed event
```

---

## 10. Security Architecture

| Threat | Defense |
|---|---|
| XSS token theft | Tokens in httpOnly cookies (inaccessible to JavaScript) |
| CSRF attacks | SameSite=Strict cookies + server-side Origin header validation |
| Password breach | Argon2 (memory-hard hash) — resistant to GPU brute-force |
| OTP interception | bcrypt hashed OTP in DB — plain OTP only in transit |
| Session hijacking | Refresh tokens SHA-256 hashed before storage; raw token only in httpOnly cookie |
| QR code spoofing | HMAC-SHA256 signed QR tokens — cannot be forged without server secret |
| GPS coordinate spoofing | Haversine calculation on server — client-provided coords validated against branch location |
| Multi-account abuse | Device fingerprint UUID in localStorage + IP tracking |
| Brute force | Rate limiting: auth (15/15min), OTP (3/10min), check-in (10/min), global (200/min) |
| SQL injection | Prisma ORM with parameterized queries — no raw SQL concatenation |
| Invalid input | Zod schema validation on every mutation endpoint (400 on failure) |
| Man-in-the-middle | HTTPS enforced by Nginx; TLSv1.2 + TLSv1.3 only |
| Unauthorized data access | RBAC (`authorize` middleware) + `requireSameBusiness` tenant isolation |
| Business suspension bypass | Business status checked on every check-in; suspended = 403 |
| Audit non-compliance | Immutable `audit_logs` table; every significant action recorded with IP + metadata |
| GDPR data rights | Soft-delete via `deletedAt`; data anonymizable without hard deletion |

---

## 11. Deployment & Infrastructure

### Docker Compose Services

```yaml
postgres:
  image: postgres:16-alpine
  ports: "5434:5432"
  volumes: postgres_data
  healthcheck: pg_isready

backend:
  build: ./backend (Dockerfile, target: production)
  ports: "6003:4000"
  env_file: ./backend/.env
  depends_on: postgres (healthcheck)
  volumes: uploads_data, logs_data

frontend:
  build: ./frontend (Dockerfile, target: production)
  args: VITE_API_URL=/api/v1
  ports: "3004:80"
  depends_on: backend
```

### Nginx (Host Level)
- Port 80 --> 443 redirect
- SSL via Let's Encrypt at `/etc/letsencrypt/live/loyalty.logisaar.in`
- `/api/*` --> proxy to backend (port 6003)
- `/` --> proxy to frontend (port 3004)
- Gzip: JS, CSS, JSON, fonts (60-80% size reduction)
- Hashed static assets: 1-year `immutable` cache
- `index.html`: no-cache (always fresh)

### Frontend Build Optimization
- **Route-level code splitting** via `React.lazy` — each page = separate JS chunk
- **Manual vendor chunks**: react-core, react-router, tanstack, radix-ui, recharts, leaflet, qrcode, lucide
- **Non-blocking fonts**: `preconnect` + `media="print"` onload trick (eliminates render-blocking CSS `@import`)
- **Razorpay script**: `async defer` (non-blocking)

### Key Environment Variables

```bash
# Backend (.env)
DATABASE_URL=postgresql://user:pass@host:5432/dbname
JWT_ACCESS_SECRET=<secret>
JWT_REFRESH_SECRET=<secret>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=14d
RAZORPAY_KEY_ID=<key>
RAZORPAY_KEY_SECRET=<secret>
FRONTEND_URL=https://loyalty.logisaar.in
UPLOAD_DIR=./uploads
LOG_DIR=./logs
SMTP_HOST=smtp.gmail.com
SMTP_USER=<email>
SMTP_PASS=<password>
VAPID_PUBLIC_KEY=<key>
VAPID_PRIVATE_KEY=<key>
NODE_ENV=production
PORT=4000

# Frontend (Vite)
VITE_API_URL=https://loyalty.logisaar.in/api/v1
```

---

## 12. Key Feature Reference

| Feature | Backend Location | Frontend Location |
|---|---|---|
| QR code generation | `utils/qrGenerator.js`, `modules/branch/` | `pages/(business-admin)/.../branches/` |
| GPS distance check | `utils/haversine.js`, `modules/checkin/checkin.service.js` | `hooks/useGeolocation.js` |
| PDF poster generation | `utils/pdfGenerator.js`, `modules/poster/` | `pages/(business-admin)/.../posters/` |
| Loyalty engine | `modules/checkin/checkin.service.js` | `pages/(customer)/dashboard/` |
| Manual approval flow | `modules/loyalty-approval/` | `pages/(business-admin)/.../approvals/` |
| Stamp card UI | — | `pages/(customer)/dashboard/` |
| Paytm QR scanner UI | — | `pages/(customer)/checkin/`, `html5-qrcode` |
| Push notifications | `modules/notification/`, `web-push` | `lib/pushSubscription.js` |
| Razorpay payments | `modules/subscription/subscription.routes.js` | `pages/(business-admin)/.../` |
| AI review generator | `modules/reviews/` | `pages/(customer)/review/` |
| Creator partner program | `modules/creator/` | `pages/creator-auth.jsx`, `creator-dashboard.jsx` |
| Brand customization | `modules/business/` (brand routes) | `pages/(business-admin)/.../branding/` |
| Analytics charts | `modules/analytics/` | `pages/(business-admin)/.../analytics/`, Recharts |
| Branch GPS map | — | `components/BranchMap.jsx`, React Leaflet |
| Audit logging | `middlewares/audit.middleware.js` | — |
| Dark/Light mode | — | `pages/(customer)/profile/`, CSS variables in `index.css` |
| Social link badges | — | `pages/(customer)/dashboard/` |

---

## 13. API Route Reference

**Base URL:** `https://loyalty.logisaar.in/api/v1`
**Swagger Docs:** `https://loyalty.logisaar.in/api/docs`
**Health Check:** `https://loyalty.logisaar.in/health`

### Quick Route Map

```
/api/v1/auth/*                     Authentication & user management
/api/v1/businesses/:id/*           Business profile, customers, redemptions, branding
/api/v1/branches/*                 Branch management, QR generation, PDF poster
/api/v1/checkins/*                 Check-in processing, reward redemption, history
/api/v1/loyalty/*                  Loyalty program CRUD
/api/v1/loyalty-approval/*         Manual approval queue management
/api/v1/rewards/*                  Reward CRUD + customer reward tracking
/api/v1/coupons/*                  Coupon management + claiming
/api/v1/subscriptions/*            Razorpay subscription + webhook handler
/api/v1/analytics/*                Dashboard stats & charts data
/api/v1/notifications/*            In-app + push notifications
/api/v1/reviews/*                  AI review settings + generation
/api/v1/posters/*                  Poster templates + generation
/api/v1/creators/*                 Creator partner program
/api/v1/customer/*                 Customer wallet & dashboard data
/api/v1/admin/*                    Super Admin: businesses, plans, settings, fraud, audit
```

---

*This document was generated by complete codebase analysis of:*
- *`backend/src/` — all modules, middlewares, utils, config*
- *`backend/prisma/schema.prisma` — 31 database models*
- *`frontend/src/` — all pages, components, hooks, store*
- *`docker-compose.yml`, `nginx/nginx.conf`*
- *`PRD.md`, `docs/database_schema.md`*

*Last updated: 2026-08-30*
