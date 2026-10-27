# HeyLane Super Admin Panel

Production-grade, enterprise Multi-Tenant Super Administration Console for the HeyLane & ScanLoyal SaaS platform.

Built with clean architecture, enterprise UI/UX design tokens derived from the Stitch Design System, Level-4 RBAC security, and verified Model Context Protocol (MCP) integration.

---

## 1. Directory Structure

```text
super-admin/
├── public/                 # Favicons and brand assets
├── src/
│   ├── app/                # 10 HeyLane Core Administration Modules
│   │   ├── auth/           # Root session authentication & login
│   │   ├── dashboard/      # Executive KPIs, Recharts telemetry & live feed
│   │   ├── businesses/     # Merchant directory, tenant provisioning & audits
│   │   ├── users/          # Cross-tenant users, customer wallet & RBAC
│   │   ├── subscriptions/  # SaaS plans, pricing thresholds & subscribers
│   │   ├── transactions/   # Payment settlement audit & gateway refunds
│   │   ├── loyalty/        # Universal coin exchange rule & reward catalog
│   │   ├── analytics/      # GMV trends, cohort retention & CSV exports
│   │   ├── notifications/  # Broadcast composer, FCM targeting & dispatch
│   │   ├── audit-logs/     # Immutable administrative activity trail
│   │   └── settings/       # Global tax parameters, version gating & MCP status
│   ├── components/
│   │   ├── layout/         # AppShell, Collapsible Sidebar, TopBar
│   │   ├── modals/         # ConfirmModal (Mandatory justification audit)
│   │   ├── tables/         # DataTable (Sorting, pagination, search, CSV export)
│   │   └── ui/             # Button, Badge, Card, Input, Select, Modal
│   ├── lib/
│   │   ├── api.js          # Axios client with Bearer injection & refresh
│   │   └── utils.js        # cn, formatCurrency, formatDate, exportToCsv
│   ├── services/
│   │   ├── adminService.js         # Complete service layer for all 10 modules
│   │   └── mcpIntegrationService.js # Verified Stitch MCP telemetry
│   ├── store/
│   │   └── authStore.js    # Super Admin session & RBAC verification
│   ├── styles/
│   │   └── tokens.js       # Stitch HeyLane design tokens & palette
│   ├── App.jsx             # React Router routing & ProtectedRoute guard
│   ├── index.css           # Tailwind directives & typography
│   └── main.jsx            # Application mount
├── .env.example
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## 2. Design System Tokens (Stitch Specification)

- **Primary Brand Teal:** `#0F766E` (`teal-700`) — Primary navigation, active pills, brand anchors.
- **Secondary Amber:** `#F59E0B` (`amber-500`) — System warnings, coin rewards, financial highlights.
- **Tertiary Sky:** `#0284C7` (`sky-600`) — Informative telemetry, metric bars, live badges.
- **Base Canvas:** `#F8FAFC` (`slate-50`) — High-readability dashboard canvas.
- **Card Surface:** `#FFFFFF` with `#E2E8F0` (`slate-200`) hairline borders.
- **Typography:**
  - Headings: `Plus Jakarta Sans`
  - Body & UI: `Inter`
  - Metrics, IDs & Monies: `JetBrains Mono`

---

## 3. Verified MCP Server Integration

- **MCP Server:** Google Stitch (`https://stitch.googleapis.com/mcp`)
- **Stitch Project ID:** `projects/5162410898591061438`
- **Verified Capabilities:** Project inspection, screen generation, design system application (`apply_design_system`, `generate_screen_from_text`, `list_screens`).
- **Security Constraint:** Per enterprise security rules, privileged MCP execution is strictly handled in development/backend tiers. The browser application receives sanitized telemetry via `mcpIntegrationService.js` without exposing private credentials or keys.

---

## 4. Backend & API Gateway Integration

The Super Admin panel connects directly to the NestJS API gateway running on `http://localhost:4000/api/v1`.

### Core Endpoints:
- `GET /health` — Edge node latency and cluster telemetry
- `GET /auth/me` — Current authenticated session profile
- `GET /admin/stats` — Dashboard KPIs and tenant aggregates
- `GET /admin/businesses` — Merchant directory with filtering
- `PATCH /admin/businesses/:id/status` — Status transition with required audit reason
- `GET /admin/users` — Cross-tenant customer and staff directory
- `POST /admin/rewards` — Add item to the universal coin reward catalog
- `POST /admin/notifications/broadcast` — Dispatch broadcast via FCM/SMS
- `POST /admin/transactions/:id/refund` — Reverse gateway payment transaction

*(Developer Fixtures are built into `adminService.js` to ensure 100% resilient offline fallback when backend micro-routes are temporarily unavailable).*

---

## 5. Getting Started & Commands

### Prerequisites
- Node.js >= 20.x
- Backend API running on port 4000 (`npm run dev:api`)

### Running Locally
```bash
# From workspace root:
npm run dev:super-admin

# Or directly in super-admin folder:
cd super-admin
npm install
npm run dev
```
The console will start at `http://localhost:3001`.

### Production Build
```bash
npm run build:super-admin
```
Outputs high-performance, minified static artifacts into `super-admin/dist/`.
