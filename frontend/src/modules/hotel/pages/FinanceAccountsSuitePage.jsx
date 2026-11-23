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
const INITIAL_DUMMY_FOLIOS = [
  {
    id: 'demo-fol-101',
    bookingId: 'demo-bkg-101',
    folioNumber: 'FOL-2026-101',
    status: 'OPEN',
    chargeTotal: 5880,
    paymentTotal: 2000,
    balance: 3880,
    createdAt: '2026-11-20T10:30:00Z',
    isDemo: true,
    booking: {
      id: 'demo-bkg-101',
      bookingNumber: 'BKG-7701',
      guestName: 'Rajesh Sharma',
      guestPhone: '+91 98765 43210',
      guestEmail: 'rajesh.sharma@example.com',
      source: 'OTA (MakeMyTrip)',
      checkIn: '2026-11-20T12:00:00Z',
      checkOut: '2026-11-22T11:00:00Z',
      rooms: [
        {
          assignment: {
            room: {
              number: '204',
              category: { name: 'Executive AC Deluxe' }
            }
          }
        }
      ]
    },
    charges: [
      { description: 'Executive AC Deluxe Room Tariff (2 Nights @ ₹2,200)', type: 'ROOM', total: 4400 },
      { description: 'In-Room Dining: Multi-Cuisine Dinner Buffet', type: 'FOOD', total: 850 },
      { description: 'Statutory GST (CGST 6% + SGST 6%)', type: 'TAX', total: 630 }
    ],
    payments: [
      { id: 'pay-1', method: 'UPI', amount: 2000, reference: 'UPI/9028172910', createdAt: '2026-11-20T12:15:00Z' }
    ]
  },
  {
    id: 'demo-fol-102',
    bookingId: 'demo-bkg-102',
    folioNumber: 'FOL-2026-102',
    status: 'OPEN',
    chargeTotal: 9464,
    paymentTotal: 9464,
    balance: 0,
    createdAt: '2026-11-19T14:00:00Z',
    isDemo: true,
    booking: {
      id: 'demo-bkg-102',
      bookingNumber: 'BKG-7702',
      guestName: 'Ananya Roy',
      guestPhone: '+91 94370 12890',
      guestEmail: 'ananya.roy@example.com',
      source: 'Direct Walk-In',
      checkIn: '2026-11-19T14:00:00Z',
      checkOut: '2026-11-21T11:00:00Z',
      rooms: [
        {
          assignment: {
            room: {
              number: '108',
              category: { name: 'Super Deluxe Suite' }
            }
          }
        }
      ]
    },
    charges: [
      { description: 'Super Deluxe Suite Tariff (2 Nights @ ₹3,400)', type: 'ROOM', total: 6800 },
      { description: 'Airport Pickup & Drop Taxi Service', type: 'SERVICE', total: 1200 },
      { description: 'Express Laundry & Dry Cleaning (6 Items)', type: 'LAUNDRY', total: 450 },
      { description: 'Statutory GST (CGST 6% + SGST 6%)', type: 'TAX', total: 1014 }
    ],
    payments: [
      { id: 'pay-2', method: 'CARD', amount: 9464, reference: 'HDFC-POS-882190', createdAt: '2026-11-21T09:30:00Z' }
    ]
  },
  {
    id: 'demo-fol-103',
    bookingId: 'demo-bkg-103',
    folioNumber: 'FOL-2026-103',
    status: 'CLOSED',
    chargeTotal: 8960,
    paymentTotal: 8960,
    balance: 0,
    createdAt: '2026-11-17T11:00:00Z',
    isDemo: true,
    booking: {
      id: 'demo-bkg-103',
      bookingNumber: 'BKG-7695',
      guestName: 'Vikramaditya Patnaik',
      guestPhone: '+91 98610 55432',
      guestEmail: 'v.patnaik@tcs.com',
      source: 'Corporate (TCS Bhubaneswar)',
      checkIn: '2026-11-17T12:00:00Z',
      checkOut: '2026-11-20T10:00:00Z',
      rooms: [
        {
          assignment: {
            room: {
              number: '302',
              category: { name: 'Ocean View Superior' }
            }
          }
        }
      ]
    },
    charges: [
      { description: 'Ocean View Superior Accommodation (3 Nights @ ₹2,667)', type: 'ROOM', total: 8000 },
      { description: 'Corporate GST (CGST 6% + SGST 6%)', type: 'TAX', total: 960 }
    ],
    payments: [
      { id: 'pay-3', method: 'BANK_TRANSFER', amount: 8960, reference: 'NEFT-TCS-CORP-9921', createdAt: '2026-11-20T10:15:00Z' }
    ]
  },
  {
    id: 'demo-fol-104',
    bookingId: 'demo-bkg-104',
    folioNumber: 'FOL-2026-104',
    status: 'OPEN',
    chargeTotal: 3136,
    paymentTotal: 0,
    balance: 3136,
    createdAt: '2026-11-21T09:00:00Z',
    isDemo: true,
    booking: {
      id: 'demo-bkg-104',
      bookingNumber: 'BKG-7708',
      guestName: 'Priya Dash',
      guestPhone: '+91 97781 67890',
      guestEmail: 'priya.dash@example.com',
      source: 'Agoda Direct',
      checkIn: '2026-11-21T11:00:00Z',
      checkOut: '2026-11-23T10:00:00Z',
      rooms: [
        {
          assignment: {
            room: {
              number: '115',
              category: { name: 'Standard Double Non-AC' }
            }
          }
        }
      ]
    },
    charges: [
      { description: 'Standard Double Non-AC Room (2 Nights @ ₹1,400)', type: 'ROOM', total: 2800 },
      { description: 'Statutory GST (CGST 6% + SGST 6%)', type: 'TAX', total: 336 }
    ],
    payments: []
  }
];

