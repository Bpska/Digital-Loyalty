# HeyLane Platform — Multi-App, Multi-Vertical & Daily-Trained Custom LLM Architecture

This document provides the complete technical architecture and operational blueprint for scaling HeyLane into a **multi-app, multi-vertical, AI-powered platform** while keeping **all active users and business data 100% safe with zero data loss**:

1. **2–3 Separate Android Apps** sharing one unified Backend & Database.
2. **Multiple Independent Business Panels** (Gym, Pharmacy, Hostel, Salon, Grocery, etc.) added cleanly over time.
3. **Your Own Custom LLM** trained daily on anonymized business & customer data without leaking private data across businesses.
4. **Multiple Developers Shipping Continuously** with zero downtime and zero data loss for active users.

---

## 1. 2–3 Separate Android Apps Sharing One Backend & Database

You can run **multiple Android apps** (for example: **1. HeyLane Customer App**, **2. HeyLane Partner / Owner App**, **3. HeyLane Rider / Field Staff App**) on the **same `apps/api` backend, PostgreSQL database, Redis, and S3**.

### 1.1 Shared Monorepo Structure
Extract shared Flutter networking, auth, and models into a local Dart package so you don't fix the same bug 3 times:
```text
mobile/
├── packages/
│   └── heylane_core/         # Shared Dio ApiClient, token refresh, models, l10n, theme
├── customer_app/             # App 1: Customers (Discovery, Bookings, Passes, Chat)
├── partner_app/              # App 2: Business Owners & Staff (Orders, Check-in, POS alerts)
└── agent_app/                # App 3: Delivery / Field / Onboarding Agents
```

### 1.2 App Isolation & Security in One Backend
- **App Identification Headers:** Every app sends `X-App-Id` (`CUSTOMER_APP`, `PARTNER_APP`, `AGENT_APP`) and `X-App-Version`.
- **JWT Audience & Role Guards:**
  - `AuthSession` records which app (`appId`) issued the session.
  - Endpoints are strictly separated by route prefix and guard:
    - `/api/v1/customer/*` → Customer role / `CUSTOMER_APP`
    - `/api/v1/business/*` → Owner/Staff membership / `PARTNER_APP` & Web Business Panel
    - `/api/v1/agent/*` → Agent role / `AGENT_APP`
    - `/api/v1/public/*` & `/api/v1/auth/*` → Shared
- **Backward-Compatible API Versioning:**
  - Because 3 Android apps update on Google Play at different times, **never remove or rename** existing JSON fields in `/api/v1/*`.
  - Only make **additive** response changes (add new optional fields/endpoints), or create `/api/v2/*` for breaking changes.

---

## 2. Adding Multiple Separate Business Panels (Gym, Pharmacy, Hostel, Salon, Grocery)

HeyLane's core engine (**Auth, Tenancy, Billing/GST Invoices, Payments, Loyalty & VIP Pass, Chat, Notifications, S3 Media, Audit Logs**) is already shared across categories.

### 2.1 Modular Vertical Isolation Pattern
Every new business type is built as an **isolated vertical module** so existing Café, Hotel, and Restaurant businesses are never affected:

- **Backend (`apps/api/src/modules/`):**
  - Core shared modules remain untouched.
  - Add isolated modules: `modules/gym/`, `modules/pharmacy/`, `modules/hostel/`, `modules/salon/`, `modules/grocery/`.
  - Each vertical has its own DTOs, service, controller (`/api/v1/business/gym/*`, `/api/v1/business/hostel/*`), and additive Prisma tables.
- **Frontend (`frontend/src/modules/`):**
  - Add isolated UI folders: `modules/gym/`, `modules/pharmacy/`, `modules/hostel/`.
  - Route & sidebar config loads the matching panel based on `user.businessCategory` (`GYM`, `PHARMACY`, `HOSTEL`, `SALON`, `KIRANA`, `HOTEL`, `CAFE`, `RESTAURANT`).
- **Feature Flags (Master Panel Controlled):**
  - Keep new categories disabled/hidden behind a `categoryEnabled` flag until tested end-to-end on Staging, then enable per pilot business before public launch.

---

## 3. Integrating Your Own Custom LLM (Trained Daily, Tenant-Safe)

To run your own LLM on HeyLane business & customer data **without hallucinating prices or leaking one business's private data to another**, combine **two layers**:

### 3.1 Layer 1 — Real-Time Tenant-Scoped RAG (Live Accuracy)
Never rely on model weights alone for live prices, room availability, or order status.
- **Vector Store:** Use **`pgvector`** (extension inside PostgreSQL) or **Qdrant**, strictly partitioned by `business_id`.
- **What is indexed in real time:** Menus, room categories, hourly stay rules, gym membership plans, pharmacy catalog, hostel bed rules, FAQs, and business policies.
- **Query Flow:**
  1. User asks a question in Chat or Search.
  2. Backend retrieves **only** chunks where `business_id = <target_business_id>` (or public marketplace listings).
  3. Your self-hosted LLM generates the response grounded strictly in that business's live data + tool calls.

### 3.2 Layer 2 — Daily Automated Fine-Tuning Pipeline (Nightly Batch at ~03:00 IST)
Train your own open-weights base model (e.g., **Qwen 2.5 7B/14B** or **Llama 3.1 8B**) daily using **LoRA / QLoRA** adapters so it learns HeyLane's domain, local languages (English, Hindi, Odia), and customer phrasing.

