# HeyLane Platform — Stage 3 AWS High-Scale Guide (100,000 – 1M+ Users)

This document explains **what changes between Stage 1, Stage 2, and Stage 3**, and provides the full **zero-data-loss, zero-downtime** runbook to scale HeyLane to **100,000 – 1,000,000+ users** on **AWS EKS (Kubernetes)** with **RDS Read Replicas**, **RDS Proxy**, **CloudFront + WAF**, and **automated monitoring/rollback**.

---

## 1. Key Differences: Stage 1 vs. Stage 2 vs. Stage 3

| Feature | Stage 1 (MVP: 0 – 10K Users) | Stage 2 (Growth: 10K – 100K Users) | Stage 3 (High Scale: 100K – 1M+ Users) |
| :--- | :--- | :--- | :--- |
| **Compute** | 1× EC2 (`t3.medium/large`) with Docker Compose | ECS Fargate (2–8 stateless containers) + ALB | **AWS EKS (Kubernetes)** with HPA (`3–30+` pods) + PodDisruptionBudget (`maxUnavailable: 0`) |
| **Database** | PostgreSQL 16 container on EC2 | **AWS RDS PostgreSQL 16 (Multi-AZ)** | **RDS Multi-AZ + RDS Proxy + Read Replicas (`DATABASE_READ_URL`) + Monthly Partitioning** |
| **Redis** | 2 Redis containers on EC2 | **AWS ElastiCache** (Single-AZ or Multi-AZ) | **ElastiCache Redis Cluster (Multi-AZ + Auto-Failover)** for Cache & Queue |
| **Media & Web** | S3 + CloudFront (or Nginx on EC2) | S3 + CloudFront | **S3 + CloudFront + AWS WAF** (DDoS + Bot + Rate-Limit at edge) |
| **Migration / Cutover** | Fresh deploy | 3–5 min maintenance window (`pg_dump` → `pg_restore` to RDS) | **Zero-downtime Canary cutover** (both ECS & EKS share the same RDS + ElastiCache + S3) |
| **Database Pooling** | Direct Prisma pool | Direct Prisma pool (small task count) | **AWS RDS Proxy** (handles thousands of pod connections cleanly) |
| **Observability** | Logs + daily S3 backup | CloudWatch alarms + RDS snapshots | **Prometheus + Grafana + OpenTelemetry + Uptime Probe + Automated Rollback** |

---

## 2. Why Stage 2 → Stage 3 Has Zero Data Loss & Zero Downtime

In Stage 1 → Stage 2, you had to move data out of EC2 into RDS.  
In **Stage 2 → Stage 3**, your data is **already in managed AWS RDS, ElastiCache, and S3**.  
Therefore:
- **No `pg_dump` / `pg_restore` is needed.**
- Both **Stage 2 (ECS)** and **Stage 3 (EKS)** point to the **exact same RDS primary database, ElastiCache Redis, and S3 buckets** during cutover.
- You shift live traffic gradually (**10% → 50% → 100%**) using **Route 53 Weighted Routing** with zero dropped bookings or user sessions.

---

## 3. Stage 3 Target AWS Architecture (`ap-south-1` Mumbai)

1. **Edge & Security:**
   - **AWS CloudFront + AWS WAF** in front of `api.heylane.in`, `heylane.in`, `app.heylane.in`, and `admin.heylane.in`.
   - Blocks SQLi/XSS/DDoS at the AWS edge before traffic even reaches your pods.
