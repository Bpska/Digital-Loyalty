import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  HeartPulse,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Server,
  Clock,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../store/authStore';
import { apiError } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

const STATUS_STYLE = {
  Healthy: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  HEALTHY: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  SUCCESS: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  CONFIGURED: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  Degraded: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  DEGRADED: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  ACKNOWLEDGED: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  Down: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  DOWN: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  FAILED: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  OPEN: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  CRITICAL: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  HIGH: { bg: '#fff1f2', text: '#be123c', border: '#fecdd3' },
  MEDIUM: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  Unknown: { bg: '#f4f6f4', text: '#5b6c61', border: '#dce4dd' },
  UNKNOWN: { bg: '#f4f6f4', text: '#5b6c61', border: '#dce4dd' },
  UNCONFIGURED: { bg: '#f4f6f4', text: '#5b6c61', border: '#dce4dd' },
  RESOLVED: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
};

const Pill = ({ value }) => {
  const st = STATUS_STYLE[value] || STATUS_STYLE.Unknown;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 9px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
        backgroundColor: st.bg,
        color: st.text,
        border: `1px solid ${st.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      {value || 'Unknown'}
    </span>
  );
};

function fmtBytes(bytes) {
  if (bytes === null || bytes === undefined) return 'Unavailable';
  const n = Number(bytes);
  if (!Number.isFinite(n)) return 'Unavailable';
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

function fmtDate(iso) {
  if (!iso) return 'Not yet collected';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? 'Not yet collected' : d.toLocaleString();
}

function fmtSeconds(sec) {
  if (sec === null || sec === undefined) return 'Unverified';
  const s = Math.max(0, Math.round(Number(sec)));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

export const SystemHealthPage = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('health:manage');

  const [env, setEnv] = useState('development');
  const [range, setRange] = useState('1h');
  const [tab, setTab] = useState('infrastructure');

  const [overview, setOverview] = useState(null);
  const [infra, setInfra] = useState(null);
  const [apis, setApis] = useState(null);
  const [db, setDb] = useState(null);
  const [backups, setBackups] = useState(null);
  const [security, setSecurity] = useState(null);
  const [incidents, setIncidents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadOverviewAndTab = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const ov = await adminService.getSystemHealthOverview({ environment: env, range });
      setOverview(ov);
      if (ov?.environment && env === 'development' && ov.environment !== env) {
        setEnv(ov.environment);
      }

      if (tab === 'infrastructure') {
        setInfra(await adminService.getSystemHealthInfra({ environment: env }));
      } else if (tab === 'apis') {
        setApis(await adminService.getSystemHealthApis({ environment: env, range }));
      } else if (tab === 'database') {
        setDb(await adminService.getSystemHealthDatabase({ environment: env }));
      } else if (tab === 'backups') {
        setBackups(await adminService.getSystemHealthBackups({ environment: env }));
      } else if (tab === 'security') {
        setSecurity(await adminService.getSystemHealthSecurity({ environment: env }));
      } else if (tab === 'incidents') {
        setIncidents(await adminService.getSystemHealthIncidents({ environment: env }));
      }
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, [env, range, tab]);

  useEffect(() => {
    loadOverviewAndTab();
  }, [loadOverviewAndTab]);

  const runAction = async (label, fn) => {
    setActionBusy(label);
    setNotice('');
    setError('');
    try {
      await fn();
      setNotice(`${label} completed.`);
      await loadOverviewAndTab();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setActionBusy('');
    }
  };

  const handleIncidentAction = async (id, nextStatus) => {
    const note = nextStatus === 'RESOLVED' ? window.prompt('Resolution note (required for audit log):', 'Mitigated and verified') : 'Acknowledged by staff';
    if (nextStatus === 'RESOLVED' && !note) return;
    await runAction(`Incident ${nextStatus.toLowerCase()}`, () =>
      adminService.updateSystemIncident(id, { status: nextStatus, note: note || undefined }),
    );
  };

  const tabs = [
    { id: 'infrastructure', label: 'Infrastructure', icon: Server },
    { id: 'apis', label: 'APIs & Releases', icon: Activity },
    { id: 'database', label: 'Database', icon: Database },
    { id: 'backups', label: 'Backups & Recovery', icon: HardDrive },
    { id: 'security', label: 'Security', icon: ShieldAlert },
    { id: 'incidents', label: `Incidents (${overview?.activeIncidentsCount ?? 0})`, icon: AlertTriangle },
  ];

  const selectStyle = {
    padding: '7px 10px',
    fontSize: '12px',
    fontWeight: 600,
    color: '#203b30',
    backgroundColor: '#ffffff',
    border: '1px solid #d5e1d7',
    borderRadius: '8px',
  };

  return (
    <div className="space-y-5" style={{ fontFamily: 'Geist, system-ui, sans-serif', color: '#203b30' }}>
      <div className="page-heading">
        <div>
          <span className="eyebrow">OBSERVABILITY &amp; RECOVERY</span>
          <h1>
            System Health<span className="title-dot">.</span>
          </h1>
          <p>
            Real-time infrastructure, per-route API telemetry, PostgreSQL health, isolated restore verification, security signals, and incident response.
          </p>
        </div>

        <div className="heading-actions flex-wrap">
          <select value={env} onChange={(e) => setEnv(e.target.value)} style={selectStyle} aria-label="Environment">
            <option value="development">development</option>
            <option value="staging">staging</option>
            <option value="production">production</option>
          </select>
          <select value={range} onChange={(e) => setRange(e.target.value)} style={selectStyle} aria-label="Time range">
            <option value="15m">Last 15m</option>
            <option value="1h">Last 1h</option>
            <option value="6h">Last 6h</option>
            <option value="24h">Last 24h</option>
            <option value="7d">Last 7d</option>
          </select>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadOverviewAndTab}>
            Refresh
          </Button>
          {canManage && (
            <Button
              variant="primary"
              size="sm"
              icon={Play}
              disabled={Boolean(actionBusy)}
              onClick={() => runAction('Telemetry collection', () => adminService.collectSystemHealth())}
            >
              {actionBusy === 'Telemetry collection' ? 'Collecting...' : 'Collect Now'}
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <div
          style={{
            borderRadius: '11px',
            border: '1px solid #a7f3d0',
            backgroundColor: '#ecfdf5',
            color: '#065f46',
            padding: '10px 14px',
            fontSize: '13px',
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            borderRadius: '11px',
            border: '1px solid #fecdd3',
            backgroundColor: '#fff1f2',
            color: '#9f1239',
            padding: '10px 14px',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* Overall Status Summary */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4">
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#5a7263' }}>OVERALL STATUS</div>
              <div className="flex items-center justify-between mt-2">
                <span style={{ fontSize: '22px', fontWeight: 700, color: '#103f31' }}>
                  {overview.overallStatus}
                </span>
                <Pill value={overview.overallStatus} />
              </div>
              <div style={{ fontSize: '11px', color: '#7b8e82', marginTop: '6px' }}>
                Release: <strong style={{ color: '#203b30' }}>{overview.currentReleaseVersion}</strong>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#5a7263' }}>ACTIVE INCIDENTS</div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#103f31', marginTop: '6px' }}>
                {overview.activeIncidentsCount}
              </div>
              <div style={{ fontSize: '11px', color: '#7b8e82', marginTop: '6px' }}>
                Affected: {overview.affectedPanels?.length ? overview.affectedPanels.join(', ') : 'None'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#5a7263' }}>LIVE TRAFFIC (EX-PROBES)</div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#007f5f', marginTop: '6px' }}>
                {overview.traffic?.averageRps?.backendRps ?? 0} req/s
              </div>
              <div style={{ fontSize: '11px', color: '#7b8e82', marginTop: '6px' }}>
                1s: {overview.traffic?.lastCompleteSecond?.backendRequests ?? 0} · 60s: {overview.traffic?.lastCompleteMinute?.backendRequests ?? 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#5a7263' }}>LAST REFRESH</div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#103f31', marginTop: '8px' }}>
                {fmtDate(overview.lastRefreshedAt)}
              </div>
              <div style={{ fontSize: '11px', color: '#7b8e82', marginTop: '6px' }}>
                5xx Error Rate: <strong>{overview.errorRatePercent}%</strong>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Component Health Strip */}
      {overview?.components && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {overview.components.map((c) => (
            <Card key={c.name}>
              <CardContent className="p-3.5">
                <div className="flex items-center justify-between">
                  <strong style={{ fontSize: '13px', color: '#103f31' }}>{c.name}</strong>
                  <Pill value={c.status} />
                </div>
                <div style={{ fontSize: '11px', color: '#5a7263', marginTop: '6px' }}>
                  Source: {c.source} · {c.resolution}
                </div>
                <div style={{ fontSize: '11px', color: c.stale ? '#b45309' : '#7b8e82', marginTop: '2px' }}>
                  {c.stale ? 'STALE TELEMETRY · ' : ''}
                  {fmtDate(c.lastCollectedAt)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Drill-down Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          padding: '6px',
          borderRadius: '12px',
          backgroundColor: '#eaf1eb',
          border: '1px solid #d5e1d7',
        }}
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 13px',
                borderRadius: '8px',
                border: 0,
                fontSize: '12.5px',
                fontWeight: 600,
                backgroundColor: active ? '#103f31' : 'transparent',
                color: active ? '#ffffff' : '#355444',
              }}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {loading && !overview ? (
        <Card>
          <CardContent className="p-8 text-center text-sm" style={{ color: '#7b8e82' }}>
            Loading system health telemetry...
          </CardContent>
        </Card>
      ) : tab === 'infrastructure' ? (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <strong style={{ fontSize: '15px', color: '#103f31' }}>Host &amp; Container Resources</strong>
                  <div style={{ fontSize: '12px', color: '#5a7263' }}>
                    Source: {infra?.source} · Resolution: {infra?.resolution} · Last collected: {fmtDate(infra?.lastCollectedAt)}
                  </div>
                </div>
                {infra?.stale && <Pill value="Degraded" />}
              </div>

              {infra?.latest ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                      <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>CPU UTILIZATION</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: '#103f31' }}>
                        {infra.latest.cpuPercent}%
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                      <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>MEMORY USED / TOTAL</div>
                      <div style={{ fontSize: '16px', fontWeight: 700, color: '#103f31' }}>
                        {fmtBytes(infra.latest.memoryUsedBytes)} / {fmtBytes(infra.latest.memoryTotalBytes)}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                      <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>DISK USED / TOTAL</div>
                      <div style={{ fontSize: '16px', fontWeight: 700, color: '#103f31' }}>
                        {fmtBytes(infra.latest.diskUsedBytes)} / {fmtBytes(infra.latest.diskTotalBytes)}
                      </div>
                      <div style={{ fontSize: '11px', color: '#5a7263' }}>
                        Est. time to 95% capacity:{' '}
                        {infra.estimatedHoursToDiskCapacity ? `${infra.estimatedHoursToDiskCapacity}h` : 'Insufficient growth data'}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                      <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>INSTANCE UPTIME</div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#103f31' }}>
                        {fmtSeconds(infra.latest.uptimeSeconds)}
                      </div>
                      <div style={{ fontSize: '11px', color: '#5a7263' }}>
                        Host: {infra.latest.instanceId} · Restarts: {infra.latest.restarts}
                      </div>
                    </div>
                  </div>

                  <div>
                    <strong style={{ fontSize: '13px', color: '#103f31' }}>Dependency Health (Cache, Queues, Workers, Storage &amp; External)</strong>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
                      {Object.values(infra.latest.dependencies || {}).map((dep) => (
                        <div key={dep.name} className="p-3 rounded-lg border border-[#e4ebe4] bg-white">
                          <div className="flex items-center justify-between">
                            <span style={{ fontWeight: 600, fontSize: '13px' }}>{dep.name}</span>
                            <Pill value={dep.status} />
                          </div>
                          <div style={{ fontSize: '11.5px', color: '#5a7263', marginTop: '6px' }}>
                            {dep.latencyMs !== undefined ? `Latency: ${dep.latencyMs}ms · ` : ''}
                            {dep.usedMemoryBytes !== undefined ? `Mem: ${fmtBytes(dep.usedMemoryBytes)} · ` : ''}
                            {dep.backlog !== undefined ? `Backlog: ${dep.backlog} · Oldest: ${dep.oldestJobAgeSeconds}s` : ''}
                            {dep.path ? `Path: ${dep.path}` : ''}
                            {dep.configured === false ? 'Not configured in this environment' : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-6 text-sm" style={{ color: '#7b8e82' }}>
                  No infrastructure snapshot collected yet. Click &quot;Collect Now&quot; to sample host &amp; Redis metrics.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : tab === 'apis' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              {
                title: 'Last Complete 1s Bucket',
                val: `${apis?.traffic?.lastCompleteSecond?.backendRequests ?? 0} req`,
                sub: `Edge: ${apis?.traffic?.lastCompleteSecond?.edgeRequests ?? 'N/A'} · ${apis?.traffic?.lastCompleteSecond?.source || ''}`,
              },
              {
                title: 'Last Complete 60s Window',
                val: `${apis?.traffic?.lastCompleteMinute?.backendRequests ?? 0} req`,
                sub: `Edge: ${apis?.traffic?.lastCompleteMinute?.edgeRequests ?? 'N/A'} · ${apis?.traffic?.lastCompleteMinute?.source || ''}`,
              },
              {
                title: `Average RPS (${range} window)`,
                val: `${apis?.traffic?.averageRps?.backendRps ?? 0} req/s`,
                sub: `Total: ${apis?.traffic?.averageRps?.totalRequests ?? 0} req (excludes /health probes)`,
              },
            ].map((m) => (
              <Card key={m.title}>
                <CardContent className="p-4">
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#5a7263' }}>{m.title}</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>{m.val}</div>
                  <div style={{ fontSize: '11px', color: '#7b8e82', marginTop: '4px' }}>{m.sub}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {apis?.regressions?.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <strong style={{ fontSize: '14px', color: '#be123c' }}>
                  Post-Release Regressions ({apis.currentReleaseVersion} vs {apis.previousReleaseVersion})
                </strong>
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#e4ebe4] text-[#5a7263]">
                        <th className="py-2">Route</th>
                        <th className="py-2">Started Failing</th>
                        <th className="py-2">Failures / Sample</th>
                        <th className="py-2">Error Rate vs Baseline</th>
                        <th className="py-2">p95 vs Baseline</th>
                      </tr>
                    </thead>
                    <tbody>
                      {apis.regressions.map((r) => (
                        <tr key={r.route} className="border-b border-[#edf2ed]">
                          <td className="py-2 font-mono font-semibold">{r.route}</td>
                          <td className="py-2">{fmtDate(r.startedFailingAt)}</td>
                          <td className="py-2">
                            {r.failureVolume} / {r.sampleSize}
                          </td>
                          <td className="py-2 text-[#be123c] font-semibold">
                            {r.currentErrorRatePercent}% (was {r.baselineErrorRatePercent}%)
                          </td>
                          <td className="py-2">
                            {r.currentP95Ms}ms (was {r.baselineP95Ms}ms)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong style={{ fontSize: '14px', color: '#103f31' }}>
                    API Route Metrics &amp; Inventory ({apis?.routeInventoryCount ?? 0} registered routes)
                  </strong>
                  <div style={{ fontSize: '11.5px', color: '#5a7263' }}>
                    Normalized route templates only (no user IDs/raw URLs). Zero real-user traffic is shown as 0, distinct from probe checks.
                  </div>
                </div>
                {canManage && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => runAction('Synthetic probes', () => adminService.runSystemHealthProbes())}
                  >
                    Run Synthetic Probes
                  </Button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e4ebe4] bg-[#f4f8f4] text-[#5a7263]">
                      <th className="py-2 px-3">Method &amp; Route</th>
                      <th className="py-2 px-3">Requests</th>
                      <th className="py-2 px-3">2xx</th>
                      <th className="py-2 px-3">Exp 4xx</th>
                      <th className="py-2 px-3">Auth 401/403</th>
                      <th className="py-2 px-3">429</th>
                      <th className="py-2 px-3">5xx / Timeout</th>
                      <th className="py-2 px-3">p50 / p95 / p99</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(apis?.routes || []).length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-6 text-center text-[#7b8e82]">
                          0 non-health API requests recorded in this window.
                        </td>
                      </tr>
                    ) : (
                      apis.routes.map((r) => (
                        <tr key={`${r.method}-${r.routeTemplate}`} className="border-b border-[#edf2ed]">
                          <td className="py-2 px-3 font-mono font-semibold text-[#103f31]">
                            {r.method} {r.routeTemplate}
                          </td>
                          <td className="py-2 px-3">{r.requests}</td>
                          <td className="py-2 px-3">{r.status2xx}</td>
                          <td className="py-2 px-3">{r.status4xxExpected}</td>
                          <td className="py-2 px-3">{r.status4xxAuth}</td>
                          <td className="py-2 px-3">{r.status429}</td>
                          <td className="py-2 px-3 text-[#be123c] font-semibold">
                            {r.status5xx} / {r.timeouts}
                          </td>
                          <td className="py-2 px-3">
                            {r.p50Max}ms / {r.p95Max}ms / {r.p99Max}ms
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {apis?.syntheticProbes?.length > 0 && (
                <div className="pt-3 border-t border-[#e4ebe4]">
                  <strong style={{ fontSize: '12.5px', color: '#103f31' }}>Latest Synthetic Uptime Probes</strong>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
                    {apis.syntheticProbes.slice(0, 6).map((p) => (
                      <div key={p.id} className="p-2.5 rounded-lg border border-[#e4ebe4] text-xs">
                        <div className="flex justify-between items-center">
                          <strong>{p.probeName}</strong>
                          <Pill value={p.status} />
                        </div>
                        <div className="text-[#5a7263] mt-1">
                          {p.latencyMs}ms · HTTP {p.statusCode ?? '—'} · {fmtDate(p.checkedAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : tab === 'database' ? (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div>
              <strong style={{ fontSize: '15px', color: '#103f31' }}>PostgreSQL Database Health</strong>
              <div style={{ fontSize: '12px', color: '#5a7263' }}>
                Source: {db?.source} · Last collected: {fmtDate(db?.lastCollectedAt)}
              </div>
            </div>
            {db?.latest ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                  <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>CONNECTIVITY &amp; LATENCY</div>
                  <div className="flex items-center justify-between mt-1">
                    <strong style={{ fontSize: '18px', color: '#103f31' }}>{db.latest.latencyMs} ms</strong>
                    <Pill value={db.latest.status} />
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                  <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>CONNECTION POOL</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                    Active: {db.latest.poolActive} · Idle: {db.latest.poolIdle} · Waiting: {db.latest.poolWaiting}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                  <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>LOCKS &amp; DEADLOCKS</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                    Waiting: {db.latest.locksWaiting} · Deadlocks: {db.latest.deadlocks}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                  <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>STORAGE &amp; REPLICATION</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                    Size: {fmtBytes(db.latest.dbSizeBytes)}
                  </div>
                  <div style={{ fontSize: '11px', color: '#5a7263' }}>
                    {db.latest.details?.replicationNote || 'Primary'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-[#7b8e82]">No database health snapshot yet.</div>
            )}
          </CardContent>
        </Card>
      ) : tab === 'backups' ? (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong style={{ fontSize: '15px', color: '#103f31' }}>Backups &amp; Isolated Restore Verification</strong>
                <div style={{ fontSize: '12px', color: '#5a7263' }}>
                  Policy: {backups?.policy?.name} · Retention: {backups?.policy?.retentionDays} days · Target RPO:{' '}
                  {fmtSeconds(backups?.policy?.targetRpoSeconds)} · Target RTO: {fmtSeconds(backups?.policy?.targetRtoSeconds)}
                </div>
              </div>
              {canManage && (
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={Boolean(actionBusy)}
                    onClick={() => runAction('Backup', () => adminService.runSystemBackup(env))}
                  >
                    {actionBusy === 'Backup' ? 'Running Backup...' : 'Run Backup'}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={Boolean(actionBusy)}
                    onClick={() => runAction('Isolated restore drill', () => adminService.runSystemRestoreDrill(env))}
                  >
                    {actionBusy === 'Isolated restore drill' ? 'Verifying Restore...' : 'Run Isolated Restore Drill'}
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>LAST SUCCESSFUL BACKUP</div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                  {fmtDate(backups?.lastSuccessfulBackup?.finishedAt)}
                </div>
                <div style={{ fontSize: '11px', color: '#5a7263' }}>
                  Age: {fmtSeconds(backups?.backupAgeSeconds)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>LAST VALIDATED RESTORE</div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#103f31', marginTop: '4px' }}>
                  {fmtDate(backups?.lastValidatedRestore?.finishedAt)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>MEASURED RPO</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#007f5f', marginTop: '4px' }}>
                  {fmtSeconds(backups?.measuredRpoSeconds)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#f4f8f2] border border-[#dce8db]">
                <div style={{ fontSize: '11px', color: '#5a7263', fontWeight: 600 }}>MEASURED RTO</div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#007f5f', marginTop: '4px' }}>
                  {fmtSeconds(backups?.measuredRtoSeconds)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e4ebe4] bg-[#f4f8f4] text-[#5a7263]">
                    <th className="py-2 px-3">Kind</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">RPO / RTO</th>
                    <th className="py-2 px-3">Schema &amp; Invariants</th>
                    <th className="py-2 px-3">Size / Target</th>
                    <th className="py-2 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {(backups?.runs || []).map((r) => (
                    <tr key={r.id} className="border-b border-[#edf2ed]">
                      <td className="py-2 px-3 font-semibold">{r.kind}</td>
                      <td className="py-2 px-3"><Pill value={r.status} /></td>
                      <td className="py-2 px-3">
                        {fmtSeconds(r.rpoSeconds)} / {fmtSeconds(r.rtoSeconds)}
                      </td>
                      <td className="py-2 px-3">
                        {r.kind === 'RESTORE_DRILL'
                          ? `Migrations: ${r.migrationsCount ?? 0} · Schema: ${r.schemaValid ? 'OK' : 'FAIL'} · Invariants: ${r.invariantsPassed ? 'OK' : 'FAIL'}`
                          : r.details?.method || 'Snapshot'}
                      </td>
                      <td className="py-2 px-3 font-mono">{r.sizeBytes ? fmtBytes(r.sizeBytes) : r.backupLocation || '—'}</td>
                      <td className="py-2 px-3">{fmtDate(r.finishedAt || r.startedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : tab === 'security' ? (
        <Card>
          <CardContent className="p-5 space-y-4">
            <strong style={{ fontSize: '15px', color: '#103f31' }}>Security Signal Coverage &amp; Findings</strong>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              {(security?.signalCoverage || []).map((s) => (
                <div key={s.source} className="p-3 rounded-lg border border-[#e4ebe4] flex items-center justify-between text-xs">
                  <span className="font-semibold">{s.source}</span>
                  <Pill value={s.status} />
                </div>
              ))}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e4ebe4] bg-[#f4f8f4] text-[#5a7263]">
                    <th className="py-2 px-3">Severity</th>
                    <th className="py-2 px-3">Finding</th>
                    <th className="py-2 px-3">Service</th>
                    <th className="py-2 px-3">Source</th>
                    <th className="py-2 px-3">Count</th>
                    <th className="py-2 px-3">Last Seen</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(security?.findings || []).map((f) => (
                    <tr key={f.id} className="border-b border-[#edf2ed]">
                      <td className="py-2 px-3"><Pill value={f.severity} /></td>
                      <td className="py-2 px-3 font-semibold">{f.title}</td>
                      <td className="py-2 px-3">{f.service}</td>
                      <td className="py-2 px-3">{f.source}</td>
                      <td className="py-2 px-3">{f.count}</td>
                      <td className="py-2 px-3">{fmtDate(f.lastSeenAt)}</td>
                      <td className="py-2 px-3"><Pill value={f.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5 space-y-3">
            <strong style={{ fontSize: '15px', color: '#103f31' }}>System Incidents &amp; Alerts</strong>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e4ebe4] bg-[#f4f8f4] text-[#5a7263]">
                    <th className="py-2 px-3">Severity</th>
                    <th className="py-2 px-3">Incident</th>
                    <th className="py-2 px-3">Service / Panels</th>
                    <th className="py-2 px-3">Occurrences</th>
                    <th className="py-2 px-3">Last Seen</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incidents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#7b8e82]">
                        No active or historical incidents recorded.
                      </td>
                    </tr>
                  ) : (
                    incidents.map((inc) => (
                      <tr key={inc.id} className="border-b border-[#edf2ed]">
                        <td className="py-2 px-3"><Pill value={inc.severity} /></td>
                        <td className="py-2 px-3 font-semibold">{inc.title}</td>
                        <td className="py-2 px-3">
                          {inc.affectedService} ({(inc.affectedPanels || []).join(', ')})
                        </td>
                        <td className="py-2 px-3">{inc.occurrences}</td>
                        <td className="py-2 px-3">{fmtDate(inc.lastSeenAt)}</td>
                        <td className="py-2 px-3"><Pill value={inc.status} /></td>
                        <td className="py-2 px-3 text-right">
                          {canManage && inc.status !== 'RESOLVED' && (
                            <div className="inline-flex gap-1.5">
                              {inc.status === 'OPEN' && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleIncidentAction(inc.id, 'ACKNOWLEDGED')}
                                >
                                  Acknowledge
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handleIncidentAction(inc.id, 'RESOLVED')}
                              >
                                Resolve
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
