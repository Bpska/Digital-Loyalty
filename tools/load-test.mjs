/**
 * Configurable HTTP load tester with ramp-up, weighted paths, status breakdown,
 * percentile latency histograms (p50/p90/p95/p99/max), and SLO threshold exit codes.
 *
 * Example:
 *   LOAD_BASE_URL=http://127.0.0.1:4000/api/v1 \
 *   LOAD_PATHS="/health/live,/health/ready,/public/hotels/properties" \
 *   LOAD_DURATION_SECONDS=10 LOAD_CONCURRENCY=20 LOAD_RAMP_SECONDS=2 \
 *   node tools/load-test.mjs
 */
const base = (process.env.LOAD_BASE_URL || 'http://127.0.0.1:4000/api/v1').replace(/\/+$/, '');
const token = process.env.LOAD_ACCESS_TOKEN;
const duration = Number(process.env.LOAD_DURATION_SECONDS || 30);
const concurrency = Number(process.env.LOAD_CONCURRENCY || 10);
const rampSeconds = Math.max(0, Number(process.env.LOAD_RAMP_SECONDS || 0));
const p95Limit = Number(process.env.LOAD_P95_MS || 500);
const errorLimit = Number(process.env.LOAD_ERROR_RATE || 0.01);

if (!Number.isInteger(concurrency) || concurrency < 1 || !Number.isFinite(duration) || duration <= 0) {
  throw new Error('Invalid load configuration');
}

const headers = token ? { Authorization: `Bearer ${token}` } : {};
const paths = (process.env.LOAD_PATHS || '/health/live')
  .split(',')
  .map((v) => v.trim())
  .filter(Boolean);

const latencies = [];
const statusCounts = {};
let total = 0;
let errors = 0;
const startedAt = Date.now();
const until = startedAt + duration * 1000;

async function worker(index) {
  if (rampSeconds > 0 && concurrency > 1) {
    const delayMs = Math.round((index / (concurrency - 1)) * rampSeconds * 1000);
    await new Promise((r) => setTimeout(r, delayMs));
  }
  while (Date.now() < until) {
    const path = paths[(total + index) % paths.length];
    const start = performance.now();
    try {
      const response = await fetch(`${base}${path}`, { headers });
      const code = String(response.status);
      statusCounts[code] = (statusCounts[code] || 0) + 1;
      if (!response.ok) errors++;
      await response.arrayBuffer();
    } catch {
      statusCounts.NETWORK_ERROR = (statusCounts.NETWORK_ERROR || 0) + 1;
      errors++;
    }
    latencies.push(performance.now() - start);
    total++;
  }
}

await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));

latencies.sort((a, b) => a - b);
const percentile = (p) =>
  Number((latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * p))] ?? 0).toFixed(2));
const actualDurationSec = Math.max(0.001, (Date.now() - startedAt) / 1000);

const report = {
  base,
  durationSeconds: Number(actualDurationSec.toFixed(2)),
  concurrency,
  rampSeconds,
  paths,
  total,
  errors,
  errorRate: Number((total ? errors / total : 1).toFixed(4)),
  requestsPerSecond: Number((total / actualDurationSec).toFixed(2)),
  statusCounts,
  latencyMs: {
    p50: percentile(0.5),
    p90: percentile(0.9),
    p95: percentile(0.95),
    p99: percentile(0.99),
    max: Number((latencies[latencies.length - 1] ?? 0).toFixed(2)),
  },
  thresholds: { p95Ms: p95Limit, errorRate: errorLimit },
};

console.log(JSON.stringify(report, null, 2));
if (report.latencyMs.p95 > p95Limit || report.errorRate > errorLimit) {
  process.exitCode = 2;
}
