import React, { useState, useEffect } from 'react';
import {
  Users,
  Award,
  TrendingUp,
  Calendar,
  ArrowUpRight,
  Star,
  Sparkles,
  Clock,
  RefreshCw,
  Zap,
  BarChart3,
  Activity
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/components/ui/card';
import { apiClient, safeApiCall } from '@/shared/api/client';

const FALLBACK_DATA = {
  summary: {
    totalCustomers: 288,
    repeatCustomers: 170,
    repeatCustomerRate: 68.4,
    totalVisits: 582,
    avgVisitsPerCustomer: 3.8,
    avgDaysBetweenVisits: 5.2
  },
  distribution: [
    { tier: '1st Visit (New)', label: '1 Visit', minVisits: 1, maxVisits: 1, count: 118, percentage: 41, color: '#3B82F6' },
    { tier: '2-3 Visits (Returning)', label: '2-3 Visits', minVisits: 2, maxVisits: 3, count: 84, percentage: 29, color: '#10B981' },
    { tier: '4-6 Visits (Frequent)', label: '4-6 Visits', minVisits: 4, maxVisits: 6, count: 48, percentage: 17, color: '#F59E0B' },
    { tier: '7-10 Visits (Loyalists)', label: '7-10 Visits', minVisits: 7, maxVisits: 10, count: 26, percentage: 9, color: '#8B5CF6' },
    { tier: '10+ Visits (VIP Champions)', label: '10+ Visits', minVisits: 10, maxVisits: 999, count: 12, percentage: 4, color: '#EC4899' }
  ],
  weeklyTrends: [
    { day: 'Mon', newVisits: 14, repeatVisits: 32, totalVisits: 46 },
    { day: 'Tue', newVisits: 18, repeatVisits: 38, totalVisits: 56 },
    { day: 'Wed', newVisits: 22, repeatVisits: 45, totalVisits: 67 },
    { day: 'Thu', newVisits: 19, repeatVisits: 51, totalVisits: 70 },
    { day: 'Fri', newVisits: 28, repeatVisits: 64, totalVisits: 92 },
    { day: 'Sat', newVisits: 38, repeatVisits: 82, totalVisits: 120 },
    { day: 'Sun', newVisits: 42, repeatVisits: 89, totalVisits: 131 }
  ],
  topLoyalCustomers: [
    { id: 'c-01', name: 'Dr. Alok Mishra', phone: '+91 98765 11223', visitsCount: 16, totalSpend: 24850, loyaltyTier: 'Platinum VIP', lastVisit: 'Yesterday' },
    { id: 'c-02', name: 'Sarah Jenkins', phone: '+91 98765 22334', visitsCount: 12, totalSpend: 18400, loyaltyTier: 'Gold Regular', lastVisit: '3 days ago' },
    { id: 'c-03', name: 'Capt. Vikramaditya Rath', phone: '+91 98765 33445', visitsCount: 9, totalSpend: 14200, loyaltyTier: 'Gold Regular', lastVisit: '5 days ago' },
    { id: 'c-04', name: 'Priya Mohanty', phone: '+91 98765 44556', visitsCount: 8, totalSpend: 11900, loyaltyTier: 'Silver Member', lastVisit: '1 week ago' },
    { id: 'c-05', name: 'Sourav Patnaik', phone: '+91 98765 55667', visitsCount: 6, totalSpend: 8750, loyaltyTier: 'Silver Member', lastVisit: '2 weeks ago' }
  ]
};

export default function LoyalCustomerFrequencyChart({ businessId }) {
  const [data, setData] = useState(FALLBACK_DATA);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('FREQUENCY'); // 'FREQUENCY' | 'TIMELINE'
  const [timeRange, setTimeRange] = useState('30D');

  useEffect(() => {
    fetchFrequencyAnalytics();
  }, [businessId, timeRange]);

  const fetchFrequencyAnalytics = async () => {
    setLoading(true);
    try {
      const res = await safeApiCall(
        () => apiClient.get('/customer/analytics/loyalty-frequency', { params: { businessId, timeRange } }),
        FALLBACK_DATA
      );
      if (res && res.distribution) {
        setData(res);
      }
    } catch {
      // keep fallback
    } finally {
      setLoading(false);
    }
  };

  const { summary, distribution, weeklyTrends, topLoyalCustomers } = data;

  return (
    <Card className="border border-slate-200/80 bg-white shadow-sm rounded-3xl overflow-hidden font-sans">
      <CardHeader className="p-6 pb-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 border border-emerald-500/30">
                <Sparkles className="h-3 w-3" />
                Loyalty & Retention Intelligence
              </span>
              <span className="rounded bg-yellow-500/20 px-2 py-0.5 text-[11px] font-bold text-yellow-300 border border-yellow-500/30">
                Visit Frequency
              </span>
            </div>
            <CardTitle className="text-xl font-black text-white flex items-center gap-2">
              <Users className="h-5 w-5 text-teal-400" />
              Customer Visit Frequency Chart
            </CardTitle>
            <CardDescription className="text-xs text-slate-300">
              Interactive distribution showing how many times customers return and visit your establishment.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* View Mode Toggle */}
            <div className="flex rounded-xl bg-slate-800 p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => setActiveTab('FREQUENCY')}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'FREQUENCY' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Visit Count
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('TIMELINE')}
                className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  activeTab === 'TIMELINE' ? 'bg-teal-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Repeat Velocity
              </button>
            </div>

            {/* Refresh */}
            <button
              type="button"
              onClick={fetchFrequencyAnalytics}
              disabled={loading}
              className="rounded-xl bg-slate-800 p-2 text-slate-400 hover:text-white border border-slate-700 transition-colors"
              title="Refresh Analytics"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 4 Key Performance Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4 mt-2 border-t border-slate-700/60">
          <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
              <span>Total Customers</span>
              <Users className="h-3.5 w-3.5 text-teal-400" />
            </div>
            <div className="text-2xl font-black text-white mt-1">
              {summary.totalCustomers.toLocaleString()}
            </div>
            <div className="text-[10px] text-emerald-400 font-bold mt-0.5">
              Across all channels
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
              <span>Repeat Return Rate</span>
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-300 mt-1">
              {summary.repeatCustomerRate}%
            </div>
            <div className="text-[10px] text-slate-300 font-bold mt-0.5">
              {summary.repeatCustomers} returning visitors
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
              <span>Avg Frequency</span>
              <Zap className="h-3.5 w-3.5 text-yellow-400" />
            </div>
            <div className="text-2xl font-black text-yellow-300 mt-1">
              {summary.avgVisitsPerCustomer}x
            </div>
            <div className="text-[10px] text-slate-300 font-bold mt-0.5">
              Visits per guest
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 p-3 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-semibold">
              <span>Avg Return Interval</span>
              <Clock className="h-3.5 w-3.5 text-purple-400" />
            </div>
            <div className="text-2xl font-black text-purple-300 mt-1">
              {summary.avgDaysBetweenVisits} days
            </div>
            <div className="text-[10px] text-slate-300 font-bold mt-0.5">
              Between repeat visits
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* CHART SECTION */}
        <div className="rounded-2xl bg-slate-50/70 p-4 border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-bold text-slate-800">
                {activeTab === 'FREQUENCY'
                  ? 'How Many Times Customers Come (Distribution of Visit Frequency)'
                  : 'Weekly Visit Velocity: Repeat vs. First-Time Customers'}
              </h4>
              <p className="text-xs text-slate-500">
                {activeTab === 'FREQUENCY'
                  ? 'Breakdown of customer base categorized by total visit count milestones.'
                  : 'Tracking repeat loyal customer volume compared to new guest acquisitions.'}
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              Active Timeframe: {timeRange}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {activeTab === 'FREQUENCY' ? (
                <BarChart data={distribution} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="tier"
                    tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    dy={8}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '12px',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
                    }}
                    formatter={(val, name, props) => [
                      `${val} customers (${props.payload.percentage}% of total)`,
                      'Frequency'
                    ]}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <AreaChart data={weeklyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="repeatGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="newGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '12px',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold'
                    }}
                  />
                  <Area type="monotone" dataKey="repeatVisits" name="Repeat Visits" stroke="#10B981" strokeWidth={3} fill="url(#repeatGrad)" />
                  <Area type="monotone" dataKey="newVisits" name="1st Time Visits" stroke="#3B82F6" strokeWidth={2} fill="url(#newGrad)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Visit Frequency Pill Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-slate-200/80">
            {distribution.map((d, i) => (
              <div
                key={i}
                className="flex flex-col items-center p-2 rounded-xl bg-white border border-slate-200 text-center"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-[11px] font-bold text-slate-700">{d.label}</span>
                </div>
                <div className="text-base font-black text-slate-900 mt-0.5">
                  {d.count} <span className="text-[10px] font-normal text-slate-500">guests</span>
                </div>
                <div className="text-[10px] font-bold" style={{ color: d.color }}>
                  {d.percentage}% of customers
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* TOP LOYAL REGULAR CUSTOMERS (MOST FREQUENT VISITS) */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-500" />
              <h4 className="text-sm font-bold text-slate-900">
                Top Loyal Customers by Visit Count
              </h4>
            </div>
            <span className="text-xs text-slate-500">
              Ranked by frequency of in-person visits
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                  <th className="p-3">Customer Name</th>
                  <th className="p-3 text-center">Visit Count</th>
                  <th className="p-3 text-center">Loyalty Tier</th>
                  <th className="p-3 text-right">Total Spend</th>
                  <th className="p-3 text-right">Last Visited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topLoyalCustomers.map((c, i) => (
                  <tr key={c.id || i} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-black text-teal-300">
                        #{i + 1}
                      </span>
                      <div>
                        <div>{c.name}</div>
                        <div className="text-[10px] font-normal text-slate-400">{c.phone}</div>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-black text-teal-700 border border-teal-200">
                        🔥 {c.visitsCount} visits
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                        {c.loyaltyTier}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-slate-900">
                      ₹{c.totalSpend.toLocaleString()}
                    </td>
                    <td className="p-3 text-right text-slate-500">
                      {c.lastVisit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

