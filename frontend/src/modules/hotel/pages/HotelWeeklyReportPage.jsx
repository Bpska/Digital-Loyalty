import React, { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownToLine, CalendarDays, ChevronLeft, ChevronRight, IndianRupee, BedDouble, ReceiptIndianRupee as Receipt, RefreshCw, TrendingUp } from 'lucide-react';
import { apiClient } from '@/shared/api/client';
import { hotelApi } from '../api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';
import { dashboardDayKey } from '@/shared/utils/dashboardDate';
import { reportDate, reportMoney, reportWeek, shiftReportDate, reportNotes } from '../utils/weeklyReport';
import '../components/hotelWeeklyReport.css';

const label = value => String(value || '').replaceAll('_', ' ');
const unwrap = response => response?.data ?? response;
function DetailTable({ title, columns, rows, empty }) {
  return <details className="weekly-panel weekly-details"><summary>{title}<span>{rows.length} records</span></summary><div className="weekly-table-scroll"><table><thead><tr>{columns.map(([name]) => <th key={name}>{name}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, i) => <tr key={row.id || i}>{columns.map(([name, render]) => <td key={name}>{render(row)}</td>)}</tr>) : <tr><td colSpan={columns.length}>{empty}</td></tr>}</tbody></table></div></details>;
}

