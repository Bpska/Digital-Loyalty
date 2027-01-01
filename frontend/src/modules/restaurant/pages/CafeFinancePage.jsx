import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { IndianRupee, ShoppingBag, TrendingUp, ArrowUpRight, ArrowDownRight, RefreshCw, CalendarDays, BarChart3 } from 'lucide-react';
import { httpClient, safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';
import { dashboardDayKey, formatDashboardDate } from '@/shared/utils/dashboardDate';
import { financePeriod } from '../utils/financeDates';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0);
const compact = value => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);
const channelNames = { COUNTER: 'Counter', DINE_IN: 'Dine-in', TAKEAWAY: 'Takeaway', DELIVERY: 'Delivery', ONLINE: 'Online' };
const channelLabel = value => channelNames[value] || value.replaceAll('_', ' ').toLowerCase();
const colors = ['var(--cafe-accent, #111111)', '#f97316', '#8b5cf6', '#0ea5e9', '#10b981', '#ec4899'];
const card = 'rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm';
const field = 'mt-1 h-9 min-h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900';
const summaryTones = {
  revenue: { card: 'border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100/70', icon: 'border-orange-200 text-orange-700' },
  orders: { card: 'border-violet-200 bg-gradient-to-br from-violet-50 to-violet-100/70', icon: 'border-violet-200 text-violet-700' },
  averageOrderValue: { card: 'border-rose-200 bg-gradient-to-br from-rose-50 to-rose-100/70', icon: 'border-rose-200 text-rose-700' },
};
const rangeLabel = period => period.start === period.end ? formatDashboardDate(period.start) : `${formatDashboardDate(period.start)} – ${formatDashboardDate(period.end)}`;
function Change({ change }) {
  const up = change.amount >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? 'text-emerald-700' : 'text-rose-700'}`}><Icon className="h-3.5 w-3.5" />{change.percent === null ? change.amount === 0 ? 'No change' : 'No previous baseline' : `${Math.abs(change.percent)}% ${up ? 'increase' : 'decrease'}`}</span>;
}

export default function CafeFinancePage({ metric: openOn = 'revenue' }) {
  // One page for both views; the switch changes what the graph and breakdown measure.
  const [metric, setMetric] = useState(openOn);
  useEffect(() => setMetric(openOn), [openOn]);
  const isAov = metric === 'averageOrderValue';
  const businessId = useAuthStore(state => state.user?.businessId || state.user?.business?.id);
  const branchId = useMockSessionStore(state => state.getActiveBranch()?.id);
  const businessCategory = useMockSessionStore(state => state.businessCategory) || useAuthStore(state => state.user?.businessCategory || state.user?.business?.category || '');
  const [period, setPeriod] = useState('day');
  const [anchor, setAnchor] = useState(dashboardDayKey());
  const [end, setEnd] = useState(dashboardDayKey());
  const [comparison, setComparison] = useState('previous');
  const [compareStart, setCompareStart] = useState('');
  const [compareEnd, setCompareEnd] = useState('');
  const dates = financePeriod(period, anchor, end);
  const params = dates && { ...dates, branchId, ...(comparison === 'custom' ? { compareStart, compareEnd } : {}) };
  const valid = Boolean(dates && (comparison !== 'custom' || (compareStart && compareEnd && compareEnd >= compareStart)));
  const query = useQuery({ queryKey: ['cafe-finance', businessId, params], queryFn: async () => (await httpClient.get('/business/restaurant/finance', { params })).data, enabled: Boolean(businessId && branchId && valid), retry: false });
  const data = valid ? query.data : null;
  const quickPeriod = value => { setPeriod(value); setAnchor(dashboardDayKey()); setEnd(dashboardDayKey()); };
  const trend = data ? Array.from({ length: Math.max(data.current.series.length, data.previous.series.length) }, (_, index) => {
    const current = data.current.series[index]; const previous = data.previous.series[index];
    return { label: data.current.days === 1 && data.previous.days === 1 ? `${String(index).padStart(2, '0')}:00` : `Day ${index + 1}`, current: current?.[metric] ?? null, previous: previous?.[metric] ?? null, currentDate: current?.date, previousDate: previous?.date };
  }) : [];
  const breakdown = data?.current.channels.map(item => ({ ...item, name: channelLabel(item.channel) })) || [];
  const title = isAov ? 'Average order value' : 'Revenue';

  return <div className="space-y-3 pb-6 text-slate-900 [&_button]:min-h-9 sm:[&_button]:min-h-8">
    <div className="sticky top-[var(--owner-sticky-top,0px)] z-20 -mx-1 px-1 pt-2 pb-3 bg-[var(--cafe-page-bg,#F6F7F8)]/95 backdrop-blur-sm border-b border-slate-200/80 flex flex-wrap items-start justify-between gap-3">
      <div><div className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{brandFoodPanelText('Café finance', businessCategory)}</div><h1 className="text-xl font-bold sm:text-2xl">Finance</h1><p className="mt-1 text-xs text-slate-500">What you billed, how many orders, and how much each one brought in.</p></div>
      <button type="button" disabled={query.isFetching || !valid || !branchId} onClick={() => query.refetch()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} />Refresh</button>
    </div>
    <section className={card} aria-label="Finance date filters">
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5"><CalendarDays className="mr-1 h-4 w-4 text-slate-500" />{[['day', 'Today'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Date range']].map(([value, label]) => <button type="button" key={value} aria-pressed={period === value} onClick={() => quickPeriod(value)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold" style={period === value ? { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' } : undefined}>{label}</button>)}</div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-xs font-semibold text-slate-600">{period === 'custom' ? 'From date' : 'Date in selected period'}<input aria-label="Finance date" type="date" className={field} value={anchor} onChange={event => setAnchor(event.target.value)} /></label>
        {period === 'custom' && <label className="text-xs font-semibold text-slate-600">Through date<input aria-label="Finance end date" type="date" className={field} min={anchor} value={end} onChange={event => setEnd(event.target.value)} /></label>}
        <label className="text-xs font-semibold text-slate-600">Compare with<select aria-label="Comparison period" className={field} value={comparison} onChange={event => setComparison(event.target.value)}><option value="previous">Previous {period === 'day' ? 'day' : period === 'week' ? 'week' : period === 'month' ? 'month' : 'equal-length period'}</option><option value="custom">Choose dates</option></select></label>
        {comparison === 'custom' && <><label className="text-xs font-semibold text-slate-600">Comparison from<input aria-label="Comparison start date" type="date" className={field} value={compareStart} onChange={event => setCompareStart(event.target.value)} /></label><label className="text-xs font-semibold text-slate-600">Comparison through<input aria-label="Comparison end date" type="date" className={field} min={compareStart} value={compareEnd} onChange={event => setCompareEnd(event.target.value)} /></label></>}
      </div>
      {!valid && <p role="alert" className="mt-3 text-sm text-rose-700">Choose valid start and end dates for both periods.</p>}
      {data && <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500"><strong className="text-slate-700">{rangeLabel(data.current)}</strong> compared with {rangeLabel(data.previous)}. Weeks run Monday–Sunday. Current periods include bills recorded so far.</p>}
    </section>
    {!branchId && <p role="status" className={card}>Select an active branch to view finance reports.</p>}
    {query.isFetching && <p role="status" className="text-sm text-slate-500">Updating finance report…</p>}
    {query.isError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{safeErrorMessage(query.error, 'Could not load your finance report.')} <button type="button" className="font-semibold underline" onClick={() => query.refetch()}>Try again</button></div>}
    {data && !query.isError && <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-finance-summary>
        {[['Billed revenue', 'revenue', IndianRupee], ['Orders', 'orders', ShoppingBag], ['Average order value', 'averageOrderValue', TrendingUp]].map(([label, key, Icon]) => {
          const tone = summaryTones[key];
          return <div key={key} className={`rounded-xl border p-3 shadow-sm ${tone.card}`}>
            <div className="flex items-center gap-2.5">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-white/75 ${tone.icon}`}><Icon className="h-4 w-4" /></span>
              <div className="min-w-0"><p className="text-xs font-medium text-slate-600">{label}</p><p className="mt-0.5 break-words text-xl font-bold leading-tight tracking-tight" data-finance-value={key}>{key === 'orders' ? data.current[key].toLocaleString('en-IN') : money(data.current[key])}</p></div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><Change change={data.changes[key]} /><span className="text-[11px] text-slate-500">Previous: {key === 'orders' ? data.previous[key] : money(data.previous[key])}</span></div>
          </div>;
        })}
        <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/70 p-3 shadow-sm">
          <div className="flex items-center gap-2.5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white/75 text-emerald-700"><BarChart3 className="h-4 w-4" /></span><div className="min-w-0"><p className="text-xs font-medium text-slate-600">Daily average revenue</p><p className="mt-0.5 text-xl font-bold leading-tight">{money(data.current.revenue / data.current.days)}</p></div></div>
          <p className="mt-2 text-[11px] leading-4 text-slate-500">{`Across ${data.current.days} calendar day${data.current.days === 1 ? '' : 's'} in the selected range.`}</p>
        </div>
      </div>
      {data.current.orders === 0 && <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">No billed orders in this period. Choose another date to explore your history.</div>}
      <div role="group" aria-label="What the charts show" className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-semibold text-slate-500">Charts show</span>
        {[['revenue', 'Revenue'], ['averageOrderValue', 'Average order']].map(([value, label]) => <button type="button" key={value} aria-pressed={metric === value} onClick={() => setMetric(value)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold" style={metric === value ? { backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, white)' } : undefined}>{label}</button>)}
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className={`${card} min-w-0`}><h2 className="text-sm font-bold">{title} trend</h2><p className="mb-3 mt-1 text-[11px] text-slate-500">{data.current.days === 1 && data.previous.days === 1 ? 'Hourly comparison' : 'Periods aligned from their first day. Hover to see actual dates.'}</p><div className="h-52 sm:h-60"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 10, right: 10, bottom: 5, left: 0 }}><CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={35} /><YAxis tickFormatter={compact} tick={{ fontSize: 11 }} width={52} /><Tooltip formatter={value => money(value)} labelFormatter={(_, payload) => { const row = payload?.[0]?.payload; return row ? `${row.currentDate || 'Outside selected period'} / ${row.previousDate || 'Outside comparison period'}` : ''; }} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} /><Area type="monotone" dataKey="previous" name="Comparison" stroke="#94a3b8" fill="#cbd5e1" fillOpacity={0.15} strokeDasharray="5 5" /><Area type="monotone" dataKey="current" name="Selected period" stroke="var(--cafe-accent, #111111)" fill="var(--cafe-accent, #111111)" fillOpacity={0.1} strokeWidth={2.5} /></AreaChart></ResponsiveContainer></div></section>
        <section className={`${card} min-w-0`}><h2 className="text-sm font-bold">{isAov ? 'Average value by order type' : 'Revenue by order type'}</h2><p className="mt-1 text-xs text-slate-500">Selected period. Percentages show revenue share</p>{breakdown.length ? <><div className="h-44 sm:h-48"><ResponsiveContainer width="100%" height="100%">{isAov ? <BarChart data={breakdown} margin={{ left: 0, right: 10, top: 25 }}><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis tickFormatter={compact} width={50} tick={{ fontSize: 11 }} /><Tooltip formatter={value => money(value)} /><Bar dataKey="averageOrderValue" name="Average order value" fill="var(--cafe-accent, #111111)" radius={[7, 7, 0, 0]}>{breakdown.map((item, index) => <Cell key={item.channel} fill={colors[index % colors.length]} />)}</Bar></BarChart> : <PieChart><Pie data={breakdown} dataKey="revenue" nameKey="name" innerRadius={48} outerRadius={68} paddingAngle={3}>{breakdown.map((item, index) => <Cell key={item.channel} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={value => money(value)} /></PieChart>}</ResponsiveContainer></div><div className="space-y-1.5">{breakdown.map((item, index) => <div key={item.channel} className="flex items-center gap-2 text-xs"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="flex-1">{item.name}</span><strong>{money(isAov ? item.averageOrderValue : item.revenue)}</strong><span className="w-12 text-right text-slate-500">{data.current.revenue ? Math.round(item.revenue / data.current.revenue * 100) : 0}%</span></div>)}</div></> : <div className="flex h-52 items-center justify-center text-sm text-slate-400">No orders to chart</div>}</section>
      </div>
      <section className={`${card} overflow-hidden`}><h2 className="mb-3 text-sm font-bold">Period comparison</h2><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="pb-2 pr-3 font-medium">Period</th><th className="pb-2 pr-3 font-medium">Revenue</th><th className="pb-2 pr-3 font-medium">Orders</th><th className="pb-2 font-medium">Average order value</th></tr></thead><tbody>{[['Selected period', data.current], ['Comparison', data.previous]].map(([label, value]) => <tr key={label} className="border-b border-slate-100 last:border-0"><td className="py-2.5 pr-3"><p className="font-semibold">{label}</p><p className="mt-1 whitespace-nowrap text-xs text-slate-500">{rangeLabel(value)}</p></td><td className="whitespace-nowrap py-2.5 pr-3 font-semibold">{money(value.revenue)}</td><td className="py-2.5 pr-3">{value.orders}</td><td className="whitespace-nowrap py-2.5 font-semibold">{money(value.averageOrderValue)}</td></tr>)}</tbody></table></div></section>
      <p className="text-xs leading-relaxed text-slate-500">Revenue is the total of finalized invoices and paid table orders, after discounts and including GST. Open tabs, drafts, cancelled bills and credit notes are excluded. Dates use the bill creation time in India (IST). Average order value is total revenue divided by order count; it is not an average of daily averages.</p>
    </>}
  </div>;
}
