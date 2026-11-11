# HEYLANE SRE INCIDENT RUNBOOK & ERROR STANDARDS

**Product:** HeyLane (heylane.in / business.heylane.in)  
**Target:** On-call SREs, Backend Engineers, and Support Operations  
**Region:** Odisha, India (Timezone: IST, UTC+5:30)

---

## 1. Incident Severity Matrix & SLA Response Times

| Severity | Definition | Impact Scope | Response SLA | Target Resolution | Escalation Path |
| :---: | :--- | :--- | :---: | :---: | :--- |
| **SEV1** | **Critical Outage / Financial Loss** | Payment gateway down, points ledger drift detected, database connection pool exhausted, or customer check-in scanning failing city-wide. | **15 minutes** | < 2 hours | Lead Architect + SRE + Founder |
| **SEV2** | **Major Feature Degraded** | Lane Map tiles failing to load, SMS/OTP carrier delays exceeding 2 minutes, or Outbox dispatcher queue backlog > 5,000 events. | **30 minutes** | < 4 hours | Backend On-Call Engineer |
| **SEV3** | **Minor / Localized Issue** | Single business venue QR code unreadable, non-critical analytics chart failing, or localized slow query. | **2 hours** | < 24 hours | Assigned Feature Engineer |
| **SEV4** | **Cosmetic / Minor Bug** | Translation typo in Odia or Hindi string, non-blocking CSS overflow on specific Android screen. | **1 business day** | Next release cycle | Product / Frontend Team |

---

## 2. Critical Error Code Runbook

### A. `HL-SYS-002`: Database Overload / Pool Starvation (HTTP 503)
- **Symptoms**: Fastify health checks failing; response latency spikes above 2,500ms; user sees *"Server busy. Please try again in a few moments."*
- **Immediate Diagnostic Steps**:
  1. Inspect PostgreSQL active connections:
     ```sql
     SELECT count(*), state FROM pg_stat_activity GROUP BY state;
     ```
  2. Identify blocking or deadlocked transactions:
     ```sql
     SELECT pid, age(clock_timestamp(), query_start), usename, query 
     FROM pg_stat_activity 
     WHERE state != 'idle' AND query NOT ILIKE '%pg_stat%'
     ORDER BY query_start ASC LIMIT 5;
     ```
- **Remediation**:
  1. Terminate long-running locking queries: `SELECT pg_terminate_backend(pid);`
  2. If connection pool leak occurred, perform rolling restart of API container instances:
     ```bash
     docker compose restart api
     ```
  3. Increase pool limit in `apps/api/.env`: `DATABASE_URL="postgresql://...?connection_limit=50&pool_timeout=10"`

---

### B. `HL-PAY-001` & `HL-PAY-002`: Payment Gateway Failure / Signature Mismatch
- **Symptoms**: Customer accounts debited via UPI, but booking shows `PENDING_PAYMENT` or payment verification throws 502/400.
- **Immediate Diagnostic Steps**:
  1. Inspect the incoming webhook logs in PostgreSQL:
     ```sql
     SELECT * FROM processed_webhooks 
     WHERE status = 'FAILED' OR created_at > NOW() - INTERVAL '1 hour'
     ORDER BY created_at DESC LIMIT 10;
     ```
  2. Verify Razorpay webhook delivery status in the Razorpay Dashboard (Settings > Webhooks).
- **Remediation**:
  1. Execute the manual webhook reconciliation script to replay missed captured events:
     ```bash
     node apps/api/scripts/reconcile-pending-payments.js --hours=2
     ```
  2. If signature fails consistently, check if `RAZORPAY_WEBHOOK_SECRET` in production was accidentally rotated without updating the gateway webhook configuration.

---

### C. `HL-PTS-002`: Pass Exchange Concurrency Conflict (HTTP 409)
- **Symptoms**: Customer reports multiple debit notifications or pass exchange button throws conflict.
- **Diagnostic Steps**:
  1. Check customer ledger entries:
     ```sql
     SELECT id, transaction_type, points, created_at 
     FROM points_ledger 
     WHERE user_id = 'TARGET_USER_ID' 
     ORDER BY created_at DESC LIMIT 10;
     ```
  2. Verify sum matches cached customer balance:
     ```sql
     SELECT SUM(points) FROM points_ledger WHERE user_id = 'TARGET_USER_ID';
     ```
- **Remediation**:
  - The atomic ledger design prevents double debits. If an active pass was not generated due to network timeout, invoke manual pass re-activation:
    ```bash
    node apps/api/scripts/repair-customer-pass.js --userId=... --passId=...
    ```

---

## 3. Incident Communication Template

When a **SEV1** or **SEV2** incident occurs, send this update to the internal Slack / WhatsApp alert channel within 15 minutes of detection:

```markdown
🚨 **[INCIDENT ALERT - HEYLANE SRE]**
- **Severity**: SEV1 / SEV2
- **Affected Services**: [e.g., Hotel Bookings / Check-in QR Scans / Lane Map]
- **Error Codes Observed**: [e.g., HL-PAY-001 / HL-SYS-002]
- **Customer Impact**: [e.g., Customers in Bhubaneswar unable to complete UPI payments]
- **Current Status**: Investigating / Mitigating
- **Incident Commander**: @oncall-sre
- **Next Update In**: 20 minutes
```

---

## 4. Developer Standards Guide (One-Page Rulebook)

Every engineer working on HeyLane must adhere to these five non-negotiable rules:

1. **Never Swallow an Exception**:
   - ❌ **Forbidden**: `catch (_) {}` or `catch (e) { console.log(e); }`
   - ✅ **Mandatory**: Re-throw a typed `DomainException(ErrorCode.HL_..., message, status)` or log with `Logger.error()` including `requestId`.
2. **Never Show Stack Traces or SQL to Users**:
   - All errors must pass through `GlobalExceptionFilter` on backend, or `ErrorFallback` on frontend.
   - The user must only ever see a localized, friendly string with a copyable `supportRef`.
3. **Protect User Privacy (DPDP Act 2023)**:
   - Never log raw 10-digit phone numbers, OTPs, passwords, or customer email addresses in stdout or console. Always mask (`******4921`).
4. **Enforce Ledger Invariants**:
   - Points and wallet balances must only be modified inside a transactional write with an audit ledger row. Never run naked `UPDATE table SET balance = balance + X`.
5. **Double-Submit Prevention**:
   - Any UI button that creates a financial transaction, booking, or pass exchange must disable itself and display a loading spinner upon first tap.

