# Digital Loyalty Voucher SaaS

For the current GitHub Actions build and VPS deployment instructions, see
[GitHub Actions CI/CD](docs/github-actions-cicd.md).

## Project Structure
```
/
├── frontend/   # Next.js App Router + TypeScript + Shadcn UI
└── backend/    # Express.js + TypeScript + Prisma + PostgreSQL
```

## Quick Start (Development)

After installing the dependencies and starting PostgreSQL and Redis, run
`npm run dev` from the project root to launch the API, frontend, and super-admin
panel together. Press Ctrl+C to stop all three.

If a default port is busy, set `PORT` for the API, `FRONTEND_PORT` for the
frontend, or `SUPER_ADMIN_PORT` for the super-admin panel.

### Prerequisites
- Node.js >= 20
- PostgreSQL >= 15
- Docker (optional, recommended)

### With Docker Compose (Recommended)
```bash
cp .env.example .env
# Edit .env with your values
docker-compose up -d
```

### Without Docker
```bash
# Backend
cd backend
cp ../.env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev

# Frontend (in a new terminal)
cd frontend
npm install
npm run dev
```

## URLs
| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000/api/v1 |
| Super Admin | http://localhost:5174 |
| Swagger Docs | http://localhost:4000/api/docs |

## Tech Stack
- **Frontend:** Next.js 15, TypeScript, Tailwind CSS, Shadcn UI, Zustand
- **Backend:** Express.js, TypeScript, Prisma, PostgreSQL
- **Auth:** JWT (access + refresh tokens, httpOnly cookies)
- **Payments:** Razorpay
- **SMS OTP:** MSG91 / Twilio (configurable)
- **DevOps:** Docker, Nginx, Hostinger VPS

## Panels
| Panel | Route | Audience |
|---|---|---|
| Super Admin | `/super-admin/*` | Platform owner |
| Business Admin | `/business/*` | Business owners |
| Staff | `/staff/*` | Counter staff (PWA) |
| Customer | `/customer/*` | End users (PWA) |

## Deployment (Hostinger VPS)
See [deployment guide](./docs/deployment.md) for full Nginx + Certbot SSL setup.

"Great service and fast internet speed!"

Use This Review
"Friendly staff made my experience enjoyable."

Use This Review
"High-speed connectivity is what I need for work."

Use This Review
"Would recommend to anyone looking for reliable cyber services."

Use This Review
"Value for money with excellent customer support."


