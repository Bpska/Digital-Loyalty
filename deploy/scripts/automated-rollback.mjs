/**
 * Automated post-deploy health verification & automatic rollback orchestrator.
 * Polls /api/v1/health/ready across a soak window after deployment; if consecutive checks fail,
 * automatically triggers rollback (`kubectl rollout undo` or custom ROLLBACK_CMD).
 *
 * Usage:
 *   HEALTH_URL=https://api.heylane.in/api/v1/health/ready \
 *   ROLLBACK_CMD="kubectl rollout undo deployment/heylane-api" \
 *   node deploy/scripts/rollout-with-rollback.mjs
 */
import { execSync } from 'node:child_process';

const healthUrl = process.env.HEALTH_URL || 'http://127.0.0.1:4000/api/v1/health/ready';
const checks = Math.max(1, Number(process.env.VERIFY_CHECKS || 6));
const intervalMs = Math.max(1_000, Number(process.env.VERIFY_INTERVAL_MS || 5_000));
const maxFailures = Math.max(1, Number(process.env.MAX_FAILURES || 2));
const maxLatencyMs = Math.max(100, Number(process.env.MAX_READY_LATENCY_MS || 3_000));
const rollbackCmd = process.env.ROLLBACK_CMD || 'kubectl rollout undo deployment/heylane-api';
const dryRun = process.env.DRY_RUN === 'true';

let failures = 0;

for (let i = 1; i <= checks; i++) {
  const start = performance.now();
  let ok = false;
  let reason = '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), maxLatencyMs);
    const res = await fetch(healthUrl, { signal: controller.signal });
    clearTimeout(timer);
    const elapsed = Math.round(performance.now() - start);
    ok = res.ok && elapsed <= maxLatencyMs;
    reason = ok ? `HTTP ${res.status} (${elapsed}ms)` : `HTTP ${res.status} (${elapsed}ms)`;
  } catch (err) {
    reason = err.message || 'request failed';
  }

  console.log(`[rollout-verify ${i}/${checks}] ${ok ? 'PASS' : 'FAIL'} — ${reason}`);

  if (!ok) {
    failures += 1;
    if (failures >= maxFailures) {
      console.error(`❌ Rollout verification breached threshold (${failures}/${maxFailures} failures). Triggering automatic rollback!`);
      if (dryRun) {
        console.error(`[DRY_RUN] Would execute: ${rollbackCmd}`);
      } else {
        try {
          execSync(rollbackCmd, { stdio: 'inherit' });
          console.log('✅ Automatic rollback command completed.');
        } catch (rbErr) {
          console.error(`❌ Rollback command failed: ${rbErr.message}`);
        }
      }
      process.exit(1);
    }
  }

  if (i < checks) {
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

console.log(`✅ Rollout verified healthy across ${checks} checks.`);
