import React, { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownToLine, CalendarDays, ChevronLeft, ChevronRight, IndianRupee, ReceiptIndianRupee as Receipt, RefreshCw, TrendingUp, Coffee, Scissors } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/apiError';
import { dashboardDayKey } from '@/shared/utils/dashboardDate';
import { reportDate, reportMoney, reportWeek, shiftReportDate } from '@/modules/hotel/utils/weeklyReport';
import { businessWeeklyReportLayout } from '../utils/businessWeeklyReport';
import '@/modules/hotel/components/hotelWeeklyReport.css';

function Table({ headers, rows }) {
  return <div className="weekly-table-scroll"><table><thead><tr>{headers.map(title => <th key={title}>{title}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length}>No records in this week.</td></tr>}</tbody></table></div>;
}
export default function BusinessWeeklyReportPage({ kind = 'CAFE' }) {
  const cafe = kind === 'CAFE'; const businessLabel = cafe ? 'Café' : 'Salon'; const today = dashboardDayKey();
  const [date, setDate] = useState(today); const [refresh, setRefresh] = useState(0);
  const [report, setReport] = useState(null); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [exporting, setExporting] = useState(false);
  const week = reportWeek(date); const layout = useMemo(() => report ? businessWeeklyReportLayout(report) : null, [report]);
  useEffect(() => {
    let alive = true; setLoading(true); setError(''); setReport(null);
    apiClient.get(`/business/${cafe ? 'restaurant' : 'salon'}/weekly-report`, { params: { date } }).then(response => {
      if (!alive) return; const data = response?.data ?? response;
      if (data?.kind !== kind || !Array.isArray(data.daily)) throw new Error('Unable to load this business report.');
      setReport(data);
    }).catch(err => { if (alive) setError(safeErrorMessage(err, 'Unable to load the weekly report. Please try again.')); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [cafe, kind, date, refresh]);
  const download = async () => {
    if (!report || !layout || loading || exporting) return;
    setExporting(true); setError('');
    try { const { renderWeeklyReportPdf } = await import('../utils/weeklyReportPdf'); await renderWeeklyReportPdf(report, layout); }
    catch (err) { setError(safeErrorMessage(err, 'Unable to create the PDF. Please try again.')); }
    finally { setExporting(false); }
  };
  return <div className="hotel-weekly-report">
    <header className="weekly-header"><div><p className="weekly-eyebrow">{businessLabel.toUpperCase()} PERFORMANCE</p><h1>Weekly Report</h1><p>{cafe ? 'Sales, orders, top-selling items and recorded spending for your café.' : 'Appointments, services, stylists and recorded spending for your salon.'}</p></div><div className="weekly-actions"><button disabled={loading || exporting} onClick={() => setRefresh(n => n + 1)}><RefreshCw size={15} />Refresh</button><button className="weekly-primary" disabled={!report || loading || exporting} onClick={download}><ArrowDownToLine size={15} />{exporting ? 'Preparing PDF…' : 'Download report'}</button></div></header>
    <section className="weekly-panel weekly-controls" aria-label="Weekly report filters"><div className="weekly-week-switch"><button aria-label="Previous week" onClick={() => setDate(shiftReportDate(date, -7))}><ChevronLeft size={17} /></button><div><span>Monday – Sunday</span><strong>{reportDate(week.start)} – {reportDate(week.end)}</strong></div><button aria-label="Next week" disabled={week.end >= today} onClick={() => setDate(shiftReportDate(date, 7) > today ? today : shiftReportDate(date, 7))}><ChevronRight size={17} /></button></div><label><span><CalendarDays size={14} />Choose a date in the week</span><input aria-label="Report week date" type="date" value={date} max={today} onChange={e => { if (e.target.value && e.target.value <= today) setDate(e.target.value); }} /></label><button onClick={() => setDate(today)}>This week</button></section>
    {error && <div className="weekly-error" role="alert">{error}<button onClick={() => setRefresh(n => n + 1)}>Try again</button></div>}
    {loading && <div className="weekly-panel weekly-loading" role="status"><RefreshCw size={20} className="animate-spin" />Loading your weekly report…</div>}
    {report && layout && !loading && <>
      <div className="weekly-report-meta"><div><strong>{report.business.name}</strong><span>{report.business.address || 'Business-wide report'}</span></div><span>{report.period.isCurrentWeek ? 'Current week · Report so far' : 'Completed week'} · India time (IST)</span></div>
      <div className="weekly-stat-grid">{layout.cards.map(([title, value], i) => { const Icon = [IndianRupee, Receipt, cafe ? Coffee : Scissors, TrendingUp][i]; return <article key={title} className={`weekly-stat weekly-${['orange', 'rose', 'purple', 'green'][i]}`}><div><span>{title}</span><Icon size={18} /></div><strong>{value}</strong><small>{['Successful payment collections', cafe ? 'Paid suppliers and payroll' : 'Paid staff salaries', cafe ? 'Finalized bills and paid orders' : 'Appointments dated this week', 'Collections − recorded expenses'][i]}</small></article>; })}</div>
      {!report.activity.length && !report.payments.length && !report.expenses.length && <p className="weekly-empty">No activity or payments recorded in this week. Choose another week to view your history.</p>}
      <div className="weekly-chart-grid"><section className="weekly-panel"><h2>Revenue & expenses</h2><p className="weekly-caption">Daily collections and recorded spending</p><div className="weekly-legend"><span><i style={{ background: '#f97316' }} />Revenue</span><span><i style={{ background: '#e85d75' }} />Expenses</span></div><div className="weekly-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={report.daily} margin={{ top: 12, right: 10, left: 2, bottom: 0 }}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickFormatter={key => reportDate(key, true)} tick={{ fontSize: 10 }} /><YAxis width={65} tick={{ fontSize: 10 }} /><Tooltip labelFormatter={key => reportDate(key)} formatter={(value, name) => [reportMoney(value), name === 'revenue' ? 'Revenue' : 'Expenses']} /><Area dataKey="revenue" type="monotone" stroke="#f97316" fill="#f97316" fillOpacity={0.1} strokeWidth={2.5} isAnimationActive={false} /><Area dataKey="expenses" type="monotone" stroke="#e85d75" fill="transparent" strokeWidth={2} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></section><section className="weekly-panel"><h2>{cafe ? 'Daily billed orders' : 'Daily appointment activity'}</h2><p className="weekly-caption">{cafe ? 'Orders recognized in billed sales' : 'Scheduled appointments and completed visits'}</p><div className="weekly-chart weekly-rooms-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.daily}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickFormatter={key => reportDate(key, true)} tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} width={30} /><Tooltip labelFormatter={key => reportDate(key)} formatter={(value, name) => [value, name === 'completed' ? 'Completed visits' : layout.activityLabel]} /><Bar dataKey="activity" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />{!cafe && <Bar dataKey="completed" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />}</BarChart></ResponsiveContainer></div></section></div>
      <section className="weekly-panel"><div className="weekly-section-heading"><h2>Day-by-day overview</h2><span>{reportDate(report.period.startDate)} – {reportDate(report.period.endDate)}</span></div><Table headers={layout.overviewHeaders} rows={layout.overviewRows} /></section>
      <div className="weekly-breakdown-grid"><section className="weekly-panel"><h2>{businessLabel} activity summary</h2>{layout.summary.map(([name, value]) => <div className="weekly-breakdown-row" key={name}><span>{name}</span><strong>{value}</strong></div>)}</section>{[['Payment methods', report.paymentMethods], ['Recorded expense sources', report.expenseCategories]].map(([title, rows]) => <section className="weekly-panel" key={title}><h2>{title}</h2>{rows.length ? rows.map(row => <div className="weekly-breakdown-row" key={row.name}><span>{row.name.replaceAll('_', ' ')}<small>{row.count} entries</small></span><strong>{reportMoney(row.amount)}</strong></div>) : <p className="weekly-caption">No records in this week.</p>}</section>)}</div>
      {layout.tables.slice(4).map(table => <details key={table.title} className="weekly-panel weekly-details"><summary>{table.title}<span>{table.rows.length} records</span></summary><Table headers={table.headers} rows={table.rows} /></details>)}
      <section className="weekly-notes"><h2>How to read this report</h2>{layout.notes.map(note => <p key={note}>{note}</p>)}<p>Prepared by {report.systemName} · Generated {new Date(report.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. The PDF includes every table, including collapsed sections.</p></section>
    </>}
  </div>;
}
