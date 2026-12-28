# HeyLane — Privacy Policy, Data Collection Register & Refund / Billing Policy

> **Document type:** Combined *Privacy Policy*, *Data Collection Register*, *Billing & Invoice Policy* and *Refund / Money-Back Policy*.
> **Prepared from:** a code-level analysis of this repository (`apps/api`, `frontend`, `super-admin`, `mobile/customer_app`).
> **Policy version in code:** `2026-12-india-v1` (`apps/api/src/modules/privacy/privacy.constants.ts`)
> **Governing law:** India — Digital Personal Data Protection Act, 2023 (DPDP Act) & DPDP Rules 2025, IT Act 2000, CERT-In Directions 2022, GST law.

> [!IMPORTANT]
> This file documents **what the software actually does today**. Items marked **⚠ CONFIRM** are not enforced/defined in code (e.g. a company-wide refund promise, grievance officer name, DPO). The business owner / legal counsel must confirm them before this is published as a public legal page. **This is not legal advice.**

---

## 1. Who we are

| Item | Value |
|---|---|
| Platform | **HeyLane** — multi-tenant business software + customer mobile app |
| Seller / Data Fiduciary (platform data) | Logisaar Technologies Private Limited, 4th Floor, B Block, Nalanda Institute of Technology, Chandaka, Bhubaneswar, Odisha *(from `PlatformBillingConfig` defaults)* |
| Support e-mail | contact@logisaar.com |
| Support phone | +91 85960 72510 |
| Website | business.heylane.in / heylane.in |
| Grievance / Privacy office | privacy@heylane.in — acknowledgement in **24 hours**, resolution in **15 days** *(name of officer: ⚠ CONFIRM — currently "Pending Legal Confirmation" in code)* |

### Roles (important for DPDP)
- **HeyLane = Data Fiduciary** for: its own business customers (owners/staff), app user accounts, platform billing, security logs.
- **Each Business (hotel/café/salon/store) = Data Fiduciary** for *its own guests/customers* (HeyLane acts as **Data Processor** for that data, strictly tenant-isolated by `businessId`).

---

## 2. System overview (what is in the software)

| Surface | Users | Purpose |
|---|---|---|
| **Business Panel** (`frontend/`) | Owners, managers, front-desk, cashier, kitchen, housekeeping staff | Billing/POS, inventory, hotel front desk, rooms, loyalty & VIP Pass, staff & payroll, reports |
| **Customer Mobile App** (`mobile/customer_app`, Android) | End customers / guests | Discover places, Lane Maps, bookings (hotel hourly / full-day, salon, orders), passes, loyalty, chat, reviews ("Lane Vibes") |
| **Master / Super Admin Panel** (`super-admin/`) | HeyLane platform staff | Business approvals, plans & subscriptions, platform billing & invoices, audit logs, privacy compliance, support, system health |
| **API** (`apps/api`, NestJS + PostgreSQL + Redis) | All of the above | Single backend; 150+ tables, strict per-tenant row isolation |

---

## 3. Data we collect — by person type

### 3.1 Customer / Guest (mobile app user)

