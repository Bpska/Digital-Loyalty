# HeyLane Platform — Production Architecture, API & Deployment Documentation

## 1. System Architecture Overview

| Component | Stack | Path | Container / Port |
| :--- | :--- | :--- | :--- |
| **Backend API** | NestJS + Fastify + Prisma + Redis + BullMQ | `apps/api/` | `dlv_backend` (`:6003 -> 4000`) |
| **Business Admin & Public Directory** | React 18 + Vite + Tailwind + Nginx | `frontend/` | `dlv_frontend` (`:3004 -> 80`) |
| **Master Panel (Super Admin)** | React 18 + Vite + Tailwind + Nginx | `super-admin/` | `dlv_super_admin` (`:3005 -> 80`) |
| **Customer Mobile App** | Flutter (Riverpod, GoRouter, Drift, FCM) | `mobile/customer_app/` | Android APK (`app-arm64-v8a-release.apk`) |
| **PostgreSQL** | PostgreSQL 16 Alpine | `docker-compose.yml` | `dlv_postgres` (`:5432`) |
| **Redis (Cache & Queue)** | Redis 7 Alpine | `docker-compose.yml` | `logisaar_redis_cache` (`:6379`), `logisaar_redis_queue` (`:6380`) |

### Request Flow
```text
Mobile App (Flutter) / Browser
   │  HTTP/HTTPS + Bearer JWT + Cookies
   ▼
Nginx (:80 / :3004 / :3005)
   ├─ Crawlers (/place/*, /directory, /in/*) ──▶ /api/v1/public/render/* (SSR HTML + JSON-LD)
   ├─ /sitemap.xml, /robots.txt, /llms.txt   ──▶ /api/v1/public/*
   ├─ /api/* & /uploads/*                    ──▶ dlv_backend:4000
   └─ Browser SPA routes                     ──▶ React index.html
```

---

## 2. Security, Rate Limiting & Caching

### Guards & Validation (`apps/api/src/app.module.ts`, `bootstrap.ts`)
- **Global `ValidationPipe`:** `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`.
- **Global Guard Chain:** `DistributedThrottlerGuard` → `AuthGuard` → `StaffPanelGuard` → `PermissionGuard` → `PackGuard`.
- **Global Exception Filter:** `GlobalExceptionFilter` normalizes Prisma/HTTP errors without leaking stack traces or SQL details.
- **Distributed Rate Limiting:** `RedisThrottlerStorage` (`app:v1:throttle:*`) with fail-open fallback:
  - Global default: `120 req / 60s` keyed by `userId` (authenticated) or `ip` + normalized identifier.
  - Auth endpoints (`/identity/login`, `/register/*`, `/otp/*`, `/forgot-password`, `/reset-password`): `5 req / 60s` with `300s` lockout.
- **Protected Media:** `/uploads/hotel/*` verifies Bearer JWT signature via `JwtService`.
- **Swagger:** Enabled only in non-production or when `ENABLE_SWAGGER=true`.

### Redis Cache & Background Jobs
- **Cache (`RedisCacheService`):** Namespaced keys (`RedisCacheService.tenantKey(tenantId, resource, id?)`, `RedisCacheService.globalKey(resource, id?)`) and `invalidateTenant(tenantId, resource?)` with fail-open error handling.
- **Queues (`AsyncJobsModule` / `AsyncJobsService`):** BullMQ connected to `REDIS_QUEUE_URL` with exponential backoff retries (`attempts: 3`) and `OnModuleDestroy` shutdown hooks.

---

## 3. Key API Endpoints

### Health & Readiness (`apps/api/src/modules/health/health.controller.ts`)
- `GET /api/v1/health` / `GET /api/v1/health/live` — Liveness probe.
- `GET /api/v1/health/ready` — Readiness probe (verifies PostgreSQL + Redis connectivity).