export default function HotelWeeklyReportPage() {
  const today = dashboardDayKey();
  const [date, setDate] = useState(today);
  const [properties, setProperties] = useState([]);
  const [propertyId, setPropertyId] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [exporting, setExporting] = useState(false);
  const week = reportWeek(date);

  useEffect(() => {
    let alive = true;
    setError(''); setLoading(true);
    apiClient.get('/business/hotel/properties').then(response => {
      if (!alive) return;
      const list = unwrap(response);
      if (!Array.isArray(list)) throw new Error('Unable to load hotel properties.');
      setProperties(list);
      const stored = localStorage.getItem('klyro_selected_hotel_property_id');
      setPropertyId(list.find(item => item.id === stored)?.id || list[0]?.id || '');
      if (!list.length) setLoading(false);
    }).catch(err => { if (alive) { setError(safeErrorMessage(err, 'Unable to load your hotel. Please try again.')); setLoading(false); } });
    return () => { alive = false; };
  }, [refresh]);

  useEffect(() => {
    if (!propertyId || !date) return;
    let alive = true;
    setLoading(true); setReport(null); setError('');
    hotelApi.getWeeklyReport(propertyId, date).then(response => {
      if (!alive) return;
      const data = unwrap(response);
      if (!data?.period || !Array.isArray(data.daily)) throw new Error('The weekly report could not be loaded.');
      setReport(data);
    }).catch(err => { if (alive) setError(safeErrorMessage(err, 'Unable to load this weekly report. Please try again.')); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [propertyId, date, refresh]);

  const download = async () => {
    if (!report || loading || exporting) return;
    setExporting(true); setError('');
    try { const { downloadWeeklyReport } = await import('../utils/weeklyReportPdf'); await downloadWeeklyReport(report); }
    catch (err) { setError(safeErrorMessage(err, 'The PDF could not be generated. Please try again.')); }
    finally { setExporting(false); }
  };
  const s = report?.summary;
  return <div className="hotel-weekly-report">
    <header className="weekly-header"><div><p className="weekly-eyebrow">HOTEL PERFORMANCE</p><h1>Weekly Report</h1><p>Your revenue, spending and room bookings, together in one weekly overview.</p></div><div className="weekly-actions"><button onClick={() => setRefresh(n => n + 1)} disabled={loading || exporting}><RefreshCw size={15} />Refresh</button><button className="weekly-primary" onClick={download} disabled={!report || loading || exporting}><ArrowDownToLine size={15} />{exporting ? 'Preparing PDF…' : 'Download report'}</button></div></header>
    <section className="weekly-panel weekly-controls" aria-label="Weekly report filters">
      <div className="weekly-week-switch"><button aria-label="Previous week" onClick={() => setDate(shiftReportDate(date, -7))}><ChevronLeft size={17} /></button><div><span>Monday – Sunday</span><strong>{reportDate(week.start)} – {reportDate(week.end)}</strong></div><button aria-label="Next week" disabled={week.end >= today} onClick={() => setDate(shiftReportDate(date, 7) > today ? today : shiftReportDate(date, 7))}><ChevronRight size={17} /></button></div>
      <label><span><CalendarDays size={14} />Choose a date in the week</span><input aria-label="Report week date" type="date" value={date} max={today} onChange={e => { if (e.target.value && e.target.value <= today) setDate(e.target.value); }} /></label>
      {properties.length > 1 && <label><span>Hotel property</span><select aria-label="Report hotel property" value={propertyId} onChange={e => { setPropertyId(e.target.value); localStorage.setItem('klyro_selected_hotel_property_id', e.target.value); }}>{properties.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      <button className="weekly-current" onClick={() => setDate(today)}>This week</button>
    </section>
    {error && <div className="weekly-error" role="alert">{error}<button onClick={() => setRefresh(n => n + 1)}>Try again</button></div>}
    {loading && <div className="weekly-panel weekly-loading" role="status"><RefreshCw className="animate-spin" size={20} />Loading your weekly report…</div>}
    {!loading && !error && !properties.length && <div className="weekly-panel weekly-loading">Add your hotel property to start viewing weekly reports.</div>}
    {report && !loading && <>
      <div className="weekly-report-meta"><div><strong>{report.property.name}</strong><span>{report.property.address}</span></div><span>{report.period.isCurrentWeek ? 'Current week · Report so far' : 'Completed week'} · India time (IST)</span></div>
      <div className="weekly-stat-grid">{[
        ['Revenue collected', reportMoney(s.revenue), IndianRupee, 'orange', `${report.payments.length} recorded payments`],
        ['Recorded expenses', reportMoney(s.expenses), Receipt, 'rose', `${report.expenses.length} expense entries`],
        ['Rooms booked', s.roomsBooked, BedDouble, 'purple', `${s.reservations} confirmed reservations`],
        ['Net cash balance', reportMoney(s.netCash), TrendingUp, 'green', 'Collections − refunds − expenses'],
      ].map(([title, value, Icon, tone, hint]) => <article key={title} className={`weekly-stat weekly-${tone}`}><div><span>{title}</span><Icon size={18} /></div><strong>{value}</strong><small>{hint}</small></article>)}</div>
      {!report.payments.length && !report.bookings.length && !report.expenses.length && !report.refunds.length && <p className="weekly-empty">No revenue, expenses, refunds or new reservations were recorded for this week. Choose another week to view your history.</p>}
      <div className="weekly-chart-grid"><section className="weekly-panel"><h2>Revenue & expenses</h2><p className="weekly-caption">Daily collections and recorded expenses</p><div className="weekly-legend"><span><i style={{ background: '#f97316' }} />Revenue</span><span><i style={{ background: '#e85d75' }} />Expenses</span></div><div className="weekly-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={report.daily} margin={{ top: 12, right: 10, left: 2, bottom: 0 }}><defs><linearGradient id="weekly-revenue-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f97316" stopOpacity={0.22} /><stop offset="100%" stopColor="#f97316" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickFormatter={key => reportDate(key, true)} tick={{ fontSize: 10 }} /><YAxis width={65} tick={{ fontSize: 10 }} /><Tooltip labelFormatter={key => reportDate(key)} formatter={(value, name) => [reportMoney(value), name === 'revenue' ? 'Revenue' : 'Expenses']} /><Area type="monotone" dataKey="revenue" stroke="#f97316" strokeWidth={2.5} fill="url(#weekly-revenue-fill)" isAnimationActive={false} /><Area type="monotone" dataKey="expenses" stroke="#e85d75" strokeWidth={2} fill="transparent" isAnimationActive={false} /></AreaChart></ResponsiveContainer></div></section>
      <section className="weekly-panel"><h2>Rooms booked each day</h2><p className="weekly-caption">Rooms in confirmed reservations created that day</p><div className="weekly-chart weekly-rooms-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.daily} margin={{ top: 12, right: 10, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="4 4" vertical={false} /><XAxis dataKey="date" tickFormatter={key => reportDate(key, true)} tick={{ fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip labelFormatter={key => reportDate(key)} formatter={value => [value, 'Rooms booked']} /><Bar dataKey="roomsBooked" fill="#8b5cf6" radius={[5, 5, 0, 0]} maxBarSize={28} isAnimationActive={false} /></BarChart></ResponsiveContainer></div></section></div>
      <section className="weekly-panel"><div className="weekly-section-heading"><h2>Day-by-day overview</h2><span>All 7 days · {report.period.startDate} to {report.period.endDate}</span></div><div className="weekly-table-scroll"><table><thead><tr>{['Date', 'Revenue', 'Expenses', 'Refunds', 'Net cash', 'Reservations', 'Rooms booked'].map(title => <th key={title}>{title}</th>)}</tr></thead><tbody>{report.daily.map(row => <tr key={row.date}><td>{reportDate(row.date)}{row.future && <small className="weekly-future">Upcoming</small>}</td>{['revenue', 'expenses', 'refunds', 'netCash'].map(key => <td key={key}>{reportMoney(row[key])}</td>)}<td>{row.reservations}</td><td>{row.roomsBooked}</td></tr>)}</tbody><tfoot><tr><th>Weekly total</th>{['revenue', 'expenses', 'refunds', 'netCash'].map(key => <th key={key}>{reportMoney(s[key])}</th>)}<th>{s.reservations}</th><th>{s.roomsBooked}</th></tr></tfoot></table></div></section>
      <div className="weekly-breakdown-grid">{[['Payment methods', report.paymentMethods], ['Expense categories', report.expenseCategories]].map(([title, rows]) => <section className="weekly-panel" key={title}><h2>{title}</h2>{rows.length ? rows.map(row => <div className="weekly-breakdown-row" key={row.name}><span>{label(row.name)}<small>{row.count} entries</small></span><strong>{reportMoney(row.amount)}</strong></div>) : <p className="weekly-caption">No entries recorded this week.</p>}</section>)}<section className="weekly-panel"><h2>Booking overview</h2>{[['New reservation value', reportMoney(s.bookingValue)], ['Outstanding on these reservations', reportMoney(s.outstanding)], ['Pending payment reservations', s.pendingReservations], ['Cancelled reservations', s.cancelledReservations], ['Charges billed this week', reportMoney(s.billed)], ['Tax included in billed charges', reportMoney(s.taxBilled)]].map(([title, value]) => <div key={title} className="weekly-breakdown-row"><span>{title}</span><strong>{value}</strong></div>)}</section></div>
      <DetailTable title="Reservation details" rows={report.bookings} empty="No reservations created in this week." columns={[
        ['Booked on', r => reportDate(r.date)], ['Reservation / Guest', r => <>{r.number}<small>{r.guest}</small></>], ['Stay', r => `${reportDate(r.checkIn)} – ${reportDate(r.checkOut)}`], ['Rooms', r => r.rooms], ['Channel', r => label(r.channel)], ['Status', r => label(r.status)], ['Value', r => reportMoney(r.value)], ['Outstanding', r => reportMoney(r.outstanding)],
      ]} />
      <DetailTable title="Expense details" rows={report.expenses} empty="No expenses recorded in this week." columns={[
        ['Date', r => reportDate(r.date)], ['Expense', r => r.title], ['Category', r => label(r.category)], ['Vendor', r => r.vendor || '—'], ['Method', r => label(r.method)], ['Amount', r => reportMoney(r.amount)],
      ]} />
      <DetailTable title="Payment details" rows={report.payments} empty="No payments recorded in this week." columns={[
        ['Date', r => reportDate(r.date)], ['Reservation', r => r.number], ['Guest', r => r.guest], ['Method', r => label(r.method)], ['Amount', r => reportMoney(r.amount)],
      ]} />
      {report.refunds.length > 0 && <DetailTable title="Processed refunds" rows={report.refunds} columns={[
        ['Date', r => reportDate(r.date)], ['Reservation', r => r.number], ['Reason', r => r.reason || '—'], ['Amount', r => reportMoney(r.amount)],
      ]} />}
      <section className="weekly-notes"><h2>How to read this report</h2>{reportNotes.map(note => <p key={note}>{note}</p>)}<p>Prepared by {report.systemName} · Generated {new Date(report.generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. The PDF includes all details, including the collapsed tables.</p></section>
    </>}
  </div>;
}
