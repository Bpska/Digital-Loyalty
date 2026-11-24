# HeyLane Platform — Production Deployment Guide

This guide covers end-to-end production deployment of the **HeyLane** multi-tenant SaaS platform (NestJS + Fastify + Prisma + PostgreSQL + Redis backend and React + Vite + Tailwind frontend) on an Ubuntu VPS (Hostinger, AWS EC2, DigitalOcean, etc.).

---

## 1. Current Repository Structure

```text
HeyLane_System/
├── apps/
│   └── api/                    # NestJS 11 + Fastify + Prisma 6 Backend API (@logisaar/api)
│       ├── prisma/             # Prisma schema & migrations
│       ├── scripts/            # OpenAPI, migration & cutover scripts
│       ├── src/                # Modules (auth, hotel, pos, customer, discovery, etc.)
│       ├── .env.example        # API environment template
│       ├── Dockerfile
│       └── package.json
├── frontend/                   # React 18 + Vite 5 + Tailwind Business & Hotel Panel (dlv-frontend)
│       ├── src/                # Modules (hotel, restaurant, kirana, salon, marketing, settings, etc.)
│       ├── .env.example        # Frontend environment template
│       ├── Dockerfile
│       ├── nginx.conf
│       └── package.json
├── packages/                   # Shared workspace packages
├── deploy/
│   └── compose.production.yml  # Production Docker Compose stack
├── nginx/
│   └── nginx.conf              # Multi-domain Nginx reverse proxy & SSL config
├── docs/
│   └── deployment.md           # This deployment guide
├── scripts/                    # Monorepo helper scripts (e.g. gen-prisma.js)
├── uploads/                    # Uploaded media assets
├── docker-compose.yml          # Full local/staging Docker Compose stack
├── dev.js                      # Monorepo local dev runner (API + Frontend)
├── .env.example                # Root environment template
└── package.json                # Root npm workspaces config (Node >= 22.12.0)
```

---

## 2. Server Requirements

| Resource | Minimum (Single-Node Production) | Recommended (Multi-Tenant Production) |
|---|---|---|
| **OS** | Ubuntu 22.04 LTS / 24.04 LTS | Ubuntu 24.04 LTS |
| **CPU** | 2 vCPUs | 4 vCPUs |
| **RAM** | 2 GB RAM (+ 2 GB swap) | 4 GB – 8 GB RAM |
| **Storage** | 20 GB SSD | 40 GB+ NVMe SSD |
| **Runtime** | Docker + Docker Compose v2 | Docker + Docker Compose v2 + Nginx + Certbot |

---

## 3. Domain DNS Configuration (System Only)

> **Note:** The marketing websites are hosted completely separately. Only point the **HeyLane System** subdomains (`app` and `api`) to this VPS IP:

| Type | Host / Name | Value (Target) | Service |
|---|---|---|---|
| A | `app.heylane.in` | `<your_vps_ip>` | Frontend Business & Hotel Panel (`frontend`) |
| A | `api.heylane.in` | `<your_vps_ip>` | Backend REST API (`apps/api`) |

---

## 4. Server Provisioning & Docker Setup

SSH into your Ubuntu VPS and install Docker Engine, Docker Compose, Nginx, and Certbot:

```bash
ssh root@<your_vps_ip>
```

### Install Docker Engine & Compose Plugin
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg

sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Grant your non-root user (e.g. ubuntu on AWS EC2) access to Docker
sudo usermod -aG docker $USER
newgrp docker
```

---

## 5. Clone Repository & Configure Environment Variables

### Clone the Codebase
```bash
mkdir -p /opt/heylane
git clone <repository_url> /opt/heylane
cd /opt/heylane
```

### Configure Root Environment (`.env`)
Copy the root template and set PostgreSQL and Compose variables:
```bash
cp .env.example .env
nano .env
```
Key root variables:
- `POSTGRES_PASSWORD`: Strong random database password.
- `VITE_API_URL`: Public API base URL (e.g. `https://api.heylane.in/api/v1` or `/api/v1` if proxied under the same origin).
- `IMAGE_PREFIX` & `IMAGE_TAG` *(if using prebuilt registry images with `deploy/compose.production.yml`)*.