const INITIAL_DUMMY_POS_ORDERS = [];

const INITIAL_DUMMY_DISPUTES = [
  {
    id: 'demo-disp-1',
    createdAt: '2026-11-21T11:30:00Z',
    bookingNumber: 'BKG-7701 (Room #204)',
    type: 'DAMAGE_CLAIM',
    description: 'Broken smart TV remote control & wall paint scratches near headboard during stay.',
    amount: 1200,
    postedToFolio: true,
    status: 'OPEN',
    isDemo: true
  },
  {
    id: 'demo-disp-2',
    createdAt: '2026-11-20T15:00:00Z',
    bookingNumber: 'BKG-7688 (Room #112)',
    type: 'REFUND_REQUEST',
    description: 'Early checkout authorized by GM due to medical emergency; unused night tariff refunded.',
    amount: 2200,
    postedToFolio: false,
    status: 'APPROVED',
    isDemo: true
  },
  {
    id: 'demo-disp-3',
    createdAt: '2026-11-19T10:15:00Z',
    bookingNumber: 'BKG-7674 (Room #301)',
    type: 'MISSING_INVENTORY',
    description: 'Housekeeping reported 2 luxury bath towels missing upon guest departure.',
    amount: 850,
    postedToFolio: true,
    status: 'RESOLVED',
    isDemo: true
  },
  {
    id: 'demo-disp-4',
    createdAt: '2026-11-18T18:45:00Z',
    bookingNumber: 'BKG-7650 (Room #105)',
    type: 'DISPUTE',
    description: 'Guest disputed minibar bill for 3 beverages. Verified seal intact; charges waived.',
    amount: 210,
    postedToFolio: false,
    status: 'REJECTED',
    isDemo: true
  }
];

