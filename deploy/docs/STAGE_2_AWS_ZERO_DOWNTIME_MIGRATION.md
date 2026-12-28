# HeyLane Platform — Stage 2 AWS Scaling & Zero-Data-Loss Migration Guide (9,000 – 100,000+ Users)

Use this runbook when your Stage 1 server already has **~9,000+ users** and active businesses, and you need to upgrade to a **multi-instance, managed AWS architecture** with **zero user data loss** and minimal/zero disruption.

---

## 1. When to Upgrade from Stage 1 to Stage 2
Move to Stage 2 when you see any of these signals on your Stage 1 EC2 box:
- Sustained EC2 CPU > **70%** or RAM > **80%** during peak hours.
- PostgreSQL connection pool contention or slow queries on `hotel_bookings`, `orders`, or `customer_activities`.
- You need **zero-downtime deployments** (rolling updates without dropping active app/POS users).

---

## 2. Stage 2 Target Architecture on AWS (`ap-south-1` Mumbai)

| Layer | Stage 1 (Current) | Stage 2 (Target) |
| :--- | :--- | :--- |
| **Database** | Docker `postgres` on EC2 | **AWS RDS for PostgreSQL 16** (Multi-AZ, automated backups + performance insights) |
| **Cache & Queue** | Docker `redis-cache` + `redis-queue` on EC2 | **AWS ElastiCache for Redis** (Separate cache & queue or 2 replication groups) |
| **Backend API (`apps/api`)** | 1 container on EC2 | **2+ stateless containers** on **AWS ECS Fargate** (or EC2 ASG) behind an **Application Load Balancer (ALB)** |
| **Web Panels (`frontend`, `super-admin`)** | EC2 or S3 | **AWS S3 + CloudFront** (global edge CDN) |
| **Public Site (`heylane-site`)** | EC2 | **ECS Fargate / Vercel / CloudFront** |
| **Uploads & Media** | S3 (or local `uploads/`) | **100% AWS S3 + CloudFront** (mandatory when running 2+ API instances) |

> **Why stateless API + S3 is mandatory in Stage 2:** With 2+ API containers behind a Load Balancer, local container disk (`uploads/`) is NOT shared between containers. Every upload must go to S3 (`STORAGE_PROVIDER=s3`).

---

## 3. Zero-Data-Loss Migration Plan (Users + Business Data, Menus, Rooms, Images & Money Tracking)

**What is preserved 100% during migration:**
- **Customer & App Data:** User accounts, sessions, bookings, loyalty points, VIP passes, chats, vibes.
- **Business Software Data (`frontend`):** All business profiles, **menus / items**, **hotel room categories, rooms, hourly tiers & room services**, **salon services**, **POS bills, invoices, GST records & money/payment tracking**, and **uploaded business/room/menu images** (stored in S3).

**Golden Rule:** Never delete or overwrite Stage 1 until Stage 2 is verified 100% healthy. Keep Stage 1 intact as an instant fallback for 7 days.

### Phase A — Provision Stage 2 Infrastructure (Zero Impact on Live Users)
While Stage 1 keeps serving all 9,000 users normally:
1. **Create VPC Security Groups:**
   - `alb-sg`: Allow `80` and `443` from `0.0.0.0/0`.
   - `api-sg`: Allow `4000` **only** from `alb-sg`.
   - `rds-sg`: Allow `5432` **only** from `api-sg` (and temporarily from Stage 1 EC2 IP for the migration dump/restore).
   - `redis-sg`: Allow `6379` **only** from `api-sg`.
2. **Launch AWS RDS for PostgreSQL 16:**
   - Instance: `db.t4g.medium` (or `db.r6g.large` for heavier hotel/POS traffic).
   - Enable **Multi-AZ**, **Storage Encryption**, and **Automated Backups (14–30 days)**.
   - Create database `dlv_db` and user `dlv_user`.
3. **Launch AWS ElastiCache for Redis 7:**
   - Cache node (`allkeys-lru` eviction policy).
   - Queue node (`noeviction` policy so BullMQ/async jobs are never dropped).
4. **Sync Any Remaining Local Media to S3:**
   If any files still exist in `/opt/heylane/apps/api/uploads/` on EC2:
   ```bash
   aws s3 sync /opt/heylane/apps/api/uploads/ s3://heylane-media-prod/uploads/ --storage-class STANDARD_IA
   ```
5. **Pre-stage ECS Fargate Task / ALB (pointing to RDS):**
   - Store all production secrets in **AWS Secrets Manager** (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET`, `HOTEL_QUOTE_HMAC_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `REDIS_CACHE_URL`, `REDIS_QUEUE_URL`).
   - Configure ALB Health Check path: `/api/v1/health/ready`, interval `15s`, healthy threshold `2`.

---

### Phase B — Scheduled Cutover Window (3–5 Minutes, Off-Peak ~02:30 AM IST)

Why a 3–5 minute write-pause? With 9,000 users, if users book a room or place an order *during* `pg_dump` → `pg_restore`, those few seconds of writes would be missed. A brief maintenance gate guarantees **100% zero data loss**.

