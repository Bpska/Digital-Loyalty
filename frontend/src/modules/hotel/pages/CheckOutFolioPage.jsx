import { stayDateLabel } from '../utils/staySchedule';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ReceiptIndianRupee,
  CreditCard,
  QrCode,
  Banknote,
  CheckCircle2,
  Printer,
  ChevronLeft,
  FileCheck,
  Building,
  User,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { vipPassApi } from '@/modules/loyalty/api/vipPassApi';
import { safeErrorMessage } from '@/core/api/apiError';

export default function CheckOutFolioPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const bookingId = id;
  const [property, setProperty] = useState({});

  const [booking, setBooking] = useState(null);
  const [folio, setFolio] = useState(null);
  const [error, setError] = useState('');

  const [activeFolioTab, setActiveFolioTab] = useState('MASTER');
  const [tenderMethod, setTenderMethod] = useState('UPI');
  const [tenderReceived, setTenderReceived] = useState('0');
  const [isSettled, setIsSettled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [vipPassUnlockedBanner, setVipPassUnlockedBanner] = useState(null);

  // VIP Pass checkout verification state
  const [vipPassNumber, setVipPassNumber] = useState('');
  const [vipLookup, setVipLookup] = useState(null);
  const [vipBusy, setVipBusy] = useState(false);
  const [vipError, setVipError] = useState('');
  const [vipOtpInfo, setVipOtpInfo] = useState(null);
  const [vipOtpCode, setVipOtpCode] = useState('');
  const [vipIdLast4, setVipIdLast4] = useState('');
  const [vipStaffConfirmed, setVipStaffConfirmed] = useState(false);

  const loadFolio = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bkRes, folioRes] = await Promise.all([
        hotelApi.getBookingDetail(bookingId),
        hotelApi.getFolio(bookingId),
      ]);
      if (!bkRes) {
        setError('Booking record not found.');
        setBooking(null);
        setFolio(null);
        return;
      }
      const prop = bkRes.propertyId ? await hotelApi.getProperty(bkRes.propertyId) || {} : {};
      setProperty(prop);
      const firstRoom = bkRes.rooms?.[0]?.assignment?.room;
      const resolvedBalance = Number(folioRes?.balance ?? bkRes.balanceAmount ?? bkRes.balanceDue ?? 0);
      setFolio(folioRes || null);
      setBooking({
        ...bkRes,
        id: bkRes.id || bookingId,
        guestName: bkRes.guestName || bkRes.customer?.name || 'Guest',
        phone: bkRes.guestPhone || '',
        email: bkRes.guestEmail || '',
        roomNumber: firstRoom?.number || bkRes.roomNumber || 'Unassigned',
        roomType: firstRoom?.roomType?.name || bkRes.roomType || '',
        checkInDate: stayDateLabel(bkRes, 'checkIn', prop.timeZone),
        checkOutDate: stayDateLabel(bkRes, 'checkOut', prop.timeZone),
        balanceDue: resolvedBalance,
      });
      setIsSettled(folioRes?.status === 'CLOSED' || bkRes.status === 'CHECKED_OUT');
      setTenderReceived(String(resolvedBalance));
    } catch (e) {
      setError(safeErrorMessage(e, 'Unable to load guest folio details.'));
      setBooking(null);
      setFolio(null);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadFolio();
  }, [loadFolio]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const allCharges = useMemo(
    () => (folio?.charges || []).filter((c) => !c.voidedAt),
    [folio],
  );
  const visibleCharges = useMemo(
    () =>
      activeFolioTab === 'SPLIT_CORP'
        ? allCharges.filter((c) => c.type !== 'ACCOMMODATION')
        : allCharges,
    [allCharges, activeFolioTab],
  );
  const folioPayments = folio?.payments || [];
  const taxableSum = visibleCharges.reduce((s, c) => s + Number(c.taxableValue ?? c.total ?? 0), 0);
  const taxSum = visibleCharges.reduce((s, c) => s + Number(c.taxAmount ?? 0), 0);
  const grossInvoiceTotal = Number(folio?.chargeTotal ?? taxableSum + taxSum);
  const totalPaid = Number(folio?.paymentTotal ?? folioPayments.reduce((s, p) => s + Number(p.amount || 0), 0));
  const netPayable = Math.max(0, Number(folio?.balance ?? booking?.balanceDue ?? 0));
  const changeDue = Math.max(0, Number(tenderReceived || 0) - netPayable);
  const invoiceNumber = folio?.folioNumber || booking?.bookingNumber || bookingId;

  const hasVipPassApplied = useMemo(
    () => allCharges.some((c) => c.sourceType === 'VIP_PASS'),
    [allCharges],
  );

  const handleVipLookup = async () => {
    if (!vipPassNumber.trim()) return;
    setVipBusy(true);
    setVipError('');
    setVipLookup(null);
    setVipOtpInfo(null);
    setVipOtpCode('');
    setVipIdLast4('');
    setVipStaffConfirmed(false);
    try {
      const res = await vipPassApi.lookupPass(vipPassNumber.trim(), Math.max(netPayable, grossInvoiceTotal));
      setVipLookup(res);
    } catch (err) {
      setVipError(safeErrorMessage(err, 'VIP Pass lookup failed.'));
    } finally {
      setVipBusy(false);
    }
  };

  const handleVipSendOtp = async () => {
    if (!vipLookup?.pass?.passNumber) return;
    setVipBusy(true);
    setVipError('');
    try {
      const res = await vipPassApi.sendVerificationOtp(vipLookup.pass.passNumber);
      setVipOtpInfo(res);
      showToast(`Verification OTP sent to ${res.sentToMasked}.`);
    } catch (err) {
      setVipError(safeErrorMessage(err, 'Failed to send verification OTP.'));
    } finally {
      setVipBusy(false);
    }
  };

  const handleVipRedeem = async () => {
    if (!vipLookup?.pass?.passNumber || !booking) return;
    setVipBusy(true);
    setVipError('');
    try {
      const res = await vipPassApi.redeemPass({
        passNumber: vipLookup.pass.passNumber,
        billAmount: Math.max(netPayable, grossInvoiceTotal),
        bookingId: booking.id,
        ...(folio?.id ? { folioId: folio.id } : {}),
        ...(vipOtpCode.trim() ? { otpCode: vipOtpCode.trim() } : {}),
        ...(vipIdLast4.trim() ? { idLast4: vipIdLast4.trim() } : {}),
        staffConfirmedIdentity: vipStaffConfirmed,
      });
      setVipLookup(null);
      setVipOtpInfo(null);
      setVipPassNumber('');
      await loadFolio();
      showToast(`VIP Pass ${res.passNumber} verified! -₹${Number(res.discountApplied).toLocaleString('en-IN')} deducted from folio.`);
    } catch (err) {
      setVipError(safeErrorMessage(err, 'Unable to verify and apply VIP Pass discount.'));
    } finally {
      setVipBusy(false);
    }
  };

  const handleFinalizeCheckout = async (e) => {
    e.preventDefault();
    if (!booking || isSubmitting) return;
    setError('');
    setIsSubmitting(true);
    try {
      if (netPayable > 0.01) {
        await hotelApi.addPayment(booking.id, {
          method: tenderMethod === 'CORP' ? 'BANK_TRANSFER' : tenderMethod,
          amount: Number(netPayable.toFixed(2)),
          reference: tenderMethod === 'CORP' ? 'Corporate / direct invoice settlement' : `Checkout settlement (${tenderMethod})`,
        });
      }
      const checkoutRes = await hotelApi.checkOutFolio(booking.id);
      await loadFolio();
      setIsSettled(true);
      if (checkoutRes?.vipPassUnlocked?.unlocked) {
        setVipPassUnlockedBanner(checkoutRes.vipPassUnlocked);
      }
      const awarded = checkoutRes?.loyaltyAwarded;
      if (checkoutRes?.vipPassUnlocked?.unlocked) {
        showToast(`VIP Pass Unlocked! Pass #${checkoutRes.vipPassUnlocked.passNumber} issued to ${checkoutRes.vipPassUnlocked.holderName}.`);
      } else if (awarded?.points > 0) {
        const unit = awarded.loyaltyType === 'STAMPS' ? 'stamp(s)' : 'loyalty points';
        showToast(`Folio ${invoiceNumber} settled · +${awarded.points} ${unit} awarded (Balance: ${awarded.balanceAfter}).`);
      } else {
        showToast(`Folio ${invoiceNumber} settled and guest checked out.`);
      }
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to finalize checkout.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="p-6 text-xs font-bold text-slate-500">Loading guest folio...</div>;
  if (!booking) {
    return (
      <div className="p-6 space-y-3">
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-800">
          {error || 'Booking or folio not found.'}
        </div>
        <Link to="/hotel/finance/guest-bills" className="text-xs font-bold text-teal-700 underline">
          Return to Guest Bills & Folios
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl border border-teal-500/30 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="h-5 w-5 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Breadcrumb & Nav */}
      <PageBreadcrumbTrail className="flex items-center gap-2 text-xs font-bold text-slate-500">
        <Link to={`/hotel/bookings/${booking.id}`} className="hover:text-slate-900 flex items-center gap-1">
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Back to Guest Dossier ({booking.id})</span>
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-mono">Folio Settlement & Invoice</span>
      </PageBreadcrumbTrail>

      {/* Main Folio Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-teal-500/20 text-teal-700 border border-teal-500/40 text-[10px] font-black uppercase px-2.5 py-0.5">
              GST Tax Folio
            </span>
            <span className="font-mono text-xs text-slate-600">Invoice: #{invoiceNumber}</span>
          </div>
          {error && (
            <div role="alert" className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800">
              {error}
            </div>
          )}
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 mt-1">
            Check-out & Settle Folio: {booking.guestName}
          </h1>
          <p className="text-xs text-slate-600">
            Room #{booking.roomNumber} • {booking.roomType} • Check-in: {booking.checkInDate} → Check-out: {booking.checkOutDate}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
          >
            <Printer className="h-4 w-4 text-slate-600" />
            <span>Print Tax Invoice</span>
          </button>
        </div>
      </div>

      {/* 2-Column Checkout Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Itemized GST Tax Invoice Breakdown */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 p-6 space-y-5">
            {/* Business Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900">{property.name || 'Hotel'}</h3>
                <p className="text-xs text-slate-500">{property.addressLine1 || ''}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-bold text-slate-600">
                  <span>GSTIN: {property.gstin || 'Not provided'}</span>
                  <span>•</span>
                  <span>State: {property.state || 'N/A'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black uppercase text-slate-400 block">Billed To Guest</span>
                <div className="text-sm font-extrabold text-slate-900">{booking.guestName}</div>
                <div className="text-xs text-slate-500">{booking.city || booking.phone || '—'}</div>
                <div className="text-[11px] text-slate-400 font-mono">Ref: {booking.bookingNumber || booking.id}</div>
              </div>
            </div>

            {/* Split Folio Tabs */}
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveFolioTab('MASTER')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black transition-all ${
                  activeFolioTab === 'MASTER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Folio A: Consolidated Stay & Incidentals
              </button>
              <button
                onClick={() => setActiveFolioTab('SPLIT_CORP')}
                className={`flex-1 rounded-lg py-1.5 text-xs font-black transition-all ${
                  activeFolioTab === 'SPLIT_CORP' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Folio B: Split Personal Items Only
              </button>
            </div>

            {/* Itemized Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    <th className="py-2">Item Details & Description</th>
                    <th className="py-2">SAC / HSN</th>
                    <th className="py-2">Tariff Base</th>
                    <th className="py-2">CGST (6%)</th>
                    <th className="py-2">SGST (6%)</th>
                    <th className="py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  {visibleCharges.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-400">No folio charges recorded for this tab.</td>
                    </tr>
                  ) : (
                    visibleCharges.map((c) => {
                      const base = Number(c.taxableValue ?? c.unitPrice ?? c.total ?? 0);
                      const tax = Number(c.taxAmount ?? 0);
                      const halfTax = (tax / 2).toFixed(2);
                      return (
                        <tr key={c.id}>
                          <td className="py-3 font-bold text-slate-900">{c.description}</td>
                          <td className="py-3 font-mono text-[10px] text-slate-500">{c.type === 'ACCOMMODATION' ? '996311' : '996331'}</td>
                          <td className="py-3">₹{base.toLocaleString('en-IN')}</td>
                          <td className="py-3 text-slate-500">₹{halfTax}</td>
                          <td className="py-3 text-slate-500">₹{halfTax}</td>
                          <td className="py-3 font-black text-slate-900 text-right">₹{Number(c.total || 0).toLocaleString('en-IN')}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Calculations Ledger */}
            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs font-bold text-slate-600">
              <div className="flex items-center justify-between">
                <span>Taxable Amount (Excl. Tax)</span>
                <span>₹{taxableSum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Central GST (CGST)</span>
                <span>₹{(taxSum / 2).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>State GST (SGST)</span>
                <span>₹{(taxSum / 2).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-sm font-black text-slate-900 border-t border-slate-100 pt-1.5">
                <span>Gross Invoice Total</span>
                <span>₹{grossInvoiceTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-black text-emerald-700">
                <span>Payments &amp; Advances Recorded</span>
                <span>-₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between text-base font-black text-slate-900 border-t-2 border-slate-900 pt-2">
                <span>Net Balance Payable to Settle</span>
                <span className={netPayable > 0 ? 'text-rose-600 text-lg' : 'text-emerald-700 text-lg'}>
                  ₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Payment Tender & Checkout Execution */}
        <div className="lg:col-span-5 space-y-4">
          {vipPassUnlockedBanner && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-900 to-teal-800 p-4 text-white shadow-lg border border-amber-400/40">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase">
                <Sparkles className="h-4 w-4" />
                <span>VIP Pass Unlocked!</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-emerald-50">
                Pass <span className="font-mono font-black text-amber-200">{vipPassUnlockedBanner.passNumber}</span> ({vipPassUnlockedBanner.passName}) has been issued to <strong>{vipPassUnlockedBanner.holderName}</strong>!
              </p>
            </div>
          )}

          {!isSettled && (
            <div className="rounded-2xl bg-white shadow-sm border border-emerald-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  <h3 className="text-sm font-black text-slate-900">Apply VIP Pass Discount</h3>
                </div>
                {hasVipPassApplied && (
                  <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5">
                    Applied
                  </span>
                )}
              </div>

              {hasVipPassApplied ? (
                <p className="text-xs font-semibold text-emerald-700">
                  A verified VIP Pass discount has already been deducted from this folio.
                </p>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={vipPassNumber}
                      onChange={(e) => setVipPassNumber(e.target.value.toUpperCase())}
                      placeholder="Enter Pass # (HLP-26-XXXXXX)"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-black uppercase focus:border-emerald-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={vipBusy || !vipPassNumber.trim()}
                      onClick={handleVipLookup}
                      className="rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-black text-white"
                    >
                      Verify #
                    </button>
                  </div>

                  {vipError && (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-700">
                      {vipError}
                    </div>
                  )}

                  {vipLookup && (
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-slate-900">{vipLookup.holder.name}</span>
                        <span className="font-mono text-[11px] font-black text-emerald-800">{vipLookup.pass.passNumber}</span>
                      </div>
                      <div className="text-[11px] font-semibold text-slate-600">
                        Holder Phone: {vipLookup.holder.phone || vipLookup.holder.maskedPhone || '—'} ·{' '}
                        {vipLookup.discountPreview?.eligible
                          ? `Discount: ₹${vipLookup.discountPreview.discountAmount.toLocaleString('en-IN')}`
                          : vipLookup.discountPreview?.reason || 'Check bill eligibility'}
                      </div>
                      <button
                        type="button"
                        disabled={vipBusy}
                        onClick={handleVipSendOtp}
                        className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white py-1.5 text-[11px] font-black"
                      >
                        Send 6-Digit Verification OTP to Original Holder
                      </button>
                      {vipOtpInfo && (
                        <div className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
                          OTP sent to {vipOtpInfo.sentToMasked}.
                          {vipOtpInfo.devOtpCode ? <span className="ml-1 font-mono text-slate-900">Dev OTP: {vipOtpInfo.devOtpCode}</span> : null}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          value={vipOtpCode}
                          onChange={(e) => setVipOtpCode(e.target.value)}
                          placeholder="6-digit OTP"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                        />
                        <input
                          type="text"
                          maxLength={8}
                          value={vipIdLast4}
                          onChange={(e) => setVipIdLast4(e.target.value)}
                          placeholder="ID Last 4 (fallback)"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={vipStaffConfirmed}
                          onChange={(e) => setVipStaffConfirmed(e.target.checked)}
                          className="h-3.5 w-3.5 rounded accent-emerald-600"
                        />
                        <span>Confirmed original pass holder identity</span>
                      </label>
                      <button
                        type="button"
                        disabled={vipBusy}
                        onClick={handleVipRedeem}
                        className="w-full rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 py-2 text-xs font-black text-white"
                      >
                        {vipBusy ? 'Applying...' : 'Verify & Apply VIP Pass Discount'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <div className="rounded-2xl bg-white shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Payment Settlement Tender</h3>
              <span className="rounded-full bg-rose-100 text-rose-800 text-[10px] font-black px-2.5 py-0.5">
                Due: ₹{netPayable}
              </span>
            </div>

            {isSettled ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h4 className="text-lg font-black text-emerald-900">Check-out Completed!</h4>
                <p className="text-xs font-semibold text-emerald-800">
                  Folio #{invoiceNumber} settled with ₹{netPayable.toLocaleString('en-IN')} via {tenderMethod}. Room #{booking.roomNumber} has been marked for housekeeping turnover.
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => setShowPrintModal(true)}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                  >
                    View / Print GST Invoice
                  </button>
                  <Link
                    to="/hotel/front-desk"
                    className="w-full rounded-xl border border-emerald-300 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    Return to Front Desk Matrix
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFinalizeCheckout} className="space-y-4">
                {/* Method selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Select Tender Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'UPI', label: 'UPI QR Intent', icon: QrCode },
                      { id: 'CARD', label: 'Card Swipe / POS', icon: CreditCard },
                      { id: 'CASH', label: 'Cash Tender', icon: Banknote },
                      { id: 'CORP', label: 'Bill to Company', icon: Building }
                    ].map((m) => {
                      const Icon = m.icon;
                      const active = tenderMethod === m.id;
                      return (
                        <button
                          type="button"
                          key={m.id}
                          onClick={() => setTenderMethod(m.id)}
                          className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                            active
                              ? 'bg-teal-600 border-teal-600 text-white shadow-sm'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* UPI Intent Display */}
                {tenderMethod === 'UPI' && (
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center space-y-2">
                    <div className="h-28 w-28 bg-white mx-auto rounded-lg p-2 border border-slate-200 flex items-center justify-center">
                      <QrCode className="h-20 w-20 text-slate-800" />
                    </div>
                    <div className="text-xs font-black text-slate-900">
                      Collect ₹{netPayable.toLocaleString('en-IN')} via UPI
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Booking Ref: {booking.bookingNumber || booking.id}
                    </div>
                  </div>
                )}

                {/* Cash Tender Calculator */}
                {tenderMethod === 'CASH' && (
                  <div className="space-y-3 rounded-xl bg-slate-50 p-3 border border-slate-200">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Cash Received (₹)</label>
                      <input
                        type="number"
                        value={tenderReceived}
                        onChange={(e) => setTenderReceived(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-black text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500">Change Due to Return:</span>
                      <span className="text-sm font-black text-emerald-700">₹{changeDue}</span>
                    </div>
                  </div>
                )}

                {/* Finalize Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 py-3 text-sm font-black text-white shadow-lg shadow-teal-600/20 transition-all"
                >
                  <ReceiptIndianRupee className="h-4 w-4" />
                  <span>{isSubmitting ? 'Settling...' : 'Settle Folio & Complete Check-out'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Printable Invoice Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Tax Invoice Receipt</h3>
                <p className="text-xs text-slate-500">KLYRO Hotel Management • SAC 996311</p>
              </div>
              <button
                onClick={() => setShowPrintModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* Receipt Preview */}
            <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50/50 space-y-4 font-mono text-xs">
              <div className="text-center border-b border-dashed border-slate-300 pb-3 space-y-1">
                <div className="font-black text-base text-slate-900">{property.name || 'Hotel'}</div>
                <div className="text-[11px] text-slate-500">{property.addressLine1 || ''}</div>
                <div className="text-[11px] font-bold text-slate-700">GSTIN: {property.gstin || 'Not provided'}</div>
                <div className="text-xs font-black text-teal-800">TAX INVOICE #{invoiceNumber}</div>
              </div>

              <div className="flex justify-between border-b border-dashed border-slate-300 pb-3">
                <div>
                  <div>Guest: {booking.guestName}</div>
                  <div>Phone: {booking.phone || '—'}</div>
                  <div>Room: #{booking.roomNumber} ({booking.roomType || 'Standard'})</div>
                </div>
                <div className="text-right">
                  <div>Date: {new Date().toLocaleDateString('en-IN')}</div>
                  <div>Check-in: {booking.checkInDate}</div>
                  <div>Check-out: {booking.checkOutDate}</div>
                </div>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                {allCharges.map((c) => (
                  <div key={c.id} className="flex justify-between font-bold">
                    <span>{c.description}</span>
                    <span>₹{Number(c.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
                <div className="flex justify-between">
                  <span>Gross Total</span>
                  <span>₹{grossInvoiceTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Total Paid</span>
                  <span>-₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm font-black pt-1">
                  <span>Balance ({tenderMethod})</span>
                  <span>₹{netPayable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2">
                Thank you for staying at {property.name || 'our hotel'}{property.city ? `, ${property.city}` : ''}.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowPrintModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={() => {
                  showToast('Sending to front desk thermal / A4 printer...');
                  setShowPrintModal(false);
                }}
                className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-extrabold text-white shadow-md hover:bg-teal-500 flex items-center gap-1.5"
              >
                <Printer className="h-4 w-4" />
                <span>Print Document</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
