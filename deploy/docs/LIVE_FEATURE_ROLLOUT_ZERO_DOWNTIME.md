# HeyLane Platform — Live Feature Rollout & Continuous Development Guide
*(Adding Pharmacy, Salon, Grocery & New Services While Café, Hotel & Restaurant Are Live)*

This guide explains how to **keep real businesses and app users running smoothly on Production** (Café, Hotel, Restaurant) while you continue developing and launching **new panels & services** (Pharmacy, Salon, Grocery & Kirana, etc.) with **zero data loss** and **zero disruption**.

---

## 1. Golden Rules for Live Production

1. **Never develop or test directly on the Production server or Production DB.**
   Always use separate **Local** → **Staging** → **Production** environments.
2. **Never run destructive database commands on Production:**
   - **NEVER run:** `npx prisma migrate reset`, `npx prisma db push --force-reset`, `DROP TABLE`, or `DELETE` without `WHERE`.
   - **ONLY run:** `npx prisma migrate deploy` (applies tested, additive SQL migrations).
3. **Never break existing API contracts:**
   - Existing Café, Hotel, and Restaurant endpoints (`/api/v1/hotel/*`, `/api/v1/restaurant/*`, `/api/v1/pos/*`, `/api/v1/customer/*`) must remain backward-compatible so older Android app versions already installed on users' phones never crash.

---

## 2. Branch & Environment Workflow

| Environment | Git Branch | Database | Purpose |
| :--- | :--- | :--- | :--- |
| **Local Dev** | `feature/salon`, `feature/pharmacy`, `feature/grocery` | Local PostgreSQL | Build & test new panels on your laptop |
| **Staging** | `staging` | Separate Staging DB | Full end-to-end QA with real-like data before users see anything |
| **Production** | `Updated_code` / `main` | Live Production DB (`dlv_db`) | Serves real Café, Hotel, Restaurant businesses & mobile users |

**Workflow:**
`feature/*` → test locally → merge to `staging` → test Business Panel + Master Panel + Android App on Staging → merge to `main` (`Production`).

---

## 3. Safe Database Rules (Zero Data Loss)

When adding Pharmacy, Salon, or Grocery tables/fields after launch:

1. **Additive Migrations Only:**
   - Add **new tables** (e.g. `pharmacy_prescriptions`, `salon_appointments`) or **new nullable/defaulted columns**.
   - Add new enum values safely (`ALTER TYPE "BusinessCategory" ADD VALUE IF NOT EXISTS 'PHARMACY';`).
   - Do **not** rename or delete existing columns used by Café, Hotel, or Restaurant in the same release.
2. **Always Back Up Before Migrating Production:**
   ```bash
   node deploy/scripts/automated-backup.mjs
   ```
3. **Verify Migrations Before Deploy:**
   ```bash
   npx ts-node apps/api/scripts/verify-migrations.ts
   npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
   ```

---

## 4. Rolling Out New Panels Safely (Feature Flags & Gradual Activation)

Because HeyLane already separates businesses by `category` (`CAFE`, `RESTAURANT`, `HOTEL`, `SALON`, `PHARMACY`, `KIRANA`), you can deploy new code safely in stages:

1. **Backend First (Dark Launch):**
   - Deploy the new API routes/tables (e.g. Salon or Pharmacy) to Production while those categories are still marked **"Coming Soon"** in the Mobile App and hidden from public registration if not ready.
   - Live Café, Hotel, and Restaurant users notice **zero change**.
2. **Pilot With 1–2 Real Test Businesses:**
   - Enable the new category (e.g. `SALON`) for 1–2 pilot businesses via the **Master Panel**.
   - Test onboarding, menu/service setup, image uploads (S3), POS billing, loyalty/VIP passes, and mobile booking end-to-end.
3. **Public Launch + Staged Android App Rollout:**
   - Update `mobile/customer_app` to remove "Coming Soon" for that category.
   - Publish the Android update on **Google Play Console** using **Staged Rollout**:
     - Day 1: `10%` of users → monitor crash logs & API 5xx
     - Day 2: `50%` of users
     - Day 3: `100%` of users
   - Open public registration for that category in `frontend` (`RegisterBusinessPage`).

---

## 5. Step-by-Step Release Checklist (Every Time You Ship New Features)

1. **Pre-Release (Staging):**
   - [ ] All unit/integration tests and builds pass (`apps/api`, `frontend`, `super-admin`, `mobile/customer_app`).
   - [ ] Tested on **Staging** (existing Café/Hotel/Restaurant flows still work + new Pharmacy/Salon/Grocery flow works).
2. **Backup & Migrate (Production):**
   - [ ] Run automated PostgreSQL backup to S3 (`node deploy/scripts/automated-backup.mjs`).
   - [ ] Run `npx prisma migrate deploy --schema apps/api/prisma/schema.prisma`.
3. **Zero-Downtime Backend & Web Deploy:**
   - [ ] **Stage 2/3 (ECS / EKS):** Deploy new API container image via rolling update (`maxUnavailable: 0`) — old containers drain active requests cleanly before stopping.
   - [ ] **Stage 1 (Single EC2):** Run `docker compose up -d --build backend` during off-peak hours (takes ~10–15s restart) and verify `GET /api/v1/health/ready` returns `200 OK`.
   - [ ] Sync updated `frontend` and `super-admin` builds to S3 + invalidate CloudFront cache.
4. **Post-Deploy Smoke Check:**
   - [ ] Verify existing Café, Hotel, and Restaurant login, menus/rooms, bookings, and POS billing work.
   - [ ] Verify new module (e.g. Salon/Pharmacy/Grocery) works for pilot business.
   - [ ] Watch API logs and `5xx` metrics for 30 minutes (`deploy/monitoring/uptime-probe.mjs`).