| Category | Data fields | Source | Purpose | Mandatory? |
|---|---|---|---|---|
| **Identity & account** | Name, mobile number, e-mail, password (stored only as **Argon2id hash**), avatar | Sign-up / profile | Create account, login, OTP | Yes |
| **Login security** | OTP challenges (15-min expiry), auth session (refresh-token **hash**, IP address, user-agent, device ID, platform, app version, last used) | Automatic | Secure login, fraud prevention | Yes |
| **Push device data** | FCM push token, device ID, platform, app version, last-seen | Automatic | Booking / order / chat notifications | Yes (for notifications) |
| **Precise location** | GPS latitude/longitude (foreground) used for "near me", Lane Maps, area name (reverse-geocoded), check-in geofence | `ACCESS_FINE/COARSE_LOCATION` | Nearby businesses, distance, location-verified loyalty check-in | Permission-based |
| **Contacts (optional)** | Phone numbers from address book — matched to find friends on HeyLane | `READ_CONTACTS` | "Your circle first" / Lane Vibes social discovery | **Optional consent** (`contacts_sync`) |
| **Camera** | QR/barcode scan; photos for reviews/support | `CAMERA` | Scan business QR, upload images | Permission-based |
| **Bookings & orders** | Hotel bookings (guest name, phone, e-mail, dates, rooms, special requests, hourly/full-day mode, price snapshot), restaurant/café orders, salon appointments | User input | Fulfil the booking/order | Yes |
| **Hotel guest KYC (hotel only)** | Guest name, ID type, **masked ID number**, ID photo front/back, verification status | Hotel front desk at check-in | Legal guest register / "Form-C" / digital GRC | Required by law for stays |
| **Payments** | Gateway payment ID/order ID, method, amount, status, refund status. **Card/UPI numbers are NOT stored** by HeyLane (handled by Razorpay) | Razorpay | Take payment, issue refunds | Yes |
| **Loyalty & VIP** | Points wallet, transactions, lifetime spend per business, **VIP Pass** (pass number, validity, visits used, redemptions, OTP challenges) | Automatic from purchases | Rewards, VIP discount, anti-misuse verification | Yes (if enrolled) |
| **Community content** | Lane Vibes reviews, comments, reactions, circle picks / follows | User input | Reviews & social proof | Optional |
| **Chat & support** | Chat messages with businesses, support-ticket messages and photos | User input | Customer service | Optional |
| **Usage analytics (optional)** | Screen name, route, dwell time, session ID; cart add/remove/checkout funnel | App SDK | Improve UX, diagnose drop-offs | **Optional consent** (`screen_time_analytics`, `cart_funnel_analytics`) — **off by default** |
| **Marketing** | Permission to send offers/campaigns | Consent toggle | Promotions | **Optional consent** (`marketing_notifications`) — **off by default** |

### 3.1.1 Customer Mobile Application (`mobile/customer_app`) — Exact Data Collected & On-Device Storage

This sub-section lists every piece of data actually collected, transmitted, or stored locally by the Flutter customer app (`mobile/customer_app/lib/`).

#### A. Data sent to servers (API & cloud)

| Data category | Exact fields transmitted | Destination / endpoint | Consent / trigger |
|---|---|---|---|
| **Authentication & device metadata** | Phone/email, OTP/password, `deviceId` (random UUID v4), `platform` (`ANDROID`/`IOS`), `appVersion` (`0.1.0`) | Auth API (`nest_auth_repository.dart`) | Mandatory for login |
| **Push notification token** | FCM registration token, `platform` (`ANDROID`/`IOS`) | `POST /customer/push-devices` | After notification permission |
| **Address book / contacts *(Friend discovery)*** | User's own normalized 10-digit `phone`, `name`, list of normalized 10-digit `contactPhones` from the device address book, `contactsSyncedAt` timestamp | **Google Cloud Firestore** `users/{userId}` (`contacts_permission_screen.dart`) & `GET/POST /customer/circle/following` (`find_friends_screen.dart`) | After `READ_CONTACTS` OS permission |
| **Precise / coarse GPS location** | Latitude & longitude; reverse-geocoded area/city name | Backend nearby/check-in APIs; fallback reverse-geocoding sent to **OpenStreetMap Nominatim** (`https://nominatim.openstreetmap.org/reverse`) | After location permission (foreground only) |
| **Screen-time & navigation analytics** | `eventId`, `clientSessionId`, `screenName`, `routePath`, `businessId`, `businessCode`, `visitCount`, `activeDurationMs` (capped at 1 h), `startedAt`, `endedAt`, `stopReason` (`SCREEN_CHANGE`/`BACKGROUND`/`IDLE_TIMEOUT`/`LOGOUT`), `platform` | `POST /customer/activity/screens/batch` (batched up to 100 events) | `screen_time_analytics` consent (`customer_activity_tracker.dart`) |
| **Cart & checkout funnel analytics** | `dedupKey`, `cartKey`, `cartItemKey`, `businessId`, `businessCode`, `itemType`, `itemId`, `itemName`, `quantity`, `amountPaise`, `checkoutAttemptId`, `orderOrBookingId`, `stage` (`IN_CART`/`REMOVED`/`CHECKOUT_STARTED`/`PENDING`/`FAILED`/`COMPLETED`), `eventType`, `reasonCode`, `reasonLabel`, `source` (`MOBILE`), `occurredAt` | `POST /customer/activity/cart-events/batch` (batched up to 50 events) | `cart_funnel_analytics` consent |
| **Camera, photos & QR scans** | Scanned QR code payload (`mobile_scanner`); images chosen via camera/gallery (`image_picker`) for profile avatar, chat attachments, Lane Vibes reviews, or QR-from-gallery | Respective feature APIs (upload only when user triggers it) | User-initiated + `CAMERA` permission |
| **Privacy & DPDP actions** | Consent toggle map (`screen_time_analytics`, `cart_funnel_analytics`, etc.), data export request, grievance message text, account erasure request | `GET /customer/privacy/center`, `PUT/POST /customer/privacy/consents`, `GET /customer/privacy/export`, `POST /customer/privacy/grievance`, `DELETE /customer/privacy/erasure` | User-initiated in *Profile → Privacy Center & Terms* |

