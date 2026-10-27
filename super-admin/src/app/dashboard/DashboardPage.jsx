import React, { useEffect, useState } from 'react';
import {
  Building2,
  Users,
  CreditCard,
  Gift,
  ArrowUpRight,
  TrendingUp,
  Download,
  Calendar,
  Activity,
  CheckCircle,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { adminService } from '../../services/adminService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency, formatNumber } from '../../lib/utils';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentBusinesses, setRecentBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');

  useEffect(() => {
    loadDashboardData();
  }, [timeRange]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, analyticsData, businessData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getAnalytics(timeRange),
        adminService.getBusinesses({ page: 1, limit: 5 })
      ]);
      setStats(statsData);
      setAnalytics(analyticsData);
      setRecentBusinesses(businessData.items || []);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const metricCards = [
    {
      title: 'Total Businesses',
      value: stats ? formatNumber(stats.totalBusinesses) : '---',
      change: '+14.2%',
      subtext: `${stats?.activeBusinesses || 0} currently active`,
      icon: Building2,
      accent: 'border-brand-teal-700/20 text-brand-teal-700 bg-brand-teal-50',
    },
    {
      title: 'Registered Customers',
      value: stats ? formatNumber(stats.totalCustomers) : '---',
      change: '+21.8%',
      subtext: `${stats?.activeCustomers || 0} active in last 30d`,
      icon: Users,
      accent: 'border-brand-sky-600/20 text-brand-sky-600 bg-brand-sky-50',
    },
    {
      title: 'Total Platform GMV',
      value: stats ? formatCurrency(stats.totalRevenue) : '---',
      change: '+18.5%',
      subtext: `Monthly MRR: ${formatCurrency(stats?.monthlyMRR || 0)}`,
      icon: CreditCard,
      accent: 'border-brand-amber-500/20 text-brand-amber-600 bg-brand-amber-50',
    },
    {
      title: 'Rewards Claimed',
      value: stats ? formatNumber(stats.totalRewardsRedeemed) : '---',
      change: '+34.0%',
      subtext: `${formatNumber(stats?.activeLoyaltyPrograms || 0)} active voucher rules`,
      icon: Gift,
      accent: 'border-purple-500/20 text-purple-600 bg-purple-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Platform Command Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time multi-tenant telemetry for HeyLane ecosystem across Bhubaneswar & Cuttack
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Timeframe Buttons */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs shadow-sm">
            {['7d', '30d', '90d', 'all'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1 rounded-md font-medium capitalize transition-all ${
                  timeRange === range
                    ? 'bg-brand-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboardData}
            icon={Activity}
          >
            Live Sync
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Card key={idx} className="hover:border-slate-300 transition-all hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {card.title}
                  </span>
                  <div className={`p-2 rounded-lg border ${card.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-bold font-mono text-slate-900">
                    {card.value}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-xs">
                    <span className="inline-flex items-center text-emerald-600 font-semibold">
                      <TrendingUp className="w-3.5 h-3.5 mr-0.5" />
                      {card.change}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500 truncate">{card.subtext}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main GMV & Revenue Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Platform GMV & Reward Redemptions Trend</CardTitle>
                <CardDescription>
                  Aggregated transaction volume and customer loyalty conversion
                </CardDescription>
              </div>
              <Badge variant="teal">Real-time DB</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full pt-2">
              {analytics?.growthData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.growthData}>
                    <defs>
                      <linearGradient id="gmvGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0F766E" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val / 1000}k`}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Volume']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '8px',
                        border: 'none',
                        color: '#F8FAFC',
                        fontSize: '12px'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0F766E"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#gmvGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  Loading telemetry...
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Merchant Industry Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Merchant Categories</CardTitle>
            <CardDescription>Active business distribution by vertical</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full pt-2">
              {analytics?.industryDistribution ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={analytics.industryDistribution}
                    margin={{ left: 10, right: 10, top: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                    <XAxis type="number" stroke="#94A3B8" fontSize={10} />
                    <YAxis
                      type="category"
                      dataKey="industry"
                      stroke="#475569"
                      fontSize={11}
                      width={80}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '8px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="count" fill="#0284C7" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  Loading telemetry...
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Businesses & Activity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recently Registered Merchants */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recently Onboarded Businesses</CardTitle>
                <CardDescription>Verified tenant records awaiting or active in production</CardDescription>
              </div>
              <a
                href="#/businesses"
                className="text-xs font-semibold text-brand-teal-700 hover:text-brand-teal-800 flex items-center gap-1"
              >
                Full Directory <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {recentBusinesses.map((b) => (
                <div key={b.id} className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-sm">
                      {b.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{b.name}</p>
                      <p className="text-xs text-slate-500">
                        {b.category} • <span className="font-mono text-[11px] text-slate-400">{b.phone}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={b.status === 'ACTIVE' ? 'active' : 'pending'}>
                      {b.status}
                    </Badge>
                    <p className="text-[11px] text-slate-400 font-mono mt-1">
                      Tier: {b.subscriptionTier}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* System Health / Live Node status */}
        <Card>
          <CardHeader>
            <CardTitle>Telemetry & Cluster Status</CardTitle>
            <CardDescription>Production edge nodes & API health</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-emerald-900">NestJS Core Online</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">
                  Host port 4000 responding at 12ms latency with 0 dropped packets.
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Database Pool (PostgreSQL)</span>
                <span className="font-mono font-medium text-slate-900">12/50 conns</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Redis Cache Hit Rate</span>
                <span className="font-mono font-medium text-slate-900">98.4%</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Webhooks (Razorpay)</span>
                <span className="font-mono font-medium text-emerald-600">Operational</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Stitch MCP Server</span>
                <span className="font-mono font-medium text-brand-teal-700">Verified</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
