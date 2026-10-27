import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  Users,
  Building2,
  Gift,
  CreditCard
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { adminService } from '../../services/adminService';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { exportToCsv, formatCurrency, formatNumber } from '../../lib/utils';

const COLORS = ['#0F766E', '#0284C7', '#F59E0B', '#8B5CF6', '#EC4899'];

export const AnalyticsPage = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('30d');

  useEffect(() => {
    loadAnalytics();
  }, [timeframe]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await adminService.getAnalytics(timeframe);
      setAnalytics(data);
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (!analytics?.growthData) return;
    exportToCsv('heylane_platform_analytics.csv', analytics.growthData);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900 tracking-tight">
            Ecosystem Analytics & Growth Intelligence
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-tenant performance indicators, cohort retention, and transactional velocity
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Timeframe selector */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs shadow-sm">
            {['7d', '30d', '90d', '1y'].map((t) => (
              <button
                key={t}
                onClick={() => setTimeframe(t)}
                className={`px-3 py-1 rounded-md font-medium capitalize transition-all ${
                  timeframe === t
                    ? 'bg-brand-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
            Export Dataset
          </Button>
        </div>
      </div>

      {/* Primary Trend Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GMV Growth */}
        <Card>
          <CardHeader>
            <CardTitle>Gross Merchandise Value (GMV) Trend</CardTitle>
            <CardDescription>Monthly processed sales across merchant network (₹ INR)</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full pt-2">
              {analytics?.growthData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.growthData}>
                    <defs>
                      <linearGradient id="gmvArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0F766E" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                    <YAxis
                      stroke="#94A3B8"
                      fontSize={11}
                      tickFormatter={(val) => `₹${val / 1000}k`}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Volume']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '8px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0F766E"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#gmvArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  Loading...
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* User Acquisition Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Growth & Onboarding Rate</CardTitle>
            <CardDescription>Net new registered consumer wallets per month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full pt-2">
              {analytics?.growthData ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.growthData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      formatter={(val) => [formatNumber(val), 'Active Users']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '8px',
                        border: 'none',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="users" fill="#0284C7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                  Loading...
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Customer Retention (30-day)</CardTitle>
            <CardDescription>Second-visit loyalty conversion rate</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-mono text-brand-teal-700">
              64.2%
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Customers returning to the same merchant within 30 days of initial check-in.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Voucher Burn Ratio</CardTitle>
            <CardDescription>Issued stamps converted to claimed vouchers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-mono text-purple-600">
              81.7%
            </div>
            <p className="text-xs text-slate-500 mt-1">
              High reward utility proving strong customer stickiness across dining & salons.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Average Merchant ARPU</CardTitle>
            <CardDescription>Average monthly subscription billing</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-mono text-amber-600">
              ₹4,820
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Driven by Growth Tier adoption and additional multi-terminal POS add-ons.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