#### B. Data stored locally on the user's phone

| Storage mechanism | Exact keys / tables stored | Cleared on logout / erasure? |
|---|---|---|
| **FlutterSecureStorage** (OS encrypted keystore) | `refresh_token`, `device_id` (UUID v4), `user_name`, `user_phone`, `user_id`, database encryption key (`bootstrap.dart`), app locale (`locale_provider.dart`), theme mode (`theme_mode_provider.dart`) | Session keys (`refresh_token`, `user_name`, `user_phone`, `user_id`) cleared by `clearSession()`; `device_id`, locale, theme remain |
| **Drift SQLite (encrypted local DB)** | Single table `CacheRecords` (`key`, `payload`, `updatedAt`, `isPrivate`, `scope`). Stores offline API cache and pending analytics queues: `activity_screens_queue:{customerId}` and `activity_cart_queue:{customerId}` (each capped at 500 events, marked `isPrivate: true`, `scope: 'activity'`). | Private/account-scoped rows cleared via `clearPrivateCache()` and when consent is turned OFF |
| **SharedPreferences** (plain app preferences) | `user_location_v2` (JSON: lat/lng/label/manual flag), `location_granted`, `location_skipped`, `contacts_granted`, `contacts_skipped`, `heylane_saved_places_v1` (bookmarked/favourite places), per-place favourite booleans | User-scoped keys cleaned on logout (`session_controller.dart`) |
| **Android Home Screen Widget** (`home_widget`) | `points` (integer loyalty balance), `next_reward` (string) (`widget_service.dart`) | Updated on refresh |
| **Debug / profile performance telemetry** (`performance_tracker.dart`) | Frame build/raster timings, screen transition durations, active/peak resource counts — **in-memory only, disabled in release builds (`kReleaseMode`)**, never sent to a server | Cleared when app closes |

---

### 3.2 Business owner & staff (Business Panel)

| Category | Data fields | Purpose |
|---|---|---|
| **Business profile** | Business name, legal name, category, **GSTIN**, PAN/CIN (platform side), timezone, currency, business code, address, branches (address, lat/long, geofence), logo, photos, opening hours, tagline | Onboarding, KYC, public listing on the app |
| **Owner / staff account** | Name, phone, e-mail, password hash, role & permissions, membership, staff invite, attendance, **salary/payroll records** | Access control, payroll |
| **Tax profile** | GST registration status, tax rates, HSN/SAC codes, place of supply | Correct invoicing |
| **Catalogue & stock** | Items, variants, prices, recipes, stock ledger, batches, suppliers, purchase orders/bills | Operations |
| **Sales data** | Invoices, lines, discounts, payments (cash/UPI/card/credit), cash-drawer sessions, KOT (kitchen tickets) | Billing & reporting |
| **Customer CRM (their customers)** | Guest/customer name, phone, e-mail, visit history, spend, loyalty points | Loyalty, CRM |
| **Hotel operations** | Rooms, room types, rates, availability, bookings, folios, housekeeping, maintenance, lost & found, night audit, expenses, payouts | Front-desk & finance |
| **Software subscription** | Plan, billing cycle, amount, GST, payment & invoice records | Charge for HeyLane software |
| **Audit trail** | Who did what, when (actor, action, before/after, IP) | Security, compliance |