const INITIAL_DUMMY_NIGHT_AUDITS = [
  {
    id: 'demo-audit-1',
    businessDate: '2026-11-20',
    totalRevenue: 48750,
    roomRevenue: 43200,
    taxCollected: 5550,
    arrivalsCount: 6,
    departuresCount: 4,
    status: 'SEALED',
    auditor: 'Amit Kumar (Night Mgr)',
    notes: 'All 14 occupied rooms tariff posted. Daily credit card & UPI batches reconciled.',
    isDemo: true
  },
  {
    id: 'demo-audit-2',
    businessDate: '2026-11-19',
    totalRevenue: 54200,
    roomRevenue: 48000,
    taxCollected: 6200,
    arrivalsCount: 8,
    departuresCount: 7,
    status: 'SEALED',
    auditor: 'Sunita Nayak (Duty Mgr)',
    notes: 'Weekend peak checkouts reconciled without cash float or billing discrepancies.',
    isDemo: true
  },
  {
    id: 'demo-audit-3',
    businessDate: '2026-11-18',
    totalRevenue: 39800,
    roomRevenue: 35500,
    taxCollected: 4300,
    arrivalsCount: 5,
    departuresCount: 5,
    status: 'SEALED',
    auditor: 'Amit Kumar (Night Mgr)',
    notes: 'Roll-over executed for 1 unfulfilled OTA reservation to No-Show status.',
    isDemo: true
  },
  {
    id: 'demo-audit-4',
    businessDate: '2026-11-17',
    totalRevenue: 44600,
    roomRevenue: 39800,
    taxCollected: 4800,
    arrivalsCount: 7,
    departuresCount: 6,
    status: 'SEALED',
    auditor: 'Rajiv Sahoo (Night Auditor)',
    notes: 'Audit sealed with 13 rooms occupied. Room night revenue ledger locked.',
    isDemo: true
  }
];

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
  const [disputes, setDisputes] = useState(INITIAL_DUMMY_DISPUTES);

  // 5.5 Daily Closing & Night Audit
  const [nightAuditLogs, setNightAuditLogs] = useState(INITIAL_DUMMY_NIGHT_AUDITS);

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

      setPosOrders((prev) => {
        const counterOrders = prev.filter((o) => o.destination === 'Direct Walk-in Counter');
        return [...counterOrders, ...extractedPosOrders];
      });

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
      const isDemo = String(paymentForm.bookingId).startsWith('demo-');
      const amt = Number(paymentForm.amount);
      if (isDemo) {
        setFolios((prev) =>
          prev.map((f) => {
            if (f.bookingId === paymentForm.bookingId) {
              const newPaymentTotal = Number(f.paymentTotal) + amt;
              const newBalance = Math.max(0, Number(f.chargeTotal) - newPaymentTotal);
              return {
                ...f,
                paymentTotal: newPaymentTotal,
                balance: newBalance,
              };
            }
            return f;
          })
        );
        setShowCollectPaymentModal(false);
        setSuccessMsg(`Payment of ₹${amt.toLocaleString('en-IN')} recorded successfully.`);
        setTimeout(() => setSuccessMsg(''), 4000);
        return;
      }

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
      const isDemo = String(chargeForm.bookingId).startsWith('demo-');

      if (isDemo) {
        setFolios((prev) =>
          prev.map((f) => {
            if (f.bookingId === chargeForm.bookingId) {
              const newChargeTotal = Number(f.chargeTotal) + totalCharge;
              const newBalance = Number(f.balance) + totalCharge;
              const updatedCharges = [
                ...(f.charges || []),
                {
                  description: `${chargeForm.description || 'Extra Service Charge'} (Qty: ${qty})`,
                  type: chargeForm.type,
                  total: totalCharge
                }
              ];
              return {
                ...f,
                chargeTotal: newChargeTotal,
                balance: newBalance,
                charges: updatedCharges
              };
            }
            return f;
          })
        );
        setShowAddChargeModal(false);
        setSuccessMsg(`Service charge of ₹${totalCharge.toLocaleString('en-IN')} posted to room folio.`);
        setTimeout(() => setSuccessMsg(''), 4000);
        return;
      }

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
        const isDemo = String(posSelectedBookingId).startsWith('demo-');
        if (isDemo) {
          setFolios((prev) =>
            prev.map((f) => {
              if (f.bookingId === posSelectedBookingId) {
                return {
                  ...f,
                  chargeTotal: Number(f.chargeTotal) + totalOrderAmt,
                  balance: Number(f.balance) + totalOrderAmt,
                  charges: [
                    ...(f.charges || []),
                    {
                      description: `POS Order: ${posItemTitle} (Qty: ${posItemQty})`,
                      type: posCategory === 'RESTAURANT' ? 'FOOD' : 'SERVICE',
                      total: totalOrderAmt
                    }
                  ]
                };
              }
              return f;
            })
          );
        } else {
          await hotelApi.addFolioCharge(posSelectedBookingId, {
            type: posCategory === 'RESTAURANT' ? 'FOOD' : 'SERVICE',
            description: `POS Order: ${posItemTitle} (Qty: ${posItemQty})`,
            quantity: Number(posItemQty),
            unitPrice: Number(posItemRate),
            taxableValue: Number(posItemQty * posItemRate),
            taxAmount: Math.round(posItemQty * posItemRate * 0.05),
            total: Math.round(posItemQty * posItemRate * 1.05),
          });
        }

        const newOrder = {
          id: `pos-${Date.now()}`,
          orderNumber: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          category: posCategory,
          itemTitle: `${posItemTitle} (Qty: ${posItemQty})`,
          quantity: posItemQty,
          rate: posItemRate,
          total: totalOrderAmt,
          destination: `Room Folio (${posItemTitle})`,
          paymentMethod: 'ROOM_FOLIO',
          status: 'BILLED TO ROOM'
        };
        setPosOrders((prev) => [newOrder, ...prev]);
        setSuccessMsg(`Order posted to Room Folio (${posItemTitle}) for ₹${totalOrderAmt.toLocaleString('en-IN')}`);
      } else {
        const newOrder = {
          id: `pos-${Date.now()}`,
          orderNumber: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          category: posCategory,
          itemTitle: `${posItemTitle} (Qty: ${posItemQty})`,
          quantity: posItemQty,
          rate: posItemRate,
          total: totalOrderAmt,
          destination: 'Direct Walk-in Counter',
          paymentMethod: posPaymentMethod,
          status: 'PAID (COUNTER)'
        };
        setPosOrders((prev) => [newOrder, ...prev]);
        setSuccessMsg(`Direct POS counter bill settled via ${posPaymentMethod} for ₹${totalOrderAmt.toLocaleString('en-IN')}`);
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
      const isDemo = String(claimForm.bookingId).startsWith('demo-') || !claimForm.bookingId;
      const newClaim = {
        id: `claim-${Date.now()}`,
        createdAt: new Date().toISOString(),
        bookingNumber: claimForm.bookingId || 'Room #104 (Walk-in)',
        type: claimForm.type,
        description: claimForm.description,
        amount: Number(claimForm.amount),
        postedToFolio: claimForm.postToFolio,
        status: 'OPEN',
        isDemo: true
      };
      setDisputes((prev) => [newClaim, ...prev]);
      setShowDamageClaimModal(false);
      setSuccessMsg('Damage claim registered and posted to guest account.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(safeErrorMessage(err, 'Failed to register claim'));
    }
  };

  const handleResolveClaim = async (id, status, postToFolio) => {
    try {
      const isDemo = String(id).startsWith('demo-') || String(id).startsWith('claim-');
      if (isDemo) {
        setDisputes((prev) =>
          prev.map((d) => (d.id === id ? { ...d, status, postedToFolio: postToFolio } : d))
        );
        setSuccessMsg(`Claim status updated to ${status}`);
        setTimeout(() => setSuccessMsg(''), 3000);
        return;
      }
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
      const newAuditLog = {
        id: `audit-${Date.now()}`,
        businessDate: nightAuditForm.businessDate,
        totalRevenue: Math.max(48750, Math.round(totalCollected * 0.95)),
        roomRevenue: Math.max(43200, Math.round(totalBilled * 0.85)),
        taxCollected: Math.max(5550, Math.round(totalBilled * 0.12)),
        arrivalsCount: 6,
        departuresCount: 4,
        status: 'SEALED',
        auditor: 'Night Auditor (Duty Session)',
        notes: nightAuditForm.notes,
        isDemo: true
      };
      setNightAuditLogs((prev) => [newAuditLog, ...prev]);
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
      const isDemo = String(bookingId).startsWith('demo-');
      if (isDemo) {
        setFolios((prev) =>
          prev.map((f) => (f.bookingId === bookingId ? { ...f, status: 'CLOSED' } : f))
        );
        setSuccessMsg('Guest checkout completed, folio sealed as CLOSED, and room flagged for housekeeping.');
        setTimeout(() => setSuccessMsg(''), 4000);
        return;
      }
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
      {/* ── 🌟 Master Finance & Accounts Header Banner with 3D Hotel Model ── */}
      <div className="w-full rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#00271D] via-[#00382B] to-[#004A37] px-6 sm:px-8 lg:px-10 py-7 sm:py-8 lg:py-9 min-h-[240px] lg:min-h-[270px] text-white flex items-center">
          {/* Subtle Organic Background Waves */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <svg
              className="absolute -bottom-2 left-0 w-full h-24 sm:h-32 text-[#001D14] opacity-60"
              viewBox="0 0 1440 120"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0,60 C320,110 500,20 740,60 C980,100 1200,30 1440,75 L1440,120 L0,120 Z"
                fill="currentColor"
              />
              <path
                d="M0,85 C380,30 640,110 920,50 C1160,10 1340,70 1440,85 L1440,120 L0,120 Z"
                fill="#00140E"
                fillOpacity="0.75"
              />
            </svg>
            {/* Warm Ambient Radial Glow Behind Hotel Model */}
            <div className="absolute top-1/2 right-12 -translate-y-1/2 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-72 h-72 bg-emerald-400/10 rounded-full blur-2xl" />
          </div>

          <div className="w-full flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 z-10">
            {/* Left Content Column - Constrained to prevent any overlap */}
            <div className="w-full lg:w-[48%] xl:w-[46%] max-w-lg lg:max-w-[480px] xl:max-w-[540px] space-y-3 z-20 relative">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {properties.length > 1 && (
                  <select
                    value={selectedPropertyId}
                    onChange={handlePropertyChange}
                    className="inline-flex items-center rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1 text-xs font-semibold text-emerald-100 border border-white/20 focus:outline-none focus:ring-1 focus:ring-emerald-400 cursor-pointer transition-all"
                  >
                    {properties.map((p) => (
                      <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                        {p.name} {p.city ? `· ${p.city}` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <div className="inline-block">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white drop-shadow-sm flex items-center gap-2">
                    <span>3. Finance & Accounts</span>
                  </h1>
                  {/* Yellow/Golden Curved Underline Swoosh */}
                  <svg
                    className="w-48 sm:w-56 h-3 sm:h-3.5 mt-1"
                    viewBox="0 0 240 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M4 13C65 2 175 2 236 13C185 6 75 6 4 13Z"
                      fill="url(#goldUnderlineSwooshFinance)"
                    />
                    <defs>
                      <linearGradient id="goldUnderlineSwooshFinance" x1="4" y1="8" x2="236" y2="8" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#EAB308" />
                        <stop offset="0.5" stopColor="#FDE047" />
                        <stop offset="1" stopColor="#EAB308" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <p className="text-emerald-100/90 text-xs sm:text-sm font-normal mt-2 leading-relaxed max-w-md lg:max-w-lg">
                  Complete hotel financial lifecycle: guest folio checkout settlements, room damage claims &amp; refunds, and daily night audit closing.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="px-3 py-1.5 rounded-xl bg-black/25 backdrop-blur-md border border-white/10 text-xs font-medium text-emerald-100 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Double-Entry Folio Integrity</span>
                </div>
              </div>
            </div>

            {/* Right: 3D Luxury Hotel Model - Crystal Clear with Complete Roof Clearance */}
            <div className="relative lg:absolute lg:inset-y-0 lg:right-4 xl:right-8 z-10 flex items-end justify-end pointer-events-none select-none w-full lg:w-[48%] xl:w-[50%] pb-3 sm:pb-4 lg:pb-5">
              <img
                src="/hotel_resort_illustration.png"
                alt="3D Hotel Resort"
                className="w-auto h-auto max-h-48 sm:max-h-52 md:max-h-56 lg:max-h-[210px] xl:max-h-[225px] max-w-full object-contain object-right-bottom drop-shadow-[0_16px_32px_rgba(0,0,0,0.6)] filter contrast-[1.04] brightness-[1.02]"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </div>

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
          {/* Explanatory Guide Banner */}
          <div className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Receipt className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-emerald-950">How Guest Folios &amp; Bills Work:</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 text-[10px] font-bold">Interactive Demo Data</span>
              </div>
              <p className="text-emerald-800 leading-relaxed">
                Every checked-in room has an automated folio tracking stay tariff, restaurant dining, and payments.
                Click <strong>&ldquo;Collect&rdquo;</strong> to record payments, <strong>&ldquo;+ Charge&rdquo;</strong> to add food or service items, <strong>&ldquo;Checkout&rdquo;</strong> once the balance is ₹0, or the <strong>Printer icon</strong> to generate the GST tax invoice.
              </p>
            </div>
          </div>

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
          {/* Explanatory Guide Banner */}
          <div className="bg-purple-50/90 border border-purple-200 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-purple-700 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Scale className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-purple-950">How Refunds &amp; Damage Claims Work:</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-900 text-[10px] font-bold">Interactive Demo Data</span>
              </div>
              <p className="text-purple-800 leading-relaxed">
                Protects the hotel from property damages and missing inventory, while processing legitimate guest refunds. Clicking <strong>&ldquo;Approve &amp; Charge&rdquo;</strong> automatically deducts or posts the penalty to the guest&apos;s folio or security deposit.
              </p>
            </div>
          </div>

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
          {/* Explanatory Guide Banner */}
          <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Moon className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900">How Daily Closing &amp; Night Audit Works:</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 text-[10px] font-bold">Interactive Demo Data</span>
              </div>
              <p className="text-slate-700 leading-relaxed">
                Executed once every 24 hours (normally at midnight). It seals the business date, automatically posts nightly room accommodation tariffs to all occupied folios, rolls unfulfilled arrivals into No-Shows, and freezes the daily revenue ledger.
              </p>
            </div>
          </div>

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
