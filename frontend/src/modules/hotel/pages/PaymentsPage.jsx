import { countSuffix } from '@/shared/utils/countDisplay';
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, RotateCcw } from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { Card, CardContent } from '@/shared/components/ui/card';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';

const money = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(Number(v || 0));

export default function HotelPayments() {
  const [status, setStatus] = useState('');

  const { data: serverPayments, isLoading } = useQuery({
    queryKey: ['hotel-payments', status],
    queryFn: () => api.get('/business/hotel/payments', { params: status ? { status } : {} }).then((r) => r.data).catch(() => [])
  });

  const rawPayments = Array.isArray(serverPayments) ? serverPayments : [];

  const payments = status ? rawPayments.filter((p) => p.status === status) : rawPayments;

  const totalCaptured = rawPayments
    .filter((p) => p.status === 'CAPTURED')
    .reduce((s, p) => s + Number(p.amount || 0), 0);

  const totalRefunded = rawPayments.reduce((s, p) => {
    const refs = p.refunds?.reduce((rs, r) => rs + Number(r.amount || 0), 0) || 0;
    return s + (p.status === 'REFUNDED' ? Number(p.amount || 0) : refs);
  }, 0);

  const totalAuthorized = rawPayments
    .filter((p) => p.status === 'AUTHORIZED')
    .reduce((s, p) => s + Number(p.amount || 0), 0);

  const getStatusBadge = (st) => {
    switch (st) {
      case 'CAPTURED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'AUTHORIZED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'FAILED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'REFUNDED':
      case 'PARTIALLY_REFUNDED':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <HotelNavHeader
        title="Hotel Payments & Settlements"
        subtitle="Advance collections, gateway transaction statuses, failures, and processed refunds."
        actionSlot={
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">Status:</span>
            <select 
              className="rounded-xl border border-slate-700 bg-slate-800 text-white px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500" 
              value={status} 
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Transactions {countSuffix(rawPayments.length)}</option>
              {['CREATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED'].map((v) => (
                <option key={v} value={v}>{v.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Captured</div>
          <div className="mt-2 text-2xl font-black text-emerald-700">{money(totalCaptured)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Settled to bank account</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pre-Auth Holds</div>
          <div className="mt-2 text-2xl font-black text-blue-700">{money(totalAuthorized)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Authorized for check-in</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Processed Refunds</div>
          <div className="mt-2 text-2xl font-black text-purple-700">{money(totalRefunded)}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Cancellations & reversals</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Transactions</div>
          <div className="mt-2 text-2xl font-black text-slate-900">{payments.length}</div>
          <div className="mt-1 text-[11px] font-semibold text-slate-400">Filtered view count</div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-slate-500">Loading payment transactions...</div>
      ) : !payments.length ? (
        <Card className="rounded-3xl border-slate-200 shadow-sm bg-white">
          <CardContent className="p-12 text-center text-slate-500">
            <CreditCard className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="font-bold">No hotel payment transactions found.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-3xl border-slate-200 shadow-sm bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/80 border-b border-slate-100 uppercase text-[10px] font-black text-slate-500 tracking-wider">
                <tr>
                  <th className="p-4">Booking</th>
                  <th className="p-4">Guest</th>
                  <th className="p-4">Property</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Refunds</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 font-extrabold text-slate-900 text-sm">{p.booking?.bookingNumber}</td>
                    <td className="p-4 font-semibold text-slate-700">{p.booking?.guestName}</td>
                    <td className="p-4 text-slate-500">{p.booking?.property?.name}</td>
                    <td className="p-4">
                      <span className="flex items-center gap-1.5 font-black text-slate-900 text-sm">
                        <CreditCard className="h-3.5 w-3.5 text-emerald-600"/>
                        {money(p.amount)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border uppercase ${getStatusBadge(p.status)}`}>
                        {p.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4">
                      {p.refunds?.length ? (
                        <span className="flex items-center gap-1 text-purple-700 font-bold">
                          <RotateCcw className="h-3 w-3"/>
                          {money(p.refunds.reduce((n, r) => n + Number(r.amount), 0))}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
