#!/usr/bin/env node
/**
 * Independent out-of-band health watchdog for HeyLane.
 * Runs outside the main NestJS API and PostgreSQL database so alerts still fire
 * when the API, Master Panel, or main database is unreachable.
 *
 * Usage:
 *   API_HEALTH_URL=http://127.0.0.1:4000/api/v1/health/ready ALERT_WEBHOOK_URL=https://... node apps/api/scripts/external-health-watchdog.mjs
 */
const targetUrl = process.env.API_HEALTH_URL || 'http://127.0.0.1:4000/api/v1/health/ready';
const webhookUrl = process.env.ALERT_WEBHOOK_URL || '';
const timeoutMs = Number(process.env.WATCHDOG_TIMEOUT_MS || 5000);

async function runCheck() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(targetUrl, { signal: controller.signal });
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      await notify(`API health probe returned HTTP ${res.status}`, { statusCode: res.status, latencyMs });
      return { ok: false, statusCode: res.status, latencyMs };
    }
    const body = await res.json().catch(() => ({}));
    if (body?.status && body.status !== 'ok') {
      await notify(`API dependencies degraded: ${JSON.stringify(body.dependencies || {})}`, { latencyMs, body });
      return { ok: false, statusCode: res.status, latencyMs, body };
    }
    console.log(JSON.stringify({ ok: true, targetUrl, statusCode: res.status, latencyMs, checkedAt: new Date().toISOString() }));
    return { ok: true, statusCode: res.status, latencyMs };
  } catch (err) {
    clearTimeout(timer);
    const message = err instanceof Error ? err.message : String(err);
    await notify(`API unreachable from independent watchdog: ${message}`, { targetUrl });
    return { ok: false, error: message };
  }
}

async function notify(title, details) {
  const payload = {
    source: 'HeyLane-External-Watchdog',
    severity: 'CRITICAL',
    title,
    details,
    timestamp: new Date().toISOString(),
  };
  console.error(JSON.stringify(payload));
  if (!webhookUrl) return;
  await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

runCheck().then((r) => {
  if (!r.ok && process.env.WATCHDOG_EXIT_NONZERO === 'true') process.exit(1);
});