### Public Web Directory & SEO/GEO (`apps/api/src/modules/public-directory/public-directory.controller.ts`)
- `GET /api/v1/public/places` — Paginated directory search (`city`, `area`, `category`, `q`, `isOpen`, `sort`, `page`, `limit`).
- `GET /api/v1/public/places/:slug` — Public business profile with live hours, menu/salon/hotel catalog, Lane Vibe reviews, and Schema.org `@graph` JSON-LD (`LocalBusiness`/`CafeOrCoffeeShop`/`Hotel`/`BeautySalon`, `BreadcrumbList`, `FAQPage`).
- `GET /api/v1/public/directory/cities` — Active cities & categories with counts.
- `GET /api/v1/public/sitemap.xml`, `GET /api/v1/public/robots.txt`, `GET /api/v1/public/llms.txt`.
- `GET /api/v1/public/render/place/:slug` & `GET /api/v1/public/render/directory` — Crawler SSR HTML.

### Core Business & Customer Modules
- **Identity (`/api/v1/auth/*`, `/api/v1/identity/*`):** Registration, login, OTP, refresh token rotation, password reset.
- **Customer (`/api/v1/customer/*`):** Nearby branches, place profile, digital bills (`/customer/digital-bills`), orders (`/customer/orders`), loyalty wallets, chat & notifications.
- **Restaurant / Café (`/api/v1/restaurant/*`):** Tables, KDS, multi-order table session aggregation (`listTables`), and full table settlement (`POST /restaurant/bills/settle` with `SettleBillDto`).
- **Hotel (`/api/v1/business/hotel/*`, `/api/v1/public/hotels/*`):** Properties, room types, media, rates/ARI, bookings, front-desk.
- **Salon (`/api/v1/salon/*`, `/api/v1/customer/salon/*`):** Services, staff, slots, appointments.

---

## 4. Environment Variables

### Backend (`apps/api/.env`)
- `NODE_ENV` (`production` / `development`)
- `PORT` (`4000`)
- `DATABASE_URL` & `DIRECT_URL` (PostgreSQL connection string)
- `REDIS_CACHE_URL` (e.g. `redis://redis-cache:6379/0`)
- `REDIS_QUEUE_URL` (e.g. `redis://redis-queue:6379/0`)
- `JWT_ACCESS_SECRET` (min 32 chars, no placeholder values in production)
- `JWT_ISSUER` (`logisaar-api`), `JWT_AUDIENCE` (`logisaar-clients`)
- `CORS_ORIGINS` (comma-separated allowed web origins)
- `ENABLE_SWAGGER` (`false` in production)
- `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_PUBLIC_URL` (optional S3/R2 config)

### Frontend & Docker (`docker-compose.yml`)
- `POSTGRES_PASSWORD`, `POSTGRES_PORT` (`5432`)
- `API_PORT` (`6003`), `FRONTEND_PORT` (`3004`), `MASTER_PORT` (`3005`)
- `VITE_API_URL` (`/api/v1`)

---

## 5. Deployment, Verification & Backup Checklist

### Server Deployment (`docker-compose.yml`)
```bash
# 1. Pull latest code
git fetch origin && git checkout Updated_code && git pull origin Updated_code

# 2. Build and start all services (API runs as non-root USER node with healthchecks)
docker compose up -d --build

# 3. Verify container health
docker compose ps
curl -f http://localhost:6003/api/v1/health/ready
```

### Mobile Release APK Build
```powershell
cd mobile/customer_app
flutter build apk --release --split-per-abi --dart-define=API_BASE_URL=http://<YOUR_SERVER_IP>/api/v1
# Output: build/app/outputs/flutter-apk/app-arm64-v8a-release.apk
```

### PostgreSQL Backup & Restore
```bash
# Backup
docker exec dlv_postgres pg_dump -U dlv_user -Fc dlv_db > heylane_backup_$(date +%F).dump

# Restore
cat heylane_backup_YYYY-MM-DD.dump | docker exec -i dlv_postgres pg_restore -U dlv_user -d dlv_db --clean --if-exists
```