2. **Compute (EKS):**
   - Managed **AWS EKS Cluster** across 3 Availability Zones (`ap-south-1a`, `ap-south-1b`, `ap-south-1c`).
   - Uses the repo's Kubernetes manifests:
     - [api-deployment.yaml](file:///e:/HeyLane_System/deploy/k8s/api-deployment.yaml) (`readinessProbe` on `/api/v1/health/ready`, `livenessProbe` on `/api/v1/health`, graceful `SIGTERM` drain, non-root security context).
     - [api-hpa.yaml](file:///e:/HeyLane_System/deploy/k8s/api-hpa.yaml) (Horizontal Pod Autoscaler: scales pods automatically based on CPU/memory/latency).
   - Dedicated **Async Worker Deployment** for BullMQ / Outbox / Dead-Letter Queue jobs so heavy work (emails, push notifications, audit/analytics batching) never slows down checkout or booking APIs.
3. **Database Scaling (RDS + Proxy + Read Replicas + Partitioning):**
   - **RDS Proxy** in front of RDS Primary (`DATABASE_URL`) so 30+ pods never exhaust PostgreSQL `max_connections`.
   - **1–2 RDS Read Replicas** (`DATABASE_READ_URL`) for read-heavy discovery, hotel search, directory, and analytics queries.
   - **Monthly Table Partitioning** on high-volume tables (`audit_logs`, `customer_activities`, `http_telemetry`) via:
     - [monthly-partitions.sql](file:///e:/HeyLane_System/apps/api/prisma/partitioning/monthly-partitions.sql)
     - [ensure-partitions.ts](file:///e:/HeyLane_System/apps/api/scripts/ensure-partitions.ts)

---

## 4. Step-by-Step Zero-Data-Loss Upgrade (Stage 2 → Stage 3)

### Step 1: Upgrade RDS & Add Read Replica + RDS Proxy (Zero Downtime)
1. **Create an RDS Read Replica** from your existing Stage 2 RDS Primary in `ap-south-1`.
2. **Create an AWS RDS Proxy** pointing to your RDS Primary.
3. **Ensure Monthly Partitions Exist** before high-volume growth:
   ```bash
   npx ts-node apps/api/scripts/ensure-partitions.ts
   ```
4. **Verify Migration Integrity** using the repo's migration verifier:
   ```bash
   npx ts-node apps/api/scripts/verify-migrations.ts
   ```

### Step 2: Provision AWS EKS Cluster & Deploy `apps/api`
1. Create the EKS cluster in `ap-south-1` with Managed Node Groups (`c6i.large` / `m6i.large` across 3 AZs) and AWS Load Balancer Controller.
2. Create Kubernetes Secrets from AWS Secrets Manager (`DATABASE_URL` via RDS Proxy, `DATABASE_READ_URL` via Read Replica, `DIRECT_URL` to RDS Primary for migrations, `REDIS_CACHE_URL`, `REDIS_QUEUE_URL`, JWT/HMAC secrets).
3. Apply the Kubernetes manifests:
   ```bash
   kubectl apply -f deploy/k8s/api-deployment.yaml
   kubectl apply -f deploy/k8s/api-hpa.yaml
   ```
4. Verify all pods are `Running` and `READY 1/1`:
   ```bash
   kubectl get pods -n heylane
   kubectl get hpa -n heylane
   ```

### Step 3: Load Test Stage 3 Before Sending Live Users
Run the repo's load-test script against the EKS staging/ALB endpoint:
```bash
TARGET_URL=https://<EKS_ALB_DNS>/api/v1 node tools/load-test.mjs
```
Confirm:
- `0%` unexpected 5xx errors
- P95 latency within target (< 200ms for reads, < 500ms for writes)
- HPA scales pods smoothly under load.

### Step 4: Canary Traffic Cutover (10% → 50% → 100%, Zero Downtime)
In **Route 53**, use Weighted Routing for `api.heylane.in` (`TTL = 60s`):
1. **Phase 1 (10% EKS / 90% ECS):** Monitor error rate, P95 latency, and RDS Proxy connections for 30 minutes.
2. **Phase 2 (50% EKS / 50% ECS):** Monitor for 1 hour during normal traffic.
3. **Phase 3 (100% EKS / 0% ECS):** Once clean, keep ECS at minimum standby for 48 hours before retiring ECS tasks.

> **Instant Rollback:** If any anomaly appears during Phase 1 or Phase 2, set Route 53 weight back to **100% ECS / 0% EKS**. Traffic shifts back in seconds with **zero data loss** because both share the exact same RDS database.

---

## 5. Monitoring, Alerts & Automated Rollback

1. **Prometheus Alerts:** Deploy rules from [prometheus-alerts.yml](file:///e:/HeyLane_System/deploy/monitoring/prometheus-alerts.yml) to alert on:
   - API P95 latency > threshold
   - 5xx error rate spike
   - DB / Redis health degradation
   - Dead-letter queue backlog
2. **Continuous Uptime Probe:** Run [uptime-probe.mjs](file:///e:/HeyLane_System/deploy/monitoring/uptime-probe.mjs) against `/api/v1/health/ready`.
3. **Automated Rollback in CI/CD:** Integrate [automated-rollback.mjs](file:///e:/HeyLane_System/deploy/scripts/automated-rollback.mjs) into your deploy pipeline so failed health checks automatically revert to the last known good image.

---

## 6. Stage 3 Production Readiness Checklist
- [ ] RDS Multi-AZ + Read Replica (`DATABASE_READ_URL`) + RDS Proxy active.
- [ ] Monthly partitions verified (`ensure-partitions.ts`) and migrations verified (`verify-migrations.ts`).
- [ ] EKS pods running across 3 AZs with HPA (`api-hpa.yaml`) and `maxUnavailable: 0`.
- [ ] CloudFront + AWS WAF active on all domains.
- [ ] Prometheus alerts, OpenTelemetry tracing, uptime probes, and automated rollback verified.
- [ ] Load test (`tools/load-test.mjs`) passed at target concurrency.
