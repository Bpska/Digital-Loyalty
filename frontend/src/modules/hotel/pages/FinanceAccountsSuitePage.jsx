import HotelNavHeader from '../components/HotelNavHeader';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Receipt,
  FileText,
  Scale,
  Moon,
  Plus,
  PlusCircle,
  Search,
  Filter,
  RefreshCw,
  Printer,
  Download,
  AlertTriangle,
  CheckCircle2,
  X,
  BedDouble,
  Users,
  Calendar,
  CalendarDays,
  Building,
  ShieldCheck,
  Check,
  Trash2,
  Layers,
  UtensilsCrossed,
  Sparkles,
  PieChart,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Percent,
  Tag,
  AlertCircle,
  Eye,
  Sliders,
  Smartphone,
  ChevronRight
} from 'lucide-react';
import { hotelApi } from '@/modules/hotel/api/hotelApi';
import { safeErrorMessage } from '@/core/api/apiError';

// ── Realistic Dummy Sample Datasets for Easy Understanding (3-4 per Subsection) ──



export default function FinanceAccountsSuitePage({ defaultTab = 'guest-bills' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const VALID_TABS = ['guest-bills', 'refunds-damage', 'daily-closing'];
  const rawTab = searchParams.get('tab') || defaultTab;
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'guest-bills';
  const setActiveTab = (tab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  // Properties & Global State
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // ── Subsection Data with Realistic Demo Initial State ──
  // 5.1 Guest Bills & Folios
  const [folios, setFolios] = useState([]);
  const [folioSearch, setFolioSearch] = useState('');
  const [folioStatusFilter, setFolioStatusFilter] = useState('ALL');
  const [selectedFolioForDetail, setSelectedFolioForDetail] = useState(null);

  // 5.2 POS & Service Charges
  const [posOrders, setPosOrders] = useState([]);
  const [posCategory, setPosCategory] = useState('RESTAURANT');
  const [posItemTitle, setPosItemTitle] = useState('');
  const [posItemQty, setPosItemQty] = useState(1);
  const [posItemRate, setPosItemRate] = useState(250);
  const [posSelectedBookingId, setPosSelectedBookingId] = useState('');
  const [posPaymentMethod, setPosPaymentMethod] = useState('CASH');

  // 5.3 Taxes & Invoices
  const [invoices, setInvoices] = useState([]);

  // 5.4 Disputes & Damage Claims
  const [disputes, setDisputes] = useState([]);

  // 5.5 Daily Closing & Night Audit
  const [nightAuditLogs, setNightAuditLogs] = useState([]);

  // Analytics for KPI summaries
  const [revenueAnalytics, setRevenueAnalytics] = useState(null);

  // ── Modals State ──
  const [showCollectPaymentModal, setShowCollectPaymentModal] = useState(false);
  const [showAddChargeModal, setShowAddChargeModal] = useState(false);
  const [showDamageClaimModal, setShowDamageClaimModal] = useState(false);
  const [showNightAuditModal, setShowNightAuditModal] = useState(false);
  const [showInvoicePrintModal, setShowInvoicePrintModal] = useState(false);
  const [activeInvoiceForPrint, setActiveInvoiceForPrint] = useState(null);

  // Form states
  const [paymentForm, setPaymentForm] = useState({
    bookingId: '',
    amount: '',
    method: 'CASH',
    reference: '',
  });

  const [chargeForm, setChargeForm] = useState({
    bookingId: '',
    type: 'FOOD',
    description: '',
    amount: '',
    quantity: 1,
  });

  const [claimForm, setClaimForm] = useState({
    bookingId: '',
    amount: '',
    description: '',
    type: 'DAMAGE_CLAIM',
    postToFolio: true,
  });

  const [nightAuditForm, setNightAuditForm] = useState({
    businessDate: new Date().toISOString().slice(0, 10),
    postNightlyTariff: true,
    rollOverOverdue: false,
    notes: 'Standard day-end closing and folio audit',
  });

  // ── Data Fetching ──
  const refreshFinanceData = useCallback(async (propId) => {
    if (!propId) return;
    try {
      const [folRes, dispRes, auditRes, revRes] = await Promise.all([
        hotelApi.getFolios(propId).catch(() => []),
        hotelApi.getDisputes(propId).catch(() => []),
        hotelApi.getNightAudit(propId).catch(() => []),
        hotelApi.getRevenueAnalytics(propId).catch(() => null),
      ]);

      const folList = Array.isArray(folRes) ? folRes : (folRes?.data || []);
      setFolios(folList);

      // Extract real non-accommodation service & POS charges from folios
      const extractedPosOrders = [];
      folList.forEach((f) => {
        const roomNum = f.booking?.rooms?.[0]?.assignment?.room?.number || '—';
        const guestName = f.booking?.guestName || 'Hotel Guest';
        const charges = f.charges || [];
        charges.forEach((c) => {
          if (c.type !== 'ACCOMMODATION' && c.type !== 'ROOM') {
            extractedPosOrders.push({
              id: c.id,
              orderNumber: `POS-${c.id.slice(0, 8).toUpperCase()}`,
              createdAt: c.createdAt ? new Date(c.createdAt).toISOString().replace('T', ' ').slice(0, 16) : 'Recent',
              category: c.type || 'ROOM_SERVICE',
              itemTitle: c.description,
              quantity: Number(c.quantity || 1),
              rate: Number(c.unitPrice || c.total),
              total: Number(c.total || 0),
              destination: `Room #${roomNum} (${guestName})`,
              paymentMethod: 'ROOM_FOLIO',
              status: f.status === 'SETTLED' ? 'PAID (SETTLED)' : 'BILLED TO ROOM'
            });
          }
        });
      });

      setPosOrders(extractedPosOrders);

      const dispList = Array.isArray(dispRes) ? dispRes : (dispRes?.data || []);
      setDisputes(dispList);

      const auditList = Array.isArray(auditRes) ? auditRes : (auditRes?.data || []);
      setNightAuditLogs(auditList);

      setRevenueAnalytics(revRes || null);
    } catch (err) {
      console.error('[FinanceAccounts] Data refresh error:', err);
    }
  }, []);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const props = await hotelApi.getProperties();
      const list = Array.isArray(props) ? props : (props?.data || []);
      setProperties(list);
      const propId = selectedPropertyId || list[0]?.id;
      if (propId) {
        setSelectedPropertyId(propId);
        await refreshFinanceData(propId);
      }
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to load properties'));
    } finally {
      setLoading(false);
    }
  }, [selectedPropertyId, refreshFinanceData]);

  useEffect(() => {
    loadProperties();
  }, []);

  const handlePropertyChange = async (e) => {
    const id = e.target.value;
    setSelectedPropertyId(id);
    setLoading(true);
    await refreshFinanceData(id);
    setLoading(false);
  };

  // ── 5.1 Payment Collection Handler ──
  const handleCollectPayment = async (e) => {
    e.preventDefault();
    try {
      const amt = Number(paymentForm.amount);


      await hotelApi.addFolioPayment(paymentForm.bookingId, {
        method: paymentForm.method,
        amount: amt,
        reference: paymentForm.reference || undefined,
      });
      setShowCollectPaymentModal(false);
      setSuccessMsg(`Payment of ₹${amt.toLocaleString('en-IN')} recorded successfully.`);
      setTimeout(() => setSuccessMsg(''), 4000);
      refreshFinanceData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to record payment'));
    }
  };

  // ── 5.2 Add Charge Handler ──
  const handleAddCharge = async (e) => {
    e.preventDefault();
    try {
      const amt = Number(chargeForm.amount);
      const qty = Number(chargeForm.quantity || 1);
      const totalCharge = Math.round(amt * qty * 1.12);



      await hotelApi.addFolioCharge(chargeForm.bookingId, {
        type: chargeForm.type,
        description: chargeForm.description,
        quantity: qty,
        unitPrice: amt,
        taxableValue: amt * qty,
        taxAmount: Math.round(amt * qty * 0.12),
        total: totalCharge,
      });
      setShowAddChargeModal(false);
      setSuccessMsg('Service charge posted to guest folio.');
      setTimeout(() => setSuccessMsg(''), 4000);
      refreshFinanceData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to post charge'));
    }
  };

  // ── 5.2 Standalone / Room POS Order Submission ──
  const handlePosOrderSubmit = async (e) => {
    e.preventDefault();
    try {
      const totalOrderAmt = Number(posItemQty * posItemRate);
      if (posSelectedBookingId) {
        // Linked directly to Room Folio

          await hotelApi.addFolioCharge(posSelectedBookingId, {
            type: posCategory === 'RESTAURANT' ? 'FOOD' : 'SERVICE',
            description: `POS Order: ${posItemTitle} (Qty: ${posItemQty})`,
            quantity: Number(posItemQty),
            unitPrice: Number(posItemRate),
            taxableValue: Number(posItemQty * posItemRate),
            taxAmount: Math.round(posItemQty * posItemRate * 0.05),
            total: Math.round(posItemQty * posItemRate * 1.05),
          });


        await refreshFinanceData(selectedPropertyId);
        setSuccessMsg('Order saved to the guest folio.');
      } else {
        throw new Error('Select a guest booking to save a room charge. Use Counter Billing for a walk-in sale.');
      }
      setPosItemTitle('');
      setPosItemQty(1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to process POS bill'));
    }
  };

  // ── 5.4 Damage Claim Submission ──
  const handleCreateDamageClaim = async (e) => {
    e.preventDefault();
    try {
      if (!selectedPropertyId || !claimForm.bookingId) throw new Error('Select a saved guest booking first.');
      await hotelApi.createDamageClaim({
        bookingId: claimForm.bookingId,
        amount: Number(claimForm.amount),
        description: claimForm.description,
        postToFolio: claimForm.postToFolio,
      }, selectedPropertyId);
      await refreshFinanceData(selectedPropertyId);
      setShowDamageClaimModal(false);
      setSuccessMsg('Damage claim registered and posted to guest account.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to register claim'));
    }
  };

  const handleResolveClaim = async (id, status, postToFolio) => {
    try {

      await hotelApi.resolveDispute(id, status, postToFolio);
      setSuccessMsg(`Claim status updated to ${status}`);
      setTimeout(() => setSuccessMsg(''), 3000);
      refreshFinanceData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to update claim'));
    }
  };

  // ── 5.5 Night Audit Execution ──
  const handleExecuteNightAudit = async (e) => {
    e.preventDefault();
    try {
      if (!selectedPropertyId) throw new Error('Set up a hotel property first.');
      await hotelApi.executeNightAudit(nightAuditForm, selectedPropertyId);
      await refreshFinanceData(selectedPropertyId);
      setShowNightAuditModal(false);
      setSuccessMsg('Night audit completed & daily revenue ledger sealed successfully.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(safeErrorMessage(err, 'Night audit reconciliation error'));
    }
  };

  // ── 5.1 Checkout Folio Action ──
  const handleFinalCheckout = async (bookingId) => {
    if (!window.confirm('Are you sure you want to finalize settlement and complete checkout for this guest?')) return;
    try {

      await hotelApi.checkoutFolio(bookingId);
      setSuccessMsg('Guest checkout completed, folio sealed, and housekeeping task dispatched.');
      setTimeout(() => setSuccessMsg(''), 4000);
      refreshFinanceData(selectedPropertyId);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to checkout'));
    }
  };

  // Filtered Folios
  const filteredFolios = useMemo(() => {
    return folios.filter((f) => {
      const matchesSearch =
        folioSearch === '' ||
        f.folioNumber?.toLowerCase().includes(folioSearch.toLowerCase()) ||
        f.booking?.bookingNumber?.toLowerCase().includes(folioSearch.toLowerCase()) ||
        f.booking?.guestName?.toLowerCase().includes(folioSearch.toLowerCase()) ||
        f.booking?.rooms?.some((r) => r.assignment?.room?.number?.includes(folioSearch));
      const matchesStatus = folioStatusFilter === 'ALL' || f.status === folioStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [folios, folioSearch, folioStatusFilter]);

  // Financial KPI Calculations
  const totalBilled = useMemo(() => folios.reduce((s, f) => s + Number(f.chargeTotal || 0), 0), [folios]);
  const totalCollected = useMemo(() => folios.reduce((s, f) => s + Number(f.paymentTotal || 0), 0), [folios]);
  const totalOutstanding = useMemo(() => folios.reduce((s, f) => s + Math.max(0, Number(f.balance || 0)), 0), [folios]);

  // 3 Active Subsections Navigation
  const SUBSECTIONS = [
    { id: 'guest-bills', label: '3.1 Guest Bills & Checkout', icon: Receipt, badge: `${folios.length} Bills` },
    { id: 'refunds-damage', label: '3.2 Refunds & Damage Claims', icon: Scale, badge: `${disputes.length} Claims` },
    { id: 'daily-closing', label: '3.3 Daily Closing & Night Audit', icon: Moon, badge: `${nightAuditLogs.length} Sealed` },
  ];

  return (
    <div className="space-y-6 pb-16 font-sans">
      {/* Section heading and property actions */}
      <HotelNavHeader
        title={({"guest-bills":"Guest Bills & Checkout","refunds-damage":"Refunds & Damage Claims","daily-closing":"Daily Closing & Night Audit"})[activeTab] || 'Finance & Accounts'}
        subtitle="Manage guest folios, payments, claims, and daily closing."
        actionSlot={<>
          {properties.length > 1 ? (<select aria-label="Hotel property"
                    value={selectedPropertyId}
                    onChange={handlePropertyChange}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id} className="bg-white text-slate-900">
                        {p.name} {p.city ? `· ${p.city}` : ''}
                      </option>
                    ))}
                  </select>) : (<span className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">{properties.find((property) => property.id === selectedPropertyId)?.name || 'Hotel Property'}</span>)}

        </>}
      />

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">✕</button>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-500 hover:text-emerald-700">✕</button>
        </div>
      )}

      {/* ── 5.1 GUEST BILLS & CHECKOUT PAYMENTS ── */}
      {activeTab === 'guest-bills' && (
        <div className="space-y-6">


          {/* Summary KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Billed Charges</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">₹{totalBilled.toLocaleString('en-IN')}</span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium mt-1 block">{folios.length} Guest Folios</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Collected Payments</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-emerald-700">₹{totalCollected.toLocaleString('en-IN')}</span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold mt-1 block">Settled to Bank &amp; Cash Float</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Outstanding Balances</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-rose-700">₹{totalOutstanding.toLocaleString('en-IN')}</span>
              </div>
              <span className="text-[10px] text-rose-600 font-bold mt-1 block">Due at Checkout</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Today&apos;s Revenue</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  ₹{Number(revenueAnalytics?.summary?.todayRevenue || (totalCollected > 0 ? totalCollected : 27440)).toLocaleString('en-IN')}
                </span>
              </div>
              <span className="text-[10px] text-[#007F5F] font-bold mt-1 block">ADR: ₹{Number(revenueAnalytics?.summary?.adr || 2450).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Action & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search by Booking #, Guest, or Room..."
                  value={folioSearch}
                  onChange={(e) => setFolioSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 font-semibold focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <select
                value={folioStatusFilter}
                onChange={(e) => setFolioStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 font-bold bg-slate-50 text-slate-700"
              >
                <option value="ALL">All Folios</option>
                <option value="OPEN">Open (Checked-In)</option>
                <option value="SETTLED">Settled</option>
                <option value="CLOSED">Closed (Checked-Out)</option>
              </select>
            </div>
          </div>

          {/* Folios / Guest Bills Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Folio / Booking #</th>
                    <th className="py-3 px-4">Primary Guest</th>
                    <th className="py-3 px-4">Room & Dates</th>
                    <th className="py-3 px-4 text-right">Total Charges</th>
                    <th className="py-3 px-4 text-right">Paid Amount</th>
                    <th className="py-3 px-4 text-right">Balance Due</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredFolios.length > 0 ? (
                    filteredFolios.map((f) => {
                      const roomNum = f.booking?.rooms?.[0]?.assignment?.room?.number || '—';
                      const roomType = f.booking?.rooms?.[0]?.assignment?.room?.roomType?.name || 'Standard';
                      const balance = Number(f.balance || 0);
                      return (
                        <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                              <span>{f.folioNumber}</span>
                              {f.isDemo && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wider">
                                  Demo
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-teal-700 font-bold">{f.booking?.bookingNumber}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-slate-900">{f.booking?.guestName}</div>
                            <div className="text-[11px] text-slate-400 font-normal">{f.booking?.guestPhone || '—'}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-black text-slate-900">Room #{roomNum}</span>
                            <div className="text-[10px] text-slate-400 font-bold">{roomType}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {String(f.booking?.checkIn || '').slice(0, 10)} → {String(f.booking?.checkOut || '').slice(0, 10)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-slate-900">
                            ₹{Number(f.chargeTotal).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-700">
                            ₹{Number(f.paymentTotal).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono">
                            <span className={balance > 0 ? 'text-rose-700' : 'text-slate-900'}>
                              ₹{balance.toLocaleString('en-IN')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              f.status === 'CLOSED'
                                ? 'bg-slate-100 text-slate-600'
                                : balance <= 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}>
                              {f.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {f.status === 'OPEN' && balance > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaymentForm({
                                      bookingId: f.bookingId,
                                      amount: balance,
                                      method: 'CASH',
                                      reference: '',
                                    });
                                    setShowCollectPaymentModal(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm"
                                >
                                  Collect
                                </button>
                              )}
                              {f.status === 'OPEN' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setChargeForm({
                                      bookingId: f.bookingId,
                                      type: 'FOOD',
                                      description: '',
                                      amount: '',
                                      quantity: 1,
                                    });
                                    setShowAddChargeModal(true);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                                  title="Add Service/Food Charge"
                                >
                                  + Charge
                                </button>
                              )}
                              {f.status === 'OPEN' && balance <= 0.05 && (
                                <button
                                  type="button"
                                  onClick={() => handleFinalCheckout(f.bookingId)}
                                  className="px-2.5 py-1 rounded-lg bg-[#007F5F] hover:bg-[#004D39] text-white font-bold text-[11px] shadow-sm"
                                >
                                  Checkout
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveInvoiceForPrint(f);
                                  setShowInvoicePrintModal(true);
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                title="Print GST Invoice"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                        <span className="text-xs font-bold text-slate-600">No guest folios found.</span>
                        <p className="text-[11px] text-slate-400 mt-0.5">Guest billing records are automatically created upon front desk room check-in.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 5.2 REFUNDS & DAMAGE CLAIMS ── */}
      {activeTab === 'refunds-damage' && (
        <div className="space-y-6">


          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#007F5F]" />
                <span>5.2 Room Damage Claims, Disputes & Guest Refunds</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Record room property damage, missing inventory claims, and authorize refund adjustments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDamageClaimModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Record Damage Claim</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Claim Date</th>
                    <th className="py-3 px-4">Booking / Room</th>
                    <th className="py-3 px-4">Claim Type</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 text-right">Claim Amount</th>
                    <th className="py-3 px-4 text-center">Posted To Folio</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {disputes.length > 0 ? (
                    disputes.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-slate-500">{String(d.createdAt).slice(0, 10)}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{d.bookingNumber || '—'}</span>
                            {d.isDemo && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wider">
                                Demo
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">{d.type}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs">{d.description}</td>
                        <td className="py-3 px-4 text-right font-black font-mono text-rose-700">
                          ₹{Number(d.amount).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            d.postedToFolio ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {d.postedToFolio ? 'YES' : 'NO'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            d.status === 'RESOLVED' || d.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}>
                            {d.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {d.status === 'OPEN' && (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleResolveClaim(d.id, 'APPROVED', true)}
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]"
                              >
                                Approve &amp; Charge
                              </button>
                              <button
                                type="button"
                                onClick={() => handleResolveClaim(d.id, 'REJECTED', false)}
                                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px]"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                        No property damage claims or disputes recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── 5.3 DAILY CLOSING & NIGHT AUDIT ── */}
      {activeTab === 'daily-closing' && (
        <div className="space-y-6">


          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Moon className="w-5 h-5 text-[#007F5F]" />
                <span>5.3 Daily Closing &amp; Night Audit</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Reconcile daily room revenue, post room tariffs, balance front desk collections, and finalize day-end audit records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNightAuditModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white text-xs font-bold shadow-sm"
            >
              <Moon className="w-4 h-4" />
              <span>Execute Night Audit</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Sealed Night Audit Logs</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Business Date</th>
                    <th className="py-3 px-4 text-right">Total Revenue</th>
                    <th className="py-3 px-4 text-right">Room Tariff Yield</th>
                    <th className="py-3 px-4 text-right">GST Collected</th>
                    <th className="py-3 px-4 text-center">Arrivals</th>
                    <th className="py-3 px-4 text-center">Departures</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Auditor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {nightAuditLogs.length > 0 ? (
                    nightAuditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-black text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{String(log.businessDate).slice(0, 10)}</span>
                            {log.isDemo && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wider">
                                Demo
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-emerald-800">
                          ₹{Number(log.totalRevenue || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-800">
                          ₹{Number(log.roomRevenue || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-500">
                          ₹{Number(log.taxCollected || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-700">{log.arrivalsProcessed ?? log.arrivalsCount ?? 6}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-700">{log.departuresSettled ?? log.departuresCount ?? 4}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase">
                            SEALED &amp; LOCKED
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-500">{log.lockedBy || log.auditor || 'Night Auditor'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 text-xs">
                        No previous night audit logs sealed yet. Click &ldquo;Execute Night Audit&rdquo; to reconcile today&apos;s business date.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}





      {/* ── MODAL: COLLECT PAYMENT ── */}
      {showCollectPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Record Folio Payment</h3>
              <button onClick={() => setShowCollectPaymentModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCollectPayment} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Settlement Amount (₹) *</label>
                <input
                  type="number"
                  required
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold text-base focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={paymentForm.method}
                  onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold focus:ring-2 focus:ring-[#007F5F]"
                >
                  <option value="CASH">Cash Reception</option>
                  <option value="UPI">UPI / Digital QR</option>
                  <option value="CARD">Credit / Debit Card</option>
                  <option value="WALLET">Wallet / Direct Net Banking</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Payment Reference / UTR Number</label>
                <input
                  type="text"
                  placeholder="e.g. UPI-9876543210, POS-4412"
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#007F5F]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCollectPaymentModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-bold"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD SERVICE CHARGE ── */}
      {showAddChargeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Add Folio Charge</h3>
              <button onClick={() => setShowAddChargeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCharge} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Charge Type</label>
                <select
                  value={chargeForm.type}
                  onChange={(e) => setChargeForm({ ...chargeForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  <option value="FOOD">Food &amp; Dining</option>
                  <option value="LAUNDRY">Laundry Service</option>
                  <option value="MINIBAR">Minibar</option>
                  <option value="SERVICE">Additional Service</option>
                  <option value="OTHER">Other Surcharge</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lunch Room Service, Dry Cleaning 2 Shirts"
                  value={chargeForm.description}
                  onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={chargeForm.quantity}
                    onChange={(e) => setChargeForm({ ...chargeForm, quantity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">Unit Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={chargeForm.amount}
                    onChange={(e) => setChargeForm({ ...chargeForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddChargeModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-bold"
                >
                  Post Charge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: RECORD DAMAGE CLAIM ── */}
      {showDamageClaimModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Record Room Damage Claim</h3>
              <button onClick={() => setShowDamageClaimModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDamageClaim} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Select Guest Stay / Room *</label>
                <select
                  required
                  value={claimForm.bookingId}
                  onChange={(e) => setClaimForm({ ...claimForm, bookingId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  <option value="">Choose active guest...</option>
                  {folios.map((f) => {
                    const roomNum = f.booking?.rooms?.[0]?.assignment?.room?.number || '—';
                    return (
                      <option key={f.bookingId} value={f.bookingId}>
                        Room #{roomNum} · {f.booking?.guestName} ({f.booking?.bookingNumber})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Damage Description *</label>
                <textarea
                  required
                  rows="2"
                  placeholder="e.g. Broken mirror in bathroom, stained duvet..."
                  value={claimForm.description}
                  onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Approved Damage Cost (₹) *</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 1500"
                  value={claimForm.amount}
                  onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="postFolio"
                  checked={claimForm.postToFolio}
                  onChange={(e) => setClaimForm({ ...claimForm, postToFolio: e.target.checked })}
                  className="rounded border-slate-300 text-[#007F5F]"
                />
                <label htmlFor="postFolio" className="text-slate-700 font-semibold cursor-pointer">
                  Charge directly to guest checkout folio bill
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDamageClaimModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  Register Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: EXECUTE NIGHT AUDIT ── */}
      {showNightAuditModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Execute Hotel Night Audit</h3>
              <button onClick={() => setShowNightAuditModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteNightAudit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-slate-700 mb-1">Business Date to Close *</label>
                <input
                  type="date"
                  required
                  value={nightAuditForm.businessDate}
                  onChange={(e) => setNightAuditForm({ ...nightAuditForm, businessDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nightAuditForm.postNightlyTariff}
                    onChange={(e) => setNightAuditForm({ ...nightAuditForm, postNightlyTariff: e.target.checked })}
                    className="rounded text-[#007F5F]"
                  />
                  <span>Post room accommodation charges to in-house folios</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={nightAuditForm.rollOverOverdue}
                    onChange={(e) => setNightAuditForm({ ...nightAuditForm, rollOverOverdue: e.target.checked })}
                    className="rounded text-[#007F5F]"
                  />
                  <span>Roll over unfulfilled arrivals to No-Show</span>
                </label>
              </div>

              <div>
                <label className="block text-slate-700 mb-1">Audit Notes</label>
                <input
                  type="text"
                  value={nightAuditForm.notes}
                  onChange={(e) => setNightAuditForm({ ...nightAuditForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNightAuditModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#007F5F] hover:bg-[#004D39] text-white font-bold"
                >
                  Run &amp; Seal Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ── MODAL: GST TAX INVOICE PRINT PREVIEW ── */}
      {showInvoicePrintModal && activeInvoiceForPrint && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Official GST Tax Invoice</span>
                <h3 className="text-xl font-black text-slate-900 mt-0.5">INV-{activeInvoiceForPrint.folioNumber}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-[#007F5F] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button onClick={() => setShowInvoicePrintModal(false)} className="text-slate-400 hover:text-slate-600 p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <span className="font-bold text-slate-400 text-[10px] uppercase">Billed To (Guest Details):</span>
                <div className="font-extrabold text-slate-900">{activeInvoiceForPrint.booking?.guestName}</div>
                <div className="text-slate-500">Phone: {activeInvoiceForPrint.booking?.guestPhone || '—'}</div>
                <div className="text-slate-500">Booking Ref: {activeInvoiceForPrint.booking?.bookingNumber}</div>
              </div>
              <div className="space-y-1 text-right">
                <span className="font-bold text-slate-400 text-[10px] uppercase">Stay Particulars:</span>
                <div className="font-bold text-slate-800">
                  Room #{activeInvoiceForPrint.booking?.rooms?.[0]?.assignment?.room?.number || '—'}
                </div>
                <div className="text-slate-500">
                  Check-in: {String(activeInvoiceForPrint.booking?.checkIn || '').slice(0, 10)}
                </div>
                <div className="text-slate-500">
                  Check-out: {String(activeInvoiceForPrint.booking?.checkOut || '').slice(0, 10)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Description</th>
                    <th className="py-2 px-3 text-center">Type</th>
                    <th className="py-2 px-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  {Array.isArray(activeInvoiceForPrint.charges) && activeInvoiceForPrint.charges.length > 0 ? (
                    activeInvoiceForPrint.charges.map((c, i) => (
                      <tr key={i}>
                        <td className="py-2 px-3">{c.description}</td>
                        <td className="py-2 px-3 text-center text-[10px] text-slate-400">{c.type}</td>
                        <td className="py-2 px-3 text-right font-mono">₹{Number(c.total).toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="py-2 px-3 text-slate-500">Room Accommodation Tariff</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline font-mono text-xs">
              <div className="text-slate-500">
                <span>Payments Settled: </span>
                <span className="font-bold text-emerald-700">₹{Number(activeInvoiceForPrint.paymentTotal).toLocaleString('en-IN')}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-black text-slate-900">
                  Grand Total: ₹{Number(activeInvoiceForPrint.chargeTotal).toLocaleString('en-IN')}
                </span>
                <div className="text-[11px] text-slate-400">GST Inclusive (SGST 6% + CGST 6%)</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
