import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Hotel,
  Calendar,
  ReceiptIndianRupee,
  PieChart,
  Download,
  Filter,
  CheckCircle2,
  ChevronRight,
  ArrowUpRight,
  BedDouble,
  Users
} from 'lucide-react';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';

export default function HotelPerformanceReportPage() {
  const [dateRange, setDateRange] = useState('MTD');
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <HotelNavHeader
        title="Hotel Performance & Yield Analytics"
        subtitle="RevPAR, Average Daily Rate (ADR), occupancy percentages, channel mix contributions, and room category yield efficiency."
        actionSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => showToast('Generating hotel performance PDF executive report...')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <Download className="h-4 w-4 text-slate-400" />
              <span>Export PDF</span>
            </button>
            <button
              onClick={() => showToast('Exporting channel distribution CSV...')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-teal-600/20 hover:bg-teal-500 transition-all"
            >
              <Download className="h-4 w-4" />
              <span>Export Excel</span>
            </button>
          </div>
        }
      />

      {/* Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Period Filter:</span>
          {[
            { id: 'TODAY', label: 'Today (09 Oct)' },
            { id: 'LAST_7', label: 'Last 7 Days' },
            { id: 'MTD', label: 'Month to Date (Oct 2026)' },
            { id: 'QTD', label: 'Quarter to Date (Q3)' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDateRange(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition-all ${
                dateRange === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-bold text-slate-500 flex items-center gap-1">
          <span>Property:</span>
          <span className="text-slate-900 font-extrabold">Kalinga Residency – Puri (42 Keys)</span>
        </div>
      </div>

      {/* Core Revenue KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {/* RevPAR */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>RevPAR</span>
            <span className="flex items-center text-[10px] text-emerald-600 font-extrabold">
              <ArrowUpRight className="h-3.5 w-3.5" /> +8.4%
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900">₹3,530</div>
          <p className="text-[11px] font-bold text-slate-400">Revenue per available room</p>
        </div>

        {/* ADR */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>ADR (Avg Daily Rate)</span>
            <span className="flex items-center text-[10px] text-emerald-600 font-extrabold">
              <ArrowUpRight className="h-3.5 w-3.5" /> +4.2%
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900">₹3,901</div>
          <p className="text-[11px] font-bold text-slate-400">Average realized rate / sold room</p>
        </div>

        {/* Occupancy Rate */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Occupancy Rate</span>
            <span className="flex items-center text-[10px] text-emerald-600 font-extrabold">
              <ArrowUpRight className="h-3.5 w-3.5" /> +12.1%
            </span>
          </div>
          <div className="text-3xl font-black text-teal-700">90.5%</div>
          <p className="text-[11px] font-bold text-slate-400">38 Sold of 42 Available units</p>
        </div>

        {/* Room Revenue MTD */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Room Revenue</span>
            <span className="flex items-center text-[10px] text-emerald-600 font-extrabold">
              <ArrowUpRight className="h-3.5 w-3.5" /> +15.8%
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900">₹14.82L</div>
          <p className="text-[11px] font-bold text-slate-400">Month-to-date room collections</p>
        </div>

        {/* Avg Length of Stay */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-slate-500 text-xs font-black uppercase tracking-wider">
            <span>Avg Stay (ALoS)</span>
            <span className="text-[10px] text-slate-500 font-extrabold">Stable</span>
          </div>
          <div className="text-3xl font-black text-slate-900">2.4 Nights</div>
          <p className="text-[11px] font-bold text-slate-400">Per reservation average duration</p>
        </div>
      </div>

      {/* 2-Column Section: 10-Day Trend Chart & Channel Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Trend Bar Chart */}
        <div className="lg:col-span-8 rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-black text-slate-900">Daily Revenue & ADR Trajectory</h3>
              <p className="text-xs font-bold text-slate-500">10-Day historical and forward booked pacing</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-teal-600"></span>
                <span>Revenue (₹)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-400"></span>
                <span>ADR Index</span>
              </div>
            </div>
          </div>

          {/* Bar Chart Visualization */}
          <div className="h-56 pt-6 flex items-end justify-between gap-2 px-2">
            {[
              { day: '01 Oct', rev: 1.25, adr: 3600, h: '60%' },
              { day: '02 Oct', rev: 1.40, adr: 3750, h: '68%' },
              { day: '03 Oct', rev: 1.55, adr: 3890, h: '75%' },
              { day: '04 Oct', rev: 1.68, adr: 4100, h: '82%' },
              { day: '05 Oct', rev: 1.35, adr: 3700, h: '65%' },
              { day: '06 Oct', rev: 1.28, adr: 3620, h: '62%' },
              { day: '07 Oct', rev: 1.32, adr: 3650, h: '64%' },
              { day: '08 Oct', rev: 1.42, adr: 3800, h: '70%' },
              { day: '09 Oct (Today)', rev: 1.48, adr: 3901, h: '72%', isToday: true },
              { day: '10 Oct', rev: 1.72, adr: 4250, h: '88%' }
            ].map((bar, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                <div className="text-[10px] font-black text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  ₹{bar.rev}L
                </div>
                <div
                  style={{ height: bar.h }}
                  className={`w-full max-w-[42px] rounded-t-xl transition-all group-hover:brightness-95 ${
                    bar.isToday ? 'bg-teal-600 ring-2 ring-teal-400' : 'bg-slate-800'
                  }`}
                ></div>
                <div className="text-[10px] font-bold text-slate-500 truncate max-w-[50px] text-center">
                  {bar.day.split(' ')[0]}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Channel Mix Breakdown */}
        <div className="lg:col-span-4 rounded-2xl bg-white p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900">OTA & Channel Mix Distribution</h3>
            <p className="text-xs font-bold text-slate-500">Gross reservation source attribution</p>
          </div>

          <div className="space-y-3.5">
            {[
              { channel: 'Direct Walk-in / Phone Desk', pct: 42, color: 'bg-teal-600', val: '₹6,22,650', fee: '0% Comm' },
              { channel: 'MakeMyTrip (MMT)', pct: 28, color: 'bg-rose-600', val: '₹4,15,100', fee: '18% Comm' },
              { channel: 'Booking.com', pct: 18, color: 'bg-blue-600', val: '₹2,66,850', fee: '15% Comm' },
              { channel: 'Corporate Desk & Events', pct: 12, color: 'bg-purple-600', val: '₹1,77,900', fee: '0% Comm' }
            ].map((c) => (
              <div key={c.channel} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800">{c.channel}</span>
                  <span className="text-slate-900 font-black">{c.pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full rounded-full ${c.color}`} style={{ width: `${c.pct}%` }}></div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                  <span>{c.val}</span>
                  <span className="text-slate-600 font-bold">{c.fee}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-teal-50 p-3 text-xs font-semibold text-teal-800 border border-teal-200">
            <strong>Direct Booking Advantage:</strong> 54% of total reservations came commission-free via Direct Desk & Corporate contracts.
          </div>
        </div>
      </div>

      {/* Room Category Yield Analysis Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="text-base font-black text-slate-900">Room Category Yield & RevPAR Matrix</h3>
          <p className="text-xs font-bold text-slate-500">Unit efficiency and realized pricing by room type</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">Room Category</th>
                <th className="py-3 px-4">Available Inventory</th>
                <th className="py-3 px-4">Occupancy %</th>
                <th className="py-3 px-4">Realized ADR</th>
                <th className="py-3 px-4">Category RevPAR</th>
                <th className="py-3 px-4">Total Revenue MTD</th>
                <th className="py-3 px-4 text-right">Yield Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-700">
              {[
                { cat: 'Deluxe Room (DLX-IND)', keys: 20, occ: '92.0%', adr: '₹3,450', revpar: '₹3,174', rev: '₹6,34,800', score: '94 / 100' },
                { cat: 'Sea View Suite (SVS-OCEAN)', keys: 12, occ: '100.0%', adr: '₹6,800', revpar: '₹6,800', rev: '₹5,71,200', score: '98 / 100' },
                { cat: 'Executive Superior (SUP-EXEC)', keys: 8, occ: '87.5%', adr: '₹2,750', revpar: '₹2,406', rev: '₹1,73,250', score: '88 / 100' },
                { cat: 'Royal Penthouse (PNT-ROYAL)', keys: 2, occ: '100.0%', adr: '₹13,000', revpar: '₹13,000', rev: '₹1,03,250', score: '100 / 100' }
              ].map((row) => (
                <tr key={row.cat} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-black text-slate-900">{row.cat}</td>
                  <td className="py-3 px-4 font-bold text-slate-600">{row.keys} Units</td>
                  <td className="py-3 px-4 font-black text-teal-800">{row.occ}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{row.adr}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{row.revpar}</td>
                  <td className="py-3 px-4 font-black text-slate-900">{row.rev}</td>
                  <td className="py-3 px-4 text-right">
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black">
                      {row.score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
