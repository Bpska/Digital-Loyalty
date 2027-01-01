import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Clock, Search, RefreshCw, ReceiptIndianRupee as Receipt, User, Phone, Scissors, CheckCircle2, Loader2, CreditCard, Banknote, QrCode } from 'lucide-react';
import { httpClient, safeErrorMessage } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { CounterInvoiceReceiptModal } from '@/modules/pos/components/CounterInvoiceReceiptModal';
import { checkoutAmount, checkoutReceipt, isBookingPaid } from '../services/salonCheckout';

const unwrap = response => response?.data ?? response;
const money = amount => Number(amount || 0).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const statusLabel = status => String(status || 'PENDING').replaceAll('_', ' ');

export default function SalonCounterCheckoutPage() {
  const user = useAuthStore(state => state.user);
  const branch = useMockSessionStore(state => state.getActiveBranch?.());
  const businessId = user?.businessId || user?.business?.id;
  const [bookings, setBookings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('DUE');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('CASH');
  const [cash, setCash] = useState('');
  const [reference, setReference] = useState('');
  const [receipt, setReceipt] = useState(null);
  const sequence = useRef(0);
  const submitting = useRef(false);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const rows = unwrap(await httpClient.get('/business/salon/checkout/bookings'));
      if (!Array.isArray(rows)) throw new Error('Appointments could not be loaded.');
      if (request !== sequence.current) return;
      setBookings(rows);
      setSelected(current => current ? rows.find(row => row.id === current.id) || null : null);
      setError('');
    } catch (err) {
      if (request === sequence.current) setError(safeErrorMessage(err, 'Could not load appointments. Please retry.'));
    } finally {
      if (request === sequence.current) { setLoading(false); setRefreshing(false); }
    }
  }, [businessId]);
  useEffect(() => {
    setBookings([]); setSelected(null); setLoading(true);
    load();
    const sync = () => load();
    window.addEventListener('salon_bookings_changed', sync);
    return () => { sequence.current++; window.removeEventListener('salon_bookings_changed', sync); };
  }, [load]);
  const visible = useMemo(() => bookings.filter(booking => {
    const match = `${booking.bookingNumber} ${booking.customerName} ${booking.customerPhone} ${booking.serviceName}`.toLowerCase().includes(search.trim().toLowerCase());
    return match && (filter === 'ALL' || (filter === 'PAID' ? isBookingPaid(booking) : !isBookingPaid(booking)));
  }), [bookings, filter, search]);
  const dueCount = bookings.filter(booking => !isBookingPaid(booking)).length;
  const paid = isBookingPaid(selected);
  const amount = checkoutAmount(selected);
  const insufficientCash = method === 'CASH' && (!Number.isFinite(Number(cash)) || Number(cash) < amount || cash === '');
  function selectBooking(booking) {
    if (saving) return;
    setSelected(booking); setMethod('CASH'); setCash(String(checkoutAmount(booking))); setReference(''); setError('');
  }
  async function settle(event) {
    event.preventDefault();
    if (!selected || submitting.current || (!paid && insufficientCash)) return;
    submitting.current = true; setSaving(true); setError('');
    try {
      const result = unwrap(await httpClient.post(`/business/salon/bookings/${encodeURIComponent(selected.id)}/checkout`, { paymentMethod: method, ...(reference.trim() ? { transactionRef: reference.trim() } : {}) }));
      if (!result?.payment?.id) throw new Error('Payment was not confirmed. Please retry this appointment.');
      setReceipt(checkoutReceipt(result));
      setBookings(rows => rows.map(row => row.id === selected.id ? { ...row, ...result.booking, hasReceipt: true } : row));
      setSelected(current => ({ ...current, ...result.booking, hasReceipt: true }));
      window.dispatchEvent(new Event('salon_bookings_changed'));
      window.dispatchEvent(new Event('salon_payments_changed'));
    } catch (err) {
      setError(safeErrorMessage(err, 'Payment could not be confirmed. Retry this appointment; it will not be billed twice.'));
    } finally { submitting.current = false; setSaving(false); }
  }
  return <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto bg-slate-50 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3 shrink-0"><div><h1 className="text-xl font-bold text-slate-900">Counter Checkout</h1><p className="mt-1 text-sm text-slate-500">Choose a walk-in or booked appointment to load its bill.</p></div><button type="button" disabled={refreshing || loading || saving} onClick={() => { setRefreshing(true); load(); }} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />Refresh appointments</button></div>
    {error && <div role="alert" className="shrink-0 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
      <section aria-label="Appointments to bill" className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white">
        <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-bold text-slate-900"><CalendarDays className="h-5 w-5 text-emerald-700" />Appointments <CountBadge count={dueCount} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">{dueCount} unpaid</CountBadge></h2><select aria-label="Payment filter" value={filter} onChange={event => setFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"><option value="DUE">Unpaid</option><option value="PAID">Paid</option><option value="ALL">All appointments</option></select></div><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input aria-label="Search appointments" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search customer, phone, booking or service…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm" /></div></div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {loading ? <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Loading appointments…</div> : !visible.length ? <div className="py-16 text-center"><CalendarDays className="mx-auto h-10 w-10 text-slate-300" /><h3 className="mt-3 font-semibold text-slate-800">{search ? 'No matching appointments' : filter === 'DUE' ? 'No unpaid appointments' : 'No appointments found'}</h3><p className="mt-2 text-sm text-slate-500">Appointments created in Walk-in / Client Booking appear here.</p></div> : visible.map(booking => <button key={booking.id} type="button" disabled={saving} aria-pressed={selected?.id === booking.id} onClick={() => selectBooking(booking)} className={`w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${selected?.id === booking.id ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'}`}>
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-words font-bold text-slate-900">{booking.customerName}</p><p className="mt-1 text-xs text-slate-500">{booking.bookingNumber}{booking.source === 'WALK_IN' ? ' · Walk-in' : ''}</p></div><span className="shrink-0 font-bold text-slate-900">{money(booking.amount)}</span></div>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-700"><Scissors className="h-4 w-4 shrink-0 text-emerald-700" />{booking.serviceName}</p><div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{booking.bookingDate}</span><span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{booking.bookingTime}</span><span className={`ml-auto rounded-full px-2 py-1 font-semibold ${isBookingPaid(booking) ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{isBookingPaid(booking) ? 'Paid' : statusLabel(booking.status)}</span></div>
          </button>)}
        </div>
      </section>
      <section aria-label="Appointment bill" className="min-h-0 overflow-y-auto rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-100 p-5 font-bold text-slate-900"><Receipt className="h-5 w-5 text-emerald-700" />Appointment bill</div>
        {!selected ? <div className="px-6 py-20 text-center text-slate-500"><Receipt className="mx-auto h-12 w-12 text-slate-200" /><h2 className="mt-4 font-semibold text-slate-800">Select an appointment</h2><p className="mt-2 text-sm">Its customer, service, time, stylist and booked total will fill in automatically.</p></div> : <form onSubmit={settle} className="space-y-5 p-5">
          <div className="space-y-2 rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-emerald-700">{selected.bookingNumber}</p><p className="flex items-center gap-2 font-bold text-slate-900"><User className="h-4 w-4" />{selected.customerName}</p><p className="flex items-center gap-2 text-sm text-slate-500"><Phone className="h-4 w-4" />{selected.customerPhone || 'No phone added'}</p><p className="text-sm text-slate-600">{selected.bookingDate} · {selected.bookingTime}</p><p className="text-sm text-slate-600">Stylist: {selected.staffName || 'Any available stylist'}</p></div>
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><h3 className="font-semibold text-slate-900">{selected.serviceName}</h3><p className="mt-1 text-xs text-slate-500">{selected.durationMinutes} minutes · {(Array.isArray(selected.services) && selected.services.length > 0 ? selected.services.length : 1)} {(Array.isArray(selected.services) && selected.services.length > 1) ? 'services' : 'service'}</p></div><span className="font-semibold">{money(amount)}</span></div>
          <div><div className="flex justify-between text-lg font-bold text-slate-900"><span>Booked total</span><span>{money(amount)}</span></div><p className="mt-1 text-xs text-slate-500">Includes applicable GST already calculated for this appointment.</p></div>
          {paid ? <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800"><CheckCircle2 className="h-4 w-4" />Already paid · Amount due {money(0)}</div> : <fieldset disabled={saving} className="space-y-4"><legend className="mb-2 text-sm font-semibold text-slate-700">Payment collected by</legend><div className="grid grid-cols-3 gap-2">{[['CASH', 'Cash', Banknote], ['UPI_QR', 'UPI', QrCode], ['CARD', 'Card', CreditCard]].map(([value, label, Icon]) => <button key={value} type="button" aria-pressed={method === value} onClick={() => setMethod(value)} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold ${method === value ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}><Icon className="h-4 w-4" />{label}</button>)}</div>
            {method === 'CASH' ? <div><label className="block text-sm font-medium text-slate-700">Cash received<input aria-label="Cash received" type="number" min={amount} step="0.01" required value={cash} onChange={event => setCash(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5" /></label><p className={`mt-2 text-xs ${insufficientCash ? 'text-red-600' : 'text-slate-500'}`}>{insufficientCash ? 'Cash received must cover the booked total.' : `Change to return: ${money(Number(cash) - amount)}`}</p></div> : <label className="block text-sm font-medium text-slate-700">Transaction reference (optional)<input maxLength={128} value={reference} onChange={event => setReference(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5" /><span className="mt-2 block text-xs font-normal text-slate-500">Confirm the payment was received before recording it.</span></label>}
          </fieldset>}
          <button type="submit" disabled={saving || (paid ? !selected.hasReceipt : insufficientCash)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}{saving ? 'Confirming…' : paid ? selected.hasReceipt ? 'View receipt' : 'Already paid' : 'Record payment & finish visit'}</button>
        </form>}
      </section>
    </div>
    <CounterInvoiceReceiptModal isOpen={Boolean(receipt)} onClose={() => setReceipt(null)} lastInvoice={receipt} business={{ name: user?.business?.name || branch?.name, address: [branch?.addressLine1, branch?.city].filter(Boolean).join(', '), gstin: user?.business?.gstin || branch?.gstin }} onNextBill={() => { setReceipt(null); setSelected(null); setFilter('DUE'); }} />
  </div>;
}