### Configure Backend API Environment (`apps/api/.env`)
```bash
cp apps/api/.env.example apps/api/.env
nano apps/api/.env
```
Update the following production values in `apps/api/.env`:
- `NODE_ENV=production`
- `PORT=4000`
- `DATABASE_URL` & `DIRECT_URL`: `postgresql://heylane:<POSTGRES_PASSWORD>@postgres:5432/heylane` (or `localhost:5432` when running outside Docker)
- `REDIS_CACHE_URL`: `redis://redis-cache:6379/0`
- `REDIS_QUEUE_URL`: `redis://redis-queue:6379/0`
- `JWT_ACCESS_SECRET`: 32+ character random secret
- `JWT_ISSUER=logisaar-api`
- `JWT_AUDIENCE=logisaar-clients`
- `HOTEL_QUOTE_HMAC_SECRET`: Separate 32+ character random secret
- `CORS_ORIGINS`: Comma-separated allowed origins (e.g. `https://app.heylane.in,https://heylane.in`)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`: Production Razorpay keys
- `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER`, `EMAIL_SMTP_PASS`, `EMAIL_FROM`: Production SMTP credentials
- `FCM_SERVICE_ACCOUNT_JSON`: Single-line JSON-escaped Firebase service account key (for push notifications)
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`: Object storage credentials (if using S3/MinIO)

### Configure Frontend Environment (`frontend/.env`)
```bash
cp frontend/.env.example frontend/.env
nano frontend/.env
```
Set `VITE_API_URL=https://api.heylane.in/api/v1` (or `/api/v1` when routed through Nginx on the same domain).

---

## 6. Build & Run the Application

### Option A: Root Docker Compose (`docker-compose.yml`)
Build and run only the core HeyLane System — PostgreSQL 16 (`127.0.0.1:5432`), Redis Cache (`127.0.0.1:6379`), Redis Queue (`127.0.0.1:6380`), Backend API (`127.0.0.1:6003 -> 4000`), and Frontend Panel (`127.0.0.1:3004 -> 80`):
```bash
docker compose -f docker-compose.yml up -d --build
docker compose exec backend npx prisma migrate deploy
```

### Option B: Prebuilt Production Docker Compose (`deploy/compose.production.yml`)
When deploying prebuilt registry images with `deploy/compose.production.yml`:
1. Ensure `/opt/heylane/.env` and `/opt/heylane/api.env` (copied from `apps/api/.env`) are present.
2. Start PostgreSQL, Redis Cache, Redis Queue, API (`127.0.0.1:6003 -> 4000`), and Frontend (`127.0.0.1:6004 -> 80`):
```bash
docker compose -f deploy/compose.production.yml up -d
```

### Option C: Direct Host Build (Node.js 22+ & PM2)
If building directly on the host without Docker for the app tier (with PostgreSQL 16 and Redis 7 running locally or in Docker):
```bash
# Install root workspace dependencies & generate Prisma client
npm ci
npm run prisma:generate

# Build backend API
npm --workspace=@logisaar/api run build

# Build frontend production bundle (outputs to frontend/dist)
npm --prefix frontend ci
npm --prefix frontend run build
```
Start the compiled NestJS API (`apps/api/dist/main.js`) with PM2 or systemd:
```bash
cd apps/api
pm2 start dist/main.js --name heylane-api
pm2 save
```

---

## 7. Run Database Migrations

Once PostgreSQL is healthy, generate the Prisma client and apply all pending Prisma migrations:

```bash
# Using Docker Compose
docker compose -f deploy/compose.production.yml exec api npx prisma migrate deploy

# Or directly on host
npm run prisma:migrate:deploy
```

---

## 8. Nginx Reverse Proxy & SSL Setup

Install Nginx and Certbot on the host VPS:

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot python3-certbot-nginx
```

Create a site configuration (or adapt `nginx/nginx.conf` from the repository):

```bash
sudo nano /etc/nginx/sites-available/heylane
```

```nginx
# Frontend Panel (app.heylane.in) — use 127.0.0.1:3004 for root docker-compose.yml (or 6004 for deploy/compose.production.yml)
server {
    listen 80;
    server_name app.heylane.in;

    location / {
        proxy_pass http://127.0.0.1:3004;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:6003/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}

# Backend API (api.heylane.in)
server {
    listen 80;
    server_name api.heylane.in;

    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:6003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and issue SSL certificates:

```bash
sudo ln -s /etc/nginx/sites-available/heylane /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

sudo certbot --nginx -d app.heylane.in -d api.heylane.in
```

---

## 9. Verification, Logs & Maintenance

### Health & Endpoint Checks
- **API Health**: `curl -fsS https://api.heylane.in/api/v1/health`
- **Swagger API Docs**: `https://api.heylane.in/api/docs`
- **Frontend App**: `https://app.heylane.in/login`

### Container Logs & Database Shell
```bash
# Stream API and Frontend logs
docker compose -f deploy/compose.production.yml logs -f api
docker compose -f deploy/compose.production.yml logs -f frontend

# Open PostgreSQL shell
docker compose -f deploy/compose.production.yml exec postgres psql -U heylane -d heylane
```

### Updating a Live Deployment
```bash
cd /opt/heylane
git pull origin main
docker compose -f deploy/compose.production.yml pull
docker compose -f deploy/compose.production.yml up -d
docker compose -f deploy/compose.production.yml exec api npx prisma migrate deploy
```