#### Step 1: Put Stage 1 into Maintenance Mode (Stops New Writes Cleanly)
On Stage 1 EC2 Nginx, return `503` with `Retry-After: 300` for `/api/v1/*` (except `/api/v1/health`):
```nginx
location /api/v1/ {
    add_header Retry-After 300 always;
    return 503 '{"success":false,"error":{"code":"MAINTENANCE","message":"Upgrading servers. Back in 3 minutes."}}';
}
```
Reload Nginx (`sudo nginx -t && sudo systemctl reload nginx`) and wait 10 seconds for any in-flight requests to finish.

#### Step 2: Take a Clean Consistent Snapshot of Stage 1 PostgreSQL
On Stage 1 EC2:
```bash
pg_dump -h 127.0.0.1 -p 5432 -U dlv_user -d dlv_db \
  --format=custom --no-owner --no-acl --verbose \
  -f /tmp/heylane_stage1_final.dump
```
*(Also copy `/tmp/heylane_stage1_final.dump` to S3 immediately as a permanent safety backup: `aws s3 cp /tmp/heylane_stage1_final.dump s3://heylane-backups-prod/migrations/`.)*

#### Step 3: Restore into AWS RDS PostgreSQL
From EC2 (with `rds-sg` allowing EC2 IP on `5432`):
```bash
pg_restore -h <RDS_ENDPOINT> -p 5432 -U dlv_user -d dlv_db \
  --no-owner --no-acl --clean --if-exists --verbose \
  /tmp/heylane_stage1_final.dump
```

#### Step 4: Verify 100% Data Integrity (Row Count Check)
Compare critical table counts between Stage 1 EC2 Postgres and Stage 2 RDS **before** switching traffic:
```sql
SELECT 'users' AS tbl, COUNT(*) FROM users
UNION ALL SELECT 'businesses', COUNT(*) FROM businesses
UNION ALL SELECT 'hotel_rooms', COUNT(*) FROM hotel_rooms
UNION ALL SELECT 'hotel_bookings', COUNT(*) FROM hotel_bookings
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'customer_vip_passes', COUNT(*) FROM customer_vip_passes
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'payments', COUNT(*) FROM payments;
```
Every count must match **100%** between Stage 1 and RDS.

Also verify Prisma migration state against RDS:
```bash
DATABASE_URL="postgresql://dlv_user:<PASS>@<RDS_ENDPOINT>:5432/dlv_db" \
  npx prisma migrate status --schema apps/api/prisma/schema.prisma
```

#### Step 5: Start Stage 2 ECS Fargate API Tasks & Verify Health
1. Scale ECS Service `heylane-api` to **2+ tasks** (across 2 Availability Zones).
2. Verify ALB target health is **Healthy** and test directly:
   ```bash
   curl -fsS https://<ALB_DNS>/api/v1/health/ready
   ```
   Confirm `postgres: ok`, `redisCache: ok`, `redisQueue: ok`.

#### Step 6: Switch DNS (`api.heylane.in`) to ALB / CloudFront
1. Update Route 53 (or Cloudflare) `api.heylane.in` `CNAME` / `ALIAS` record to point to the Stage 2 ALB (with low TTL = `60s` set beforehand).
2. Remove the temporary Stage 1 IP rule from `rds-sg`.

---

## 4. Horizontal Scaling Configuration (Stage 2)
Once running on ECS Fargate + ALB:
- **Auto Scaling Policy:** Scale `heylane-api` from **2 tasks → 8 tasks** automatically when CPU > **60%** or ALB RequestCountPerTarget > **1,000 req/min**.
- **Stateless Guarantees Already Built Into `apps/api`:**
  - JWT + Refresh Tokens stored in PostgreSQL (`auth_sessions`).
  - Rate limiting, caching, and idempotency backed by Redis ([redis-cache.service.ts](file:///e:/HeyLane_System/apps/api/src/infrastructure/redis/redis-cache.service.ts)).
  - Graceful shutdown (`SIGTERM` drains active requests cleanly during deployments).
  - Reference Compose scaling setup: [compose.scale.yml](file:///e:/HeyLane_System/deploy/compose.scale.yml).

---

## 5. Instant Rollback Plan (If Anything Goes Wrong During Cutover)
Because Stage 1 EC2 PostgreSQL was **not modified or deleted**:
1. Point `api.heylane.in` DNS back to the Stage 1 EC2 Elastic IP (takes < 60 seconds with `60s` TTL).
2. Remove the `503` maintenance block from Stage 1 Nginx and reload Nginx.
3. All 9,000 users resume on Stage 1 with zero data loss while you inspect Stage 2 logs in CloudWatch.

Only decommission the Stage 1 EC2 database **after 7 days** of clean, verified Stage 2 operation.

---

## 6. Post-Cutover Verification Checklist
- [ ] All row counts on RDS match Stage 1 pre-cutover counts.
- [ ] `https://api.heylane.in/api/v1/health/ready` returns `200 OK`.
- [ ] Existing users can log in on **Mobile App**, **Business Panel**, and **Master Panel** without errors.
- [ ] Hotel bookings, hourly stays, POS billing, and image uploads (S3) work across all API tasks.
- [ ] RDS automated snapshots and CloudWatch CPU/5xx/latency alarms are active.
