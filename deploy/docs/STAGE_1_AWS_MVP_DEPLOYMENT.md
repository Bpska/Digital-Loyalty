# HeyLane Platform — Stage 1 AWS Deployment Guide (MVP / Launch: 0 – 10,000 Users)

This document is the step-by-step runbook to deploy the **HeyLane** platform (`apps/api`, `frontend`, `super-admin`, `heylane-site`, PostgreSQL, Redis, and `mobile/customer_app`) on **AWS** (`ap-south-1` Mumbai) with low monthly cost and production security.

---

## 1. Stage 1 Architecture Overview

| Component | AWS Service | Domain / Port |
| :--- | :--- | :--- |
| **Backend API (`apps/api`)** | EC2 (`t3.medium` / `t3.large`) via Docker | `https://api.heylane.in` (container port `4000`) |
| **Marketing / Public Web (`heylane-site`)** | EC2 via Docker (or Vercel/CloudFront) | `https://heylane.in` (port `3001`) |
| **PostgreSQL 16** | EC2 Docker volume (`postgres_data`) | Internal `postgres:5432` |
| **Redis 7 (Cache + Queue)** | EC2 Docker volumes (`redis_cache_data`, `redis_queue_data`) | Internal `redis-cache:6379`, `redis-queue:6379` |
| **Business Panel (`frontend`)** | S3 + CloudFront (or Nginx on EC2) | `https://app.heylane.in` (menus, rooms, services, POS billing & money tracking) |
| **Master Panel (`super-admin`)** | S3 + CloudFront (or Nginx on EC2) | `https://admin.heylane.in` |
| **Business & App Media + DB Backups** | AWS S3 (2 private/public buckets) | `s3://heylane-media-prod` (menus, room/business photos), `s3://heylane-backups-prod` (all user & business DB data) |
| **Mobile App (`mobile/customer_app`)** | Google Play / App Store (`AppEnvironment.prod()`) | Calls `https://api.heylane.in/api/v1` |

---

## 2. AWS Prerequisites (Do Once)

### 2.1 Region & EC2 Instance
1. Select **AWS Region: `ap-south-1` (Mumbai)**.
2. Launch an **EC2 Instance**:
   - **AMI:** Ubuntu Server 24.04 LTS (64-bit x86)
   - **Instance Type:** `t3.medium` (2 vCPU, 4 GB RAM) — or `t3.large` (8 GB RAM) if running `heylane-site` + `apps/api` + Postgres + Redis on the same box.
   - **Storage:** `40 GB` gp3 EBS volume (encrypted).
   - **Elastic IP:** Allocate and attach an Elastic IP so your IP never changes on reboot.
3. **EC2 Security Group Inbound Rules:**
   - `22` (TCP): **Your IP only** (SSH)
   - `80` (TCP): `0.0.0.0/0` (HTTP → redirects to HTTPS)
   - `443` (TCP): `0.0.0.0/0` (HTTPS)
   - **Do NOT open** `5432` (PostgreSQL), `6379` (Redis), or `4000` publicly.

### 2.2 DNS Records
Point these `A` / `CNAME` records to your EC2 Elastic IP (or CloudFront distribution if hosting SPAs on S3):
- `heylane.in` / `www.heylane.in`
- `api.heylane.in`
- `app.heylane.in`
- `admin.heylane.in`

### 2.3 AWS S3 Buckets
1. **`heylane-media-prod`**: For hotel/cafe/salon/profile uploads. Block public ACLs if serving via CloudFront OAC or presigned URLs.
2. **`heylane-backups-prod`**: Private bucket with **Block all public access = ON** and a 30-day lifecycle rule for daily PostgreSQL backups.
3. Create an IAM user/role with least-privilege `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` scoped to those two buckets.

---

## 3. Server Setup on EC2

SSH into your EC2 instance and install Docker, Docker Compose, Git, and Nginx/Certbot:

```bash
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y ca-certificates curl git nginx certbot python3-certbot-nginx

# Install Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker

# Verify
docker --version
docker compose version
```

Clone the repository onto the server:

```bash
sudo mkdir -p /opt/heylane && sudo chown $USER:$USER /opt/heylane
cd /opt/heylane
git clone -b Updated_code https://github.com/Bpska/Digital-Loyalty.git .
```

---

## 4. Production Environment Configuration (`apps/api/.env`)

Generate strong 64-char secrets first:

```bash
openssl rand -hex 32
```

Create `/opt/heylane/apps/api/.env` (never commit this file to Git):