```text
[RDS Read Replica] ──(1. Read-only nightly ETL, 03:00 IST)──► [PII Scrubber & Consent Filter]
                                                                       │
                                                                       ▼
[vLLM Inference Server] ◄──(4. Eval Gate + Hot-Swap LoRA)── [AWS SageMaker / g5.xlarge Spot] ◄──(2. S3 JSONL Dataset)
```

#### Step-by-Step Daily Training Pipeline:
1. **Read From Read Replica Only:**
   - Never run heavy analytics/training exports against the live Primary DB (`DATABASE_URL`). Always read from the **RDS Read Replica** (`DATABASE_READ_URL`).
2. **PII Scrubbing & Consent Gate (Mandatory):**
   - **Strip all PII:** Remove phone numbers, emails, full names, addresses, GSTINs, payment IDs, JWTs, and passwords before writing training data.
   - **Respect Consent:** Only include anonymized customer interaction patterns where analytics/AI consent is enabled, and exclude deleted/opted-out accounts.
   - **No Cross-Business Financial Leakage:** Never train the shared model on raw private revenue/profit numbers of specific businesses.
3. **Curate Daily Dataset in S3:**
   - Output clean instruction/chat pairs to `s3://heylane-ai-datasets/YYYY-MM-DD/train.jsonl` (menus/catalog understanding, local query intent, Hindi/Odia/English phrasing, support resolution, booking assistant flows).
4. **Incremental LoRA Training (AWS GPU Spot):**
   - Spin up a temporary **AWS EC2 `g5.xlarge` / `g5.2xlarge` Spot** instance (or **SageMaker Training Job**), train the LoRA adapter for 30–60 minutes, then terminate the training instance automatically so you only pay for ~1 hour/day.
5. **Automated Evaluation Gate (Before Going Live):**
   - Run the new adapter against a fixed golden test set checking:
     - Accuracy on booking/menu/service intents
     - Zero PII leakage
     - Zero cross-tenant leakage
   - If any check fails, **keep yesterday's adapter** and alert the team.
6. **Zero-Downtime Serving:**
   - Serve the approved adapter via **vLLM** / **Text Generation Inference (TGI)** behind an internal load balancer (`ai.internal.heylane.in`), called asynchronously or with strict timeouts + circuit breakers ([circuit-breaker.ts](file:///e:/HeyLane_System/apps/api/src/common/resilience/circuit-breaker.ts)) from `apps/api` so if the AI server is busy, core booking/POS/billing never slows down.

---

## 4. Multi-Developer Workflow With Zero Data Loss

When multiple developers work on different apps, business panels, and AI features simultaneously:

1. **Strict Code Ownership & Branching:**
   - `feature/app-partner-*`, `feature/vertical-gym`, `feature/vertical-pharmacy`, `feature/llm-rag` → PR with automated tests → `staging` → `Updated_code` / `main`.
2. **Database Migration Governance (Zero Data Loss):**
   - **Additive-only migrations:** New tables, new nullable/defaulted columns, `ADD VALUE IF NOT EXISTS` on enums.
   - **Never** drop/rename live columns or run `migrate reset` / `db push --force-reset` on Staging or Production.
   - CI automatically runs `npx ts-node apps/api/scripts/verify-migrations.ts` on every PR.
   - Pre-deploy automated S3 backup runs before `npx prisma migrate deploy`.
3. **Isolation of Failures:**
   - **API:** Circuit breakers + timeouts + BullMQ/Outbox queues keep AI/email/analytics decoupled from critical checkout, booking, and POS billing paths.
   - **Deployments:** Rolling updates on ECS/EKS (`maxUnavailable: 0`) drain active connections cleanly so no active user loses a booking or bill mid-request.

---

## 5. Recommended Execution Order

1. **Now:** Stabilize & launch **Stage 1** ([STAGE_1_AWS_MVP_DEPLOYMENT.md](file:///e:/HeyLane_System/deploy/docs/STAGE_1_AWS_MVP_DEPLOYMENT.md)) with Café, Hotel & Restaurant.
2. **Next (9K+ users):** Upgrade to **Stage 2** ([STAGE_2_AWS_ZERO_DOWNTIME_MIGRATION.md](file:///e:/HeyLane_System/deploy/docs/STAGE_2_AWS_ZERO_DOWNTIME_MIGRATION.md)) and roll out **Pharmacy, Salon, Grocery** via [LIVE_FEATURE_ROLLOUT_ZERO_DOWNTIME.md](file:///e:/HeyLane_System/deploy/docs/LIVE_FEATURE_ROLLOUT_ZERO_DOWNTIME.md).
3. **Scale (100K+ users & Multi-App + Daily LLM):** Move to **Stage 3** ([STAGE_3_AWS_EKS_HIGH_SCALE.md](file:///e:/HeyLane_System/deploy/docs/STAGE_3_AWS_EKS_HIGH_SCALE.md)), extract `packages/heylane_core` for your 2nd & 3rd Android apps, add **Gym & Hostel** verticals, and launch the **Read-Replica → S3 → LoRA → vLLM** daily LLM pipeline.
