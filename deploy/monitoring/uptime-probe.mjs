/**
 * Lightweight synthetic uptime probe with optional Slack/Discord/webhook alerting on state transitions.
 * Usage:
 *   API_HEALTH_URL=https://api.heylane.in/api/v1/health/ready \
 *   FRONTEND_URL=https://app.heylane.in \
 *   ALERT_WEBHOOK_URL=https://hooks.slack.com/... \
 *   node deploy/monitoring/uptime-probe.mjs
 */
const targets = [
  { name: 'API Readiness', url: process.env.API_HEALTH_URL || 'http://127.0.0.1:4000/api/v1/health/ready' },
  ...(process.env.FRONTEND_URL ? [{ name: 'Frontend', url: process.env.FRONTEND_URL }] : []),
];
const intervalMs = Math.max(5_000, Number(process.env.PROBE_INTERVAL_MS || 30_000));
const timeoutMs = Math.max(1_000, Number(process.env.PROBE_TIMEOUT_MS || 5_000));
const webhookUrl = process.env.ALERT_WEBHOOK_URL?.trim();
const runOnce = process.env.PROBE_ONCE === 'true';

const previousState = new Map();

async function sendAlert(message) {
  console.error(`[UPTIME ALERT] ${message}`);
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: message }),
    });
  } catch (err) {
    console.error(`[UPTIME ALERT ERROR] Failed to deliver webhook: ${err.message}`);
  }
}

async function checkTarget(target) {
  const start = performance.now();
  let ok = false;
  let status = 0;
  let detail = '';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(target.url, { signal: controller.signal });
    clearTimeout(timer);
    status = res.status;
    ok = res.ok;
    if (!ok) detail = `HTTP ${status}`;
  } catch (err) {
    detail = err.message || 'unreachable';
  }
  const latencyMs = Math.round(performance.now() - start);
  const prev = previousState.get(target.name);
  previousState.set(target.name, ok);

  console.log(JSON.stringify({ ts: new Date().toISOString(), target: target.name, ok, status, latencyMs, detail }));
  if (!ok && prev !== false) {
    await sendAlert(`DOWN: ${target.name} (${target.url}) failed — ${detail}`);
  } else if (ok && prev === false) {
    await sendAlert(`RECOVERED: ${target.name} (${target.url}) is healthy again (${latencyMs}ms)`);
  }
  return ok;
}

async function cycle() {
  const results = await Promise.all(targets.map(checkTarget));
  if (runOnce && results.some((ok) => !ok)) {
    process.exitCode = 1;
  }
}

await cycle();
if (!runOnce) {
  setInterval(() => void cycle(), intervalMs);
}