### 3.3 Super-Admin / Platform staff
Name, e-mail, role, platform permissions, support-shift schedule, audit actions.

### 3.4 Website visitors (public pages / leads)
Lead/enquiry form details (name, phone, e-mail, business name), CRM lead status & call notes. Google Sign-In script is loaded (`accounts.google.com/gsi`) for optional "Sign in with Google".

---

## 4. Device permissions used by the Android app

| Permission | Why |
|---|---|
| `INTERNET` | Talk to the HeyLane server |
| `POST_NOTIFICATIONS` | Booking, order, chat, offer notifications |
| `CAMERA` | Scan QR codes / attach photos |
| `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | Nearby places, Lane Maps, check-in geofence |
| `READ_CONTACTS` | Optional friend discovery (separate consent) |

*No microphone, SMS-read, call-log or background-location permission is requested.*

---

## 5. Minor / incidental data collected automatically

| Data | Where | Retention |
|---|---|---|
| IP address, user-agent | Auth sessions, consent records, audit logs | Session life / 180–365 days |
| App version, platform, crash/error telemetry (`ClientErrorTelemetry`) | Mobile & web | Per release monitoring |
| API route metrics (latency, status counts — no personal payload) | System health | Rolling |
| Idempotency keys & outbox events | Payments/bookings | ~24 h (keys) |
| Public-directory & map coordinates | Branch location | While listed |
| Cookies / local storage | Business Panel login session, theme, selected hotel property | Browser only |

---

## 6. Third parties (data processors / sub-processors)

| Service | Data shared | Purpose |
|---|---|---|
| **Razorpay** | Order amount, customer name/phone/e-mail, payment status | Online payments & refunds (hotel bookings, software subscription) |
| **Google Firebase Cloud Messaging** | Push token, notification content | Push notifications |
| **Google Cloud Firestore** | User `phone`, `name`, normalized `contactPhones` list, `contactsSyncedAt` | Friend matching on HeyLane (`contacts_permission_screen.dart` / `find_friends_screen.dart`) |
| **Google Maps / Geocoding** | Coordinates for map tiles; OpenStreetMap Nominatim fallback for area names | Lane Maps & address lookup |
| **Google Sign-In** *(optional)* | Google account identity | Login |
| **SMTP e-mail provider** | Recipient e-mail, invoice PDF | Send invoices / receipts |
| **Hosting / cloud (PostgreSQL, Redis, file storage)** | All stored data (encrypted in transit) | Infrastructure — **⚠ CONFIRM region & provider** |

We do **not** sell personal data. We do **not** use third-party advertising SDKs.

---

## 7. Billing & invoicing — how it works

### 7.1 Business → its customers (POS / hotel folio)
1. Sales are finalised in the Business Panel → a **`SalesDocument`** (invoice) with tax breakup (CGST/SGST/IGST/cess), discount, round-off, grand total, payments and balance due is created with a business-wise running number series.
2. **Hotel:** a **folio** holds room charges, add-ons, taxes, VIP-Pass credit and payments; checkout is blocked until balance is settled.
3. **GST:** per-line HSN/SAC and tax rate; GST export files (GSTR-style JSON) are generated per period.
4. **Idempotency:** every payment/checkout call requires an `Idempotency-Key` so a retry can never double-charge.
5. Loyalty points are earned automatically on settled spend using the **platform-wide rate controlled only by the Master Panel**.

### 7.2 HeyLane → Business (software subscription)
1. Owner picks a **Plan** (monthly / yearly) and pays via **Razorpay**; a `SoftwarePayment` is recorded.
2. A **`PlatformInvoice`** is generated automatically: invoice number `HL/26-27/xxxx`, seller snapshot, buyer snapshot (legal name, GSTIN, address, state), line items, taxable value, **CGST+SGST (same state) or IGST (other state)**, total, amount in words, payment method and gateway IDs.
3. Two invoice formats: **GST invoice** (registered buyer) and **non-GST invoice** (unregistered) — fully customisable by the Master Panel (seller details, notes, footer, logo).
4. Invoice PDF is **e-mailed to the buyer** and stored; send status (`PENDING/SENT/FAILED`) is tracked.
5. Business can **download invoices** any time; the Master Panel can view all invoices.
6. Billing records are retained for statutory period (see §9).

---

## 8. Refund, cancellation & money-back policy

### 8.1 What the software enforces today
| Case | Rule implemented in code |
|---|---|
| **Hotel booking payment hold** | Room is held **15 minutes**; unpaid holds auto-expire and inventory is released. |
| **Hotel advance** | Property sets an **advance %** (default **20%**) collected at booking (online) — balance at hotel. |
| **Hotel cancellation** | Each property defines a policy: **free cancellation window (`freeUntilHours`)** or **non-refundable**. Cancel inside the free window → refund; outside → **penalty amount** is retained, remainder refunded. |
| **Hotel refunds** | Issued through Razorpay to the **original payment method**; tracked in `HotelRefund` (provider refund ID, amount, penalty, status). |
| **Software subscription refund** | Razorpay refund events update `refundedPaise`; a **full refund revokes the purchased period** (access for that period ends); partial refunds are recorded without revoking access. |
| **Failed / duplicate payment** | Auto-reconciled via signed Razorpay **webhooks**; duplicates are ignored (idempotent). |
| **Disputes / damage claims** | Hotel panel has *Refunds & Damage Claims* workflow (`HotelBookingDisputeClaim`). |

### 8.2 Recommended customer-facing wording
> ⚠ **CONFIRM with management before publishing** — the code does not define a company-wide "money-back guarantee".

**Hotel / customer bookings**
- Refund eligibility is decided by the **property's cancellation policy shown before you pay**.
- Approved refunds are returned to the **original payment method within 5–7 working days** (bank timelines may vary).
- If HeyLane/hotel cannot honour a confirmed booking, you receive a **100% refund**.

**HeyLane software subscription (for businesses)**
- Suggested: **7-day money-back** on first purchase if no major usage; no refund on renewals after the billing period starts; pro-rata refunds are at HeyLane's discretion.
- GST charged is refunded together with the amount where applicable.

**Excluded:** convenience/gateway fees (if any), no-shows, penalties defined by the hotel policy, and misuse of VIP/loyalty benefits.

### 8.3 Loyalty, points & VIP Pass
- Points & VIP benefits have **no cash value**; they are **non-transferable**.
- VIP Pass discount at checkout requires **original-holder verification (OTP to the holder's phone or staff-confirmed ID)**; OTP is hashed, valid 5 min, max 5 attempts.
- Business may **revoke** a pass for misuse; passes expire automatically after their validity.

---

## 9. Retention & deletion

| Data | Retention | Basis |
|---|---|---|
| Deleted customer account | **30-day grace**, then hard purge; a minimal **tombstone** (to prove erasure) is kept | DPDP s.8(7) |
| Screen-time & cart-funnel analytics | **90 days**, purged **immediately on consent withdrawal** | Storage limitation |
| Hotel guest KYC / Digital GRC | **365 days** *(⚠ confirm with legal; Sarais/Form-C rules)* | Legal register |
| Security / ICT logs | **180 days rolling** | CERT-In Directions 2022 |
| Personal-data access & audit logs | **365 days** | DPDP Rules 2025 Rule 6 |
| Invoices, GST & accounting records | **6–8 years** *(⚠ confirm; statutory — not auto-deleted)* | GST / Income-tax law |
| Chat, reviews | Until account deletion or business removal | Service |
| Backups | Encrypted; rotated per backup policy *(⚠ confirm schedule)* | Disaster recovery |

On erasure we: revoke all sessions, remove FCM devices, delete analytics, clear caches, **anonymise** guest name to "Deleted User" in retained legal/financial records, and record a tombstone.

---

## 10. Your rights (Data Principal rights — DPDP Act)

| Right | How to use it |
|---|---|
| **Access / Export** | App → Profile → Privacy → *Download my data* (self-service JSON export, logged as `ACCESS_EXPORT`) |
| **Correction** | Edit profile in app; or raise a request |
| **Erasure / Delete account** | App → Profile → *Delete account* (30-day grace) |
| **Withdraw consent** | Toggle off any optional purpose (analytics, marketing, contacts) — effective immediately |
| **Grievance redressal** | privacy@heylane.in — ack in **24 h**, resolve in **15 days** |
| **Nominate** another person to exercise rights | Via grievance request |
| **Complaint to authority** | Data Protection Board of India (if unresolved) |

Consent is **granular, purpose-wise, opt-in (default OFF)**, versioned (`2026-12-india-v1`) and every change is logged in `PrivacyConsentEvent` with timestamp, source, IP and user-agent.

---

## 11. Security measures (as implemented)

- **Passwords:** Argon2id hashing. **Refresh tokens:** stored only as hashes; token-family rotation & revocation.
- **Transport:** HTTPS/HSTS, Helmet security headers, strict CORS allow-list.
- **Tenant isolation:** every business-data query is scoped by `businessId` (database row-level scoping); cross-tenant access is blocked and treated as a reportable breach category.
- **Access control:** role-based permissions, staff panel guards, platform-permission guards for Super Admin.
- **Rate limiting:** distributed (Redis) throttling on APIs; OTP resend cooldown & attempt limits.
- **Private media:** KYC/ID photos are served only through authenticated private-media endpoints, never public URLs.
- **Audit logging:** immutable audit log of sensitive actions.
- **Payments:** PCI scope offloaded to Razorpay; webhook signatures verified.
- **Breach handling:** CERT-In incident categories & DPDP breach categories are tracked (`ComplianceIncident`); CERT-In notification within **6 hours**, Board & affected users per DPDP Rules.

---

## 12. Children
HeyLane is **not intended for users under 18**. Any account found to belong to a minor will be deleted. *(⚠ CONFIRM — verifiable parental-consent flow is not implemented.)*

---

## 13. International transfers
Data is processed in India. Sub-processors such as Google (FCM/Maps) may process limited data outside India under DPDP s.16 (permitted unless the Government restricts a country).

---

## 14. Changes to this policy
The policy is versioned. Material changes will be shown in-app and require fresh consent where the purpose changes.

---

## 15. Gaps & recommended actions before going live (from this analysis)

| # | Gap / risk found | Recommended action |
|---|---|---|
| 1 | Grievance officer name is a placeholder | Appoint & publish a named officer |
| 2 | **No public Privacy Policy / Terms / Refund page** exists as a web/app screen | Publish this document as `/privacy`, `/terms`, `/refund` and link in app sign-up, footer and Play Store listing |
| 3 | Company-wide money-back guarantee not defined in code | Decide & publish (§8.2) |
| 4 | Invoice/GST retention not auto-managed | Add statutory (6–8 yr) archive policy |
| 5 | KYC retention of 365 days "confirm with legal" | Legal sign-off |
| 6 | Parental-consent flow absent | Add age gate (18+) at sign-up |
| 7 | Hosting region / backup schedule not documented | Document & publish |
| 8 | OTP delivery currently dev-log fallback when SMS gateway absent | Configure SMS gateway (e.g., MSG91) and DLT registration |
| 9 | Contacts permission requested | Show in-app prominent disclosure (Play Store policy) before runtime prompt |
| 10 | `CustomerActivityTracker` (`mobile/customer_app/lib/core/analytics/customer_activity_tracker.dart`) initializes `_screenTimeConsent = true` and `_cartAnalyticsConsent = true` locally before backend consents load | Default both to `false` on the client until `/customer/privacy/center` explicitly returns `true` (to match DPDP opt-in rule) |
| 11 | `contacts_permission_screen.dart` uploads normalized address-book phone numbers (`contactPhones`) to Google Cloud Firestore without verifying the backend `contacts_sync` consent toggle | Gate Firestore upload on the DPDP `contacts_sync` consent flag, hash phone numbers before matching where possible, and include Firestore deletion in `/customer/privacy/erasure` |

---

*Last analysed: 2026-12-26 • Source of truth: repository code (see paths cited above).*
