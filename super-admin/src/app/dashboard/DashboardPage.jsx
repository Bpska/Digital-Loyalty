import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  CreditCard,
  Receipt,
  RefreshCw,
  Bot,
  Activity,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { adminService } from '../../services/adminService';
import { api, apiError } from '../../lib/api';
import { useAuth } from '../../store/authStore';
import { Button } from '../../components/ui/Button';
import { formatCurrency, formatNumber } from '../../lib/utils';
export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    try {
      const [statsRes, analyticsRes, businessesRes, healthRes, privacyRes] = await Promise.allSettled([
        hasPermission('overview:read') ? adminService.getDashboardStats() : Promise.resolve(null),
        hasPermission('analytics:read') ? adminService.getAnalytics('6m') : Promise.resolve(null),
        hasPermission('businesses:read') ? adminService.getBusinesses({ page: 1, limit: 5 }) : Promise.resolve({ items: [] }),
        hasPermission('health:read') ? api.get('/admin/system-health/overview').then((r) => r.data?.data ?? r.data) : Promise.resolve(null),
        hasPermission('privacy:read') ? api.get('/admin/privacy/overview').then((r) => r.data?.data ?? r.data) : Promise.resolve(null),
      ]);
      const stats = statsRes.status === 'fulfilled' ? statsRes.value : null;
      const analytics = analyticsRes.status === 'fulfilled' ? analyticsRes.value : null;
      const businesses = businessesRes.status === 'fulfilled' ? businessesRes.value : { items: [] };
      const healthOverview = healthRes.status === 'fulfilled' ? healthRes.value : null;
      const privacyOverview = privacyRes.status === 'fulfilled' ? privacyRes.value : null;

      setData({
        stats,
        analytics,
        businesses: businesses?.items || [],
        healthOverview,
        privacyOverview,
      });
      const firstRejected = [statsRes, businessesRes].find((r) => r.status === 'rejected');
      setError(firstRejected ? apiError(firstRejected.reason) : '');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const stats = data?.stats;
  const metrics = [
    {
      title: 'Businesses',
      value: stats?.totalBusinesses,
      detail: `${stats?.activeBusinesses || 0} active businesses`,
      icon: Building2,
      tone: 'green',
    },
    {
      title: 'Platform accounts',
      value: stats?.totalCustomers,
      detail: `${stats?.activeCustomers || 0} active accounts`,
      icon: Users,
      tone: 'blue',
    },
    {
      title: 'Recorded sales',
      value: stats?.totalRevenue,
      detail: 'Finalized invoices across businesses',
      icon: Receipt,
      currency: true,
      tone: 'gold',
    },
    {
      title: 'Active subscriptions',
      value: stats?.activeSubscriptions,
      detail: 'Current paid platform plans',
      icon: CreditCard,
      tone: 'plum',
    },
  ];
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PLATFORM OVERVIEW</span>
          <h1>
            A clear view of HeyLane<span className="title-dot">.</span>
          </h1>
          <p>
            Welcome back, {user?.name?.split(' ')[0] || 'administrator'}. Here
            is where your platform stands.
          </p>
        </div>
        <div className="heading-actions">
          {hasPermission('billing:read') && (
            <Link to="/software-payments" className="master-primary-link"><CreditCard size={18} />Software payments</Link>
          )}
          <Button
            variant="secondary"
            icon={RefreshCw}
            isLoading={loading}
            onClick={() => {
              load();
            }}
          >
            Refresh data
          </Button>
          {hasPermission('agents:manage') && (
            <Link to="/agents" className="master-primary-link">
              <Bot size={18} />
              AI agents
            </Link>
          )}
        </div>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error}
          <button onClick={load}>Try again</button>
        </div>
      )}
      {(hasPermission('health:read') || hasPermission('privacy:read')) && (
        <section className="panel p-4 space-y-2 border-l-4 border-l-amber-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Critical Alerts &amp; Immediate Attention</h2>
            <span className="text-xs text-slate-500">Priority items</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {hasPermission('health:read') && (
              <Link to="/system-health" className="rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-emerald-500">
                <strong className="block text-slate-900">Open System Incidents: {data?.healthOverview?.incidents?.open ?? 0}</strong>
                <span className="text-slate-500">View infrastructure, DB &amp; backup alerts</span>
              </Link>
            )}
            {hasPermission('privacy:read') && (
              <Link to="/privacy-compliance" className="rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-emerald-500">
                <strong className="block text-slate-900">
                  Compliance Incidents: {(data?.privacyOverview?.stats?.openCertInIncidents ?? 0) + (data?.privacyOverview?.stats?.openDpdpIncidents ?? 0)}
                </strong>
                <span className="text-slate-500">CERT-In (6h) &amp; DPDP (72h) breach queue</span>
              </Link>
            )}
            {hasPermission('privacy:read') && (
              <Link to="/privacy-compliance" className="rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-emerald-500">
                <strong className="block text-slate-900">Open DSAR / Grievances: {data?.privacyOverview?.stats?.openPrivacyRequests ?? 0}</strong>
                <span className="text-slate-500">Customer access, erasure &amp; grievance requests</span>
              </Link>
            )}
          </div>
        </section>
      )}
      <div className="metrics-grid">
        {metrics.map((metric) => (
          <section className="metric-card" key={metric.title}>
            <div className="metric-heading">
              <span>{metric.title}</span>
              <span className={`metric-icon ${metric.tone}`}>
                <metric.icon size={19} />
              </span>
            </div>
            <strong>
              {metric.value === undefined ? (
                <span className="metric-placeholder">?</span>
              ) : metric.currency ? (
                formatCurrency(metric.value)
              ) : (
                formatNumber(metric.value)
              )}
            </strong>
            <p>{metric.detail}</p>
          </section>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h2>Platform sales</h2>
              <p>Recorded invoice value over the last six months</p>
            </div>
            <span className="subtle-label">INR</span>
          </div>
          <div className="chart-container">
            {data?.analytics?.growthData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.analytics.growthData}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#007F5F" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#007F5F" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 5"
                    vertical={false}
                    stroke="#e9eeea"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#7a8b81', fontSize: 13 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#7a8b81', fontSize: 12 }}
                    tickFormatter={(value) =>
                      value >= 1000 ? `${Math.round(value / 1000)}k` : value
                    }
                    width={45}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      'Invoice value',
                    ]}
                    contentStyle={{
                      borderRadius: 14,
                      border: '1px solid #e5ebe6',
                      fontSize: 14,
                    }}
                  />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="revenue"
                    stroke="#007F5F"
                    strokeWidth={3}
                    fill="url(#salesFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-cell">
                <Activity size={26} />
                <span>
                  {loading
                    ? 'Loading platform sales...'
                    : 'Sales data is unavailable.'}
                </span>
              </div>
            )}
          </div>
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recently joined businesses</h2>
              <p>The latest additions to your neighborhood</p>
            </div>
            <Link to="/businesses" className="text-link">
              View all
            </Link>
          </div>
          <div className="business-list">
            {data?.businesses.length ? (
              data.businesses.map((business) => (
                <Link
                  key={business.id}
                  to={`/businesses?search=${encodeURIComponent(business.businessCode || business.name)}`}
                  className="business-row"
                >
                  <span className="business-avatar">{business.name?.[0]}</span>
                  <div>
                    <strong>
                      {business.businessCode ? `${business.businessCode} | ${business.name}` : business.name}
                    </strong>
                    <span>{business.category || 'Business'}</span>
                  </div>
                  <span
                    className={`status-label ${business.status === 'ACTIVE' ? 'green' : 'neutral'}`}
                  >
                    {business.status.toLowerCase()}
                  </span>
                </Link>
              ))
            ) : (
              <div className="empty-cell">
                {loading ? 'Loading businesses...' : 'No businesses yet.'}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