```env
NODE_ENV=production
PORT=4000
FORCE_HTTPS=true
ENABLE_SWAGGER=false
TRUST_PROXY_HOPS=1

# Database & Redis (Docker internal hostnames)
DATABASE_URL=postgresql://dlv_user:<STRONG_DB_PASSWORD>@postgres:5432/dlv_db
DIRECT_URL=postgresql://dlv_user:<STRONG_DB_PASSWORD>@postgres:5432/dlv_db
REDIS_CACHE_URL=redis://redis-cache:6379/0
REDIS_QUEUE_URL=redis://redis-queue:6379/0

# Auth & Security Secrets (generate unique random values for each!)
JWT_ACCESS_SECRET=<64_HEX_SECRET_1>
JWT_REFRESH_SECRET=<64_HEX_SECRET_2>
COOKIE_SECRET=<64_HEX_SECRET_3>
HOTEL_QUOTE_HMAC_SECRET=<64_HEX_SECRET_4>

# CORS
CORS_ORIGINS=https://heylane.in,https://www.heylane.in,https://app.heylane.in,https://admin.heylane.in

# Object Storage (AWS S3)
STORAGE_PROVIDER=s3
S3_BUCKET=heylane-media-prod
S3_REGION=ap-south-1
AWS_ACCESS_KEY_ID=<IAM_ACCESS_KEY>
AWS_SECRET_ACCESS_KEY=<IAM_SECRET_KEY>

# Email / SMTP (if Email OTP is enabled)
EMAIL_OTP_ENABLED=false
```

Create `/opt/heylane/.env` for Docker Compose:

```env
POSTGRES_PASSWORD=<STRONG_DB_PASSWORD>
API_PORT=4000
```

---

## 5. Build, Migrate & Start Backend Stack

Run PostgreSQL, Redis, and the Backend API using Docker Compose:

```bash
cd /opt/heylane

# 1. Start PostgreSQL and Redis first
docker compose up -d postgres redis-cache redis-queue

# 2. Build and start Backend API
docker compose up -d --build backend

# 3. Run Prisma production migrations
docker compose exec backend npx prisma migrate deploy --schema apps/api/prisma/schema.prisma

# 4. Verify API & DB readiness
curl -fsS http://127.0.0.1:4000/api/v1/health/ready
```

Expected response:
```json
{"status":"ok","dependencies":{"postgres":{"status":"ok"},"redisCache":{"status":"ok"},"redisQueue":{"status":"ok"}}}
```

---

## 6. Build & Host Web Panels (`frontend`, `super-admin`, `heylane-site`)

### Option A (Recommended): Host `frontend` & `super-admin` on S3 + CloudFront
```bash
# Business Panel
cd /opt/heylane/frontend
npm ci
VITE_API_URL=https://api.heylane.in/api/v1 npm run build
aws s3 sync dist/ s3://heylane-app-web --delete

# Master Panel
cd /opt/heylane/super-admin
npm ci
VITE_API_URL=https://api.heylane.in/api/v1 npm run build
aws s3 sync dist/ s3://heylane-admin-web --delete
```
Configure CloudFront custom error responses (`403` and `404` → `/index.html` with `200`) for React Router SPA routing.

### Option B: Serve All Domains via Nginx on EC2 + SSL (Certbot)
Create `/etc/nginx/sites-available/heylane.conf` with reverse proxies:
- `api.heylane.in` → `http://127.0.0.1:4000` (with `X-Forwarded-Proto $scheme`, `X-Forwarded-For $proxy_add_x_forwarded_for`, `client_max_body_size 50M`)
- `heylane.in` → `http://127.0.0.1:3001` (`heylane-site`)
- `app.heylane.in` → `/opt/heylane/frontend/dist` (`try_files $uri /index.html;`)
- `admin.heylane.in` → `/opt/heylane/super-admin/dist` (`try_files $uri /index.html;`)

Enable the config and issue free Let's Encrypt TLS certificates:
```bash
sudo ln -sf /etc/nginx/sites-available/heylane.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d heylane.in -d www.heylane.in -d api.heylane.in -d app.heylane.in -d admin.heylane.in
```

---

## 7. Automated Daily Backups (Required Before Go-Live)

Add a daily cron job at `02:30 IST` (`21:00 UTC`) to back up PostgreSQL and upload to S3:

```bash
crontab -e
```

```cron
0 21 * * * cd /opt/heylane && node deploy/scripts/automated-backup.mjs >> /var/log/heylane-backup.log 2>&1
```

Test a manual backup + restore check once before onboarding real businesses.

---

## 8. Mobile App Release Build (`mobile/customer_app`)

1. Verify `AppEnvironment.prod()` points to `https://api.heylane.in/api/v1`.
2. Build the Android App Bundle for Google Play:
   ```bash
   cd mobile/customer_app
   flutter pub get
   flutter build appbundle --release
   ```

---

## 9. Stage 1 Go-Live Verification Checklist

- [ ] `https://api.heylane.in/api/v1/health/ready` returns `{"status":"ok"}` with `postgres`, `redisCache`, and `redisQueue` all `ok`.
- [ ] `https://api.heylane.in/api/docs` is **disabled** (`404`) when `ENABLE_SWAGGER=false`.
- [ ] HTTP (`http://...`) redirects to HTTPS (`https://...`).
- [ ] Business login (`app.heylane.in`), Master Panel login (`admin.heylane.in`), and Mobile login all succeed.
- [ ] Hotel room image upload writes to S3 and loads over HTTPS.
- [ ] Daily PostgreSQL backup script runs cleanly and writes to S3.

---

## Next Document
When traffic outgrows a single EC2 instance (CPU > 70% sustained or >10,000 active users), proceed to **Stage 2: Managed RDS + ElastiCache + ECS Fargate / ALB**.
