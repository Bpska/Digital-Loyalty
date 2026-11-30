import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  CreditCard,
  Receipt,
  RefreshCw,
  Bot,
  ShieldCheck,
  Activity,
  CheckCircle2,
  CircleAlert,
  Clock,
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
import { apiError } from '../../lib/api';
import { useAuth } from '../../store/authStore';
import { useControl } from '../../store/controlStore';
import { Button } from '../../components/ui/Button';
import { formatCurrency, formatNumber } from '../../lib/utils';
export function DashboardPage() {
  const { user } = useAuth();
  const { overview, error: healthError, refresh } = useControl();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    try {
      const [stats, analytics, businesses, audit] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getAnalytics('6m'),
        adminService.getBusinesses({ page: 1, limit: 5 }),
        adminService.getAuditLogs({ limit: 5 }),
      ]);
      setData({
        stats,
        analytics,
        businesses: businesses.items,
        audit: audit.items,
      });
      setError('');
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
          <Link to="/software-payments" className="master-primary-link"><CreditCard size={18} />Software payments</Link>
          <Button
            variant="secondary"
            icon={RefreshCw}
            isLoading={loading}
            onClick={() => {
              load();
              refresh();
            }}
          >
            Refresh data
          </Button>
          <Link to="/agents" className="master-primary-link">
            <Bot size={18} />
            AI agents
          </Link>
        </div>
      </div>
      {error && (
        <div className="master-error" role="alert">
          {error}
          <button onClick={load}>Try again</button>
        </div>
      )}
      <div className="overview-banner">
        <div>
          <span className="banner-label">
            <span className="connection-dot" />
            MASTER WORKSPACE
          </span>
          <h2>
            Good neighborhoods.
            <br />
            One connected platform.
          </h2>
          <p>
            Manage businesses, people, and the tools that bring HeyLane
            together.
          </p>
          <div className="banner-links">
            <Link to="/businesses">Manage businesses</Link>
            <Link to="/access-control">Review access</Link>
          </div>
        </div>
        <div className="banner-illustration" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit-center">
            <img src="/heylane-mark.svg" alt="" />
          </div>
          <span className="orbit-badge orbit-top">
            <Building2 size={21} />
          </span>
          <span className="orbit-badge orbit-right">
            <Users size={23} />
          </span>
          <span className="orbit-badge orbit-bottom">
            <ShieldCheck size={21} />
          </span>
        </div>
        <span className="banner-date">
          {new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'Asia/Kolkata',
          })}
        </span>
      </div>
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
            {data ? (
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
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>System health</h2>
              <p>Measured by the backend</p>
            </div>
            <Activity size={20} />
          </div>
          <div className="panel-body health-list">
            {Object.entries(overview?.health.dependencies || {}).map(
              ([name, status]) => (
                <div className="health-row" key={name}>
                  <span
                    className={`health-icon ${status.status === 'ok' && !healthError ? 'healthy' : 'pending'}`}
                  >
                    {status.status === 'ok' && !healthError ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <CircleAlert size={18} />
                    )}
                  </span>
                  <div>
                    <strong>
                      {
                        {
                          postgres: 'PostgreSQL',
                          redisCache: 'Redis cache',
                          redisQueue: 'Redis queue',
                        }[name]
                      }
                    </strong>
                    <span>
                      {healthError
                        ? 'Status unavailable'
                        : status.status === 'ok'
                          ? 'Responding normally'
                          : 'Needs attention'}
                    </span>
                  </div>
                  <span className="latency-value">
                    {healthError ? '?' : `${status.latencyMs} ms`}
                  </span>
                </div>
              )
            )}
            {!overview && <p className="body-note">Checking services...</p>}
            <div className="health-summary">
              <ShieldCheck size={18} />
              <span>{overview?.adminCount ?? '?'} active administrators</span>
            </div>
            <div className="health-summary">
              <Bot size={18} />
              <span>
                {overview?.mcp.enabledAgents ?? 0} enabled agent credentials
              </span>
            </div>
            <Link to="/settings" className="text-link">
              View service details
            </Link>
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
                  to={`/businesses?search=${encodeURIComponent(business.name)}`}
                  className="business-row"
                >
                  <span className="business-avatar">{business.name?.[0]}</span>
                  <div>
                    <strong>{business.name}</strong>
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
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Latest activity</h2>
              <p>Recent platform administration events</p>
            </div>
            <Link to="/audit-logs" className="text-link">
              View audit trail
            </Link>
          </div>
          <div className="activity-list">
            {data?.audit.length ? (
              data.audit.map((event) => (
                <div key={event.id} className="activity-row">
                  <span className="activity-icon">
                    <Clock size={16} />
                  </span>
                  <div>
                    <strong>
                      {event.action.replaceAll('_', ' ').toLowerCase()}
                    </strong>
                    <p>{event.target}</p>
                    <span>{new Date(event.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-cell">
                {loading
                  ? 'Loading activity...'
                  : 'No administrative activity yet.'}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
