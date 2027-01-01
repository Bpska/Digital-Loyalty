import { countSuffix } from '@/shared/utils/countDisplay';
import { useBusinessGst } from '../utils/useBusinessGst';
import { calculateBusinessGst } from '../utils/businessGst';
import { resolveTableOrderBillSummary } from '../utils/tableBillTotals';
import BusinessGstSummary from '../components/BusinessGstSummary';
import PageBreadcrumbTrail from '@/shared/components/layout/PageBreadcrumbTrail';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import { createSecureId } from '@/shared/utils/secureId';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import { brandFoodPanelText } from '@/shared/utils/businessPanel';
import {
  UtensilsCrossed,
  ReceiptIndianRupee as Receipt,
  Users,
  Search,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Coffee,
  X,
  CreditCard,
  FileText,
  IndianRupee as DollarSign,
  ChevronRight,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  Printer,
  TrendingUp,
  Check,
  Zap,
  Flame,
  Plus,
  Download,
  Home,
  LayoutGrid,
  List,
  User
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { restaurantApi } from '@/modules/restaurant/api/restaurantApi';
import SeatGroupDialog, { canShareTable } from '@/modules/restaurant/components/SeatGroupDialog';
import PosHeaderMenu from '../components/PosHeaderMenu';

function BillingTableSvg({ id, code, seats = 4, isOccupied = false, isReserved = false }) {
  const count = Math.min(Math.max(1, Number(seats) || 4), 14);
  const useSquare = count === 4;
  const palette = isOccupied
    ? {
      uid: `bill-occ-${id || code}`,
      topLight: '#FCE0B6',
      topMid: '#E8923A',
      topDark: '#B85612',
      topStroke: '#8A3B08',
      topInnerRing: '#FFF0D6',
      medallionFill: 'rgba(122, 46, 6, 0.24)',
      chairLight: '#FDBA4D',
      chairMid: '#F5821F',
      chairDark: '#D9580A',
      chairBack: '#9A3412',
      chairArm: '#B4430E',
      chairGlow: 'rgba(234, 88, 12, 0.20)',
      textMain: '#FFFDF9',
      textSub: '#FFF0DB',
    }
    : isReserved
      ? {
        uid: `bill-res-${id || code}`,
        topLight: '#EFE9FF',
        topMid: '#9B7BF7',
        topDark: '#6D3CE0',
        topStroke: '#4C1D95',
        topInnerRing: '#F5F0FF',
        medallionFill: 'rgba(59, 7, 100, 0.24)',
        chairLight: '#B79CFF',
        chairMid: '#8B5CF6',
        chairDark: '#6D28D9',
        chairBack: '#4C1D95',
        chairArm: '#5B21B6',
        chairGlow: 'rgba(124, 58, 237, 0.20)',
        textMain: '#FFFDF9',
        textSub: '#EFE8FF',
      }
      : {
        uid: `bill-avl-${id || code}`,
        topLight: '#FCF0DA',
        topMid: '#ECC289',
        topDark: '#CE9654',
        topStroke: '#9E682B',
        topInnerRing: '#FFF8EC',
        medallionFill: 'rgba(255, 250, 240, 0.42)',
        chairLight: '#5CE085',
        chairMid: '#22C55E',
        chairDark: '#15803D',
        chairBack: '#14532D',
        chairArm: '#166534',
        chairGlow: 'rgba(22, 163, 74, 0.16)',
        textMain: '#2D1407',
        textSub: '#5A3419',
      };

  const cx = 80;
  const cy = 80;
  const chairs = useSquare
    ? [
      { x: cx, y: 22, rot: 0 },
      { x: 138, y: cy, rot: 90 },
      { x: cx, y: 138, rot: 180 },
      { x: 22, y: cy, rot: 270 },
    ]
    : Array.from({ length: count }).map((_, idx) => {
      const deg = (360 / count) * idx - 90;
      const rad = (deg * Math.PI) / 180;
      const orbitRadius = count >= 8 ? 58 : 55;
      return {
        x: cx + orbitRadius * Math.cos(rad),
        y: cy + orbitRadius * Math.sin(rad),
        rot: deg + 90,
      };
    });

  const chairScale = count >= 10 ? 0.72 : count >= 7 ? 0.85 : 1;
  const roundRadius = count >= 8 ? 44 : 42;

  return (
    <svg
      viewBox="0 0 160 160"
      className="w-[122px] h-[122px] mx-auto overflow-visible drop-shadow-[0_6px_10px_rgba(45,20,7,0.14)] group-hover:scale-[1.03] transition-transform duration-200"
    >
      <defs>
        <radialGradient id={`topGrad-${palette.uid}`} cx="34%" cy="30%" r="72%">
          <stop offset="0%" stopColor={palette.topLight} />
          <stop offset="48%" stopColor={palette.topMid} />
          <stop offset="100%" stopColor={palette.topDark} />
        </radialGradient>
        <linearGradient id={`chairGrad-${palette.uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.chairLight} />
          <stop offset="52%" stopColor={palette.chairMid} />
          <stop offset="100%" stopColor={palette.chairDark} />
        </linearGradient>
      </defs>

      <circle cx="80" cy="82" r="56" fill={palette.chairGlow} />

      {chairs.map((ch, idx) => (
        <g key={idx} transform={`translate(${ch.x}, ${ch.y}) rotate(${ch.rot}) scale(${chairScale})`}>
          <rect x="-16.5" y="-5.5" width="4.2" height="14" rx="2.1" fill={palette.chairArm} />
          <rect x="12.3" y="-5.5" width="4.2" height="14" rx="2.1" fill={palette.chairArm} />
          <rect
            x="-13.5"
            y="-8.5"
            width="27"
            height="20"
            rx="7.5"
            fill={`url(#chairGrad-${palette.uid})`}
            stroke={palette.chairBack}
            strokeWidth="1.35"
          />
          <rect x="-10" y="-2.5" width="20" height="10.5" rx="4.5" fill="#FFFFFF" fillOpacity="0.16" />
          <path
            d="M-14.5 -3.5 C-14.5 -13, 14.5 -13, 14.5 -3.5 L11.8 -0.5 C11.8 -7.2, -11.8 -7.2, -11.8 -0.5 Z"
            fill={palette.chairBack}
          />
          <path
            d="M-10.5 -7.5 C-5 -10.2, 5 -10.2, 10.5 -7.5"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.35"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <line
            x1="-7.5"
            y1="3"
            x2="7.5"
            y2="3"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
      ))}

      {useSquare ? (
        <g>
          <rect x="36" y="38.5" width="88" height="88" rx="18" fill="rgba(35, 16, 6, 0.18)" />
          <rect
            x="36"
            y="36"
            width="88"
            height="88"
            rx="18"
            fill={`url(#topGrad-${palette.uid})`}
            stroke={palette.topStroke}
            strokeWidth="2.5"
          />
          <rect
            x="42.5"
            y="42.5"
            width="75"
            height="75"
            rx="13"
            fill="none"
            stroke={palette.topInnerRing}
            strokeOpacity="0.58"
            strokeWidth="1.3"
          />
          <rect x="53" y="58" width="54" height="44" rx="11" fill={palette.medallionFill} />
        </g>
      ) : (
        <g>
          <circle cx="80" cy="82.5" r={roundRadius} fill="rgba(35, 16, 6, 0.18)" />
          <circle
            cx="80"
            cy="80"
            r={roundRadius}
            fill={`url(#topGrad-${palette.uid})`}
            stroke={palette.topStroke}
            strokeWidth="2.5"
          />
          <circle
            cx="80"
            cy="80"
            r={roundRadius - 5.5}
            fill="none"
            stroke={palette.topInnerRing}
            strokeOpacity="0.6"
            strokeWidth="1.3"
          />
          <path
            d="M 54 62 A 32 32 0 0 1 92 50"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="80" cy="80" r="25" fill={palette.medallionFill} />
        </g>
      )}

      <text x="80" y="77" textAnchor="middle" fill={palette.textMain} fontSize="15.5" fontWeight="900">
        {code}
      </text>
      <text x="80" y="93.5" textAnchor="middle" fill={palette.textSub} fontSize="10.5" fontWeight="800">
        {count} Seat{count === 1 ? '' : 's'}
      </text>
    </svg>
  );
}

export default function TableBillingPage() {
  const navigate = useNavigate();
  const { getActiveBranch, businessCategory } = useMockSessionStore();
  const userCategory = useAuthStore((s) => s.user?.businessCategory || s.user?.business?.category);
  const t = (text) => brandFoodPanelText(text, businessCategory || userCategory || 'CAFE');
  const activeBranch = getActiveBranch();

  const [tables, setTables] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'OCCUPIED' | 'AVAILABLE'
  const [viewMode, setViewMode] = useState('GRID'); // 'GRID' | 'LIST'
  const [selectedTable, setSelectedTable] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const staffItems = useAuthStore((state) => state.user?.staffPanel?.allowedItems);
  const canTakeOrder = !staffItems || staffItems.includes('tables-floor');

  // GST comes from the saved business profile.
  const businessGst = useBusinessGst();
  const { gstRate } = businessGst;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Load tables & recent invoices from backend API and storage
  const loadData = async () => {
    let fetchedTables = [];
    try {
      if (activeBranch?.id) {
        const res = await restaurantApi.getTables({ branchId: activeBranch.id });
        const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        fetchedTables = list.map((t) => ({
          id: t.id,
          code: t.code || t.name.replace(/[^0-9]/g, '') || 'T',
          name: t.name,
          seats: Number(t.capacity) || Number(t.seats) || 4,
          capacity: Number(t.capacity) || 4,
          area: t.area || 'Dining Floor',
          status: t.status || (t.activeOrder ? 'OCCUPIED' : 'AVAILABLE'),
          parentTableId: t.parentTableId || null,
          activeOrder: t.activeOrder || null,
          activeSession: t.activeSession || null,
          billRequestedAt: t.billRequestedAt || null
        }));
      }
    } catch (e) {
      console.warn('Could not fetch tables from API, falling back to cache:', e);
    }

    if (fetchedTables.length > 0) {
      setTables(fetchedTables);
      try {
        localStorage.setItem(tenantStorageKey('heylane_cafe_tables'), JSON.stringify(fetchedTables));
        localStorage.setItem(tenantStorageKey('heylane_restaurant_tables'), JSON.stringify(fetchedTables));
      } catch { }
    } else {
      // Load cached tables while strictly filtering out any legacy dummy tables (tbl-*)
      try {
        const stored = localStorage.getItem(tenantStorageKey('heylane_cafe_tables')) ||
          localStorage.getItem(tenantStorageKey('heylane_restaurant_tables'));
        if (stored) {
          const parsed = JSON.parse(stored);
          const clean = parsed.filter((t) => t.id && !t.id.startsWith('tbl-'));
          setTables(clean);
          localStorage.setItem(tenantStorageKey('heylane_cafe_tables'), JSON.stringify(clean));
          localStorage.setItem(tenantStorageKey('heylane_restaurant_tables'), JSON.stringify(clean));
        } else {
          setTables([]);
        }
      } catch {
        setTables([]);
      }
    }

    try {
      if (activeBranch?.id) {
        const res = await restaurantApi.getBills({ branchId: activeBranch.id });
        const bills = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
        const day = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
        setRecentInvoices(bills.filter((bill) => !bill.refunded && day(bill.createdAt) === day(Date.now())));
      }
    } catch { }
  };

  useEffect(() => {
    loadData();

    // Auto-poll fresh table status & orders every 4 seconds
    const interval = setInterval(loadData, 4000);

    const handleStorageChange = (e) => {
      if (e.key === tenantStorageKey('heylane_cafe_tables') || e.key === tenantStorageKey('heylane_restaurant_tables') || e.key === tenantStorageKey('heylane_invoices')) {
        loadData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('heylane_table_updated', loadData);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('heylane_table_updated', loadData);
    };
  }, [activeBranch?.id]);

  // Auto-select first occupied table if none selected
  useEffect(() => {
    if (!selectedTable && tables.length > 0) {
      const firstWithOrder = tables.find((t) => t.status === 'OCCUPIED' && t.activeOrder?.items?.length > 0);
      if (firstWithOrder) setSelectedTable(firstWithOrder);
      else setSelectedTable(tables[0]);
    } else if (selectedTable) {
      // Keep selected table updated
      const updated = tables.find((t) => t.id === selectedTable.id);
      if (updated) setSelectedTable(updated);
    }
  }, [tables]);

  // Cashier clicks "Confirm Bill"
  const handleConfirmBill = async (table) => {
    if (!table?.activeOrder?.items?.length) return;

    const { subtotal, discountAmount, couponCode, tax, total } = resolveTableOrderBillSummary(
      table.activeOrder,
      businessGst,
    );

    // Prepare bill payload for Subsection: "Bill"
    const pendingBillPayload = {
      tableId: table.id,
      tableName: table.name,
      area: table.area || 'Main Floor',
      guestCount: table.activeOrder.guestCount || table.seats,
      kotId: table.activeOrder.kotId,
      orderRef: table.activeOrder.orderRef,
      orderIds: table.activeOrder.orderIds || (table.activeOrder.id ? [table.activeOrder.id] : []),
      orderCount: table.activeOrder.orderCount || 1,
      time: table.activeOrder.time,
      customerId: table.activeOrder.customerId || '',
      customerName: table.activeOrder.customerName || '',
      customerPhone: table.activeOrder.customerPhone || '',
      items: table.activeOrder.items || [],
      subtotal,
      discountAmount,
      couponCode,
      gstRate,
      priceIncludesTax: businessGst.priceIncludesTax,
      tax,
      total,
      notes: table.activeOrder.notes || '',
      source: 'TABLES',
      checkoutId: createSecureId()
    };

    localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(pendingBillPayload));

    // Keep the table and its order active until checkout confirms payment.

    navigate(`/pos/bill?tableId=${encodeURIComponent(table.id)}`);
  };

  // Filtered tables
  const filteredTables = tables.filter((t) => {
    const matchesFilter =
      filterMode === 'ALL'
        ? true
        : filterMode === 'OCCUPIED'
          ? t.status === 'OCCUPIED'
          : t.status === 'AVAILABLE';

    const cleanQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !cleanQuery ||
      t.name.toLowerCase().includes(cleanQuery) ||
      (t.code && t.code.toLowerCase().includes(cleanQuery)) ||
      (t.activeOrder?.kotId && t.activeOrder.kotId.toLowerCase().includes(cleanQuery));

    return matchesFilter && matchesSearch;
  });

  // KPI Calculations
  const tablesToBill = tables.filter((t) => t.activeOrder?.items?.length);
  const occupiedList = tables.filter((t) => t.status === 'OCCUPIED');
  const totalPendingBillAmount = occupiedList.reduce((sum, t) => sum + (Number(t.activeOrder?.total) || 0), 0);
  const totalCollectedToday = recentInvoices.reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0);

  return (
    <div className="owner-page-container w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 text-[#2B1409] font-sans select-none space-y-4">
      {/* ── BREADCRUMB & HEADER ── */}
      <div className="space-y-2.5">
        <PageBreadcrumbTrail className="flex items-center gap-1.5 text-xs font-medium text-[#7D6252]">
          <button
            type="button"
            onClick={() => navigate('/restaurant/dashboard')}
            className="inline-flex items-center gap-1.5 font-bold text-[#4A200D] hover:text-[#B84A14] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#5A2912]" />
            <span>{t('Café Operations')}</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-bold text-[#6F5444]">POS & Billing System</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#B49B8A]" />
          <span className="font-extrabold text-[#2B1409]">Cashier Table Billing Desk</span>
        </PageBreadcrumbTrail>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white shadow-[0_6px_16px_rgba(234,88,12,0.28)] flex items-center justify-center shrink-0">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#4A1D0A] leading-tight">
                  Cashier Table Billing Desk
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6EC] border border-[#C0E7CE] text-[#146C3B] text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  <span className="truncate max-w-[200px]">{activeBranch?.name || 'Cashier Desk'}</span>
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#6F5444] font-medium mt-0.5">
                Select a dining table to preview items and click <strong>Confirm Bill</strong> to proceed to checkout.
              </p>
            </div>
          </div>

          <PosHeaderMenu
            items={[
              { label: 'Counter Items Bill', to: '/pos/items', icon: ShoppingBag },
              { label: 'Bill History', to: '/pos/history', icon: FileText },
            ]}
          />
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="p-3.5 bg-[#15803D] text-white rounded-2xl flex items-center justify-center gap-2 text-xs font-bold shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── CASHIER METRICS BAR (3 Warm Cards) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FDF2E7] border border-[#EFE0D0] px-4 py-3 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FCE5CE] text-[#B84A14] flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#6E4932] block">Tables Dining (Unbilled)</span>
              <span className="text-xl font-black text-[#3B1A0B] leading-tight">
                {occupiedList.length} Table{occupiedList.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${occupiedList.length > 0 ? 'bg-[#FFF1D6] text-[#B45309]' : 'bg-[#E5F7EC] text-[#15803D]'
              }`}
          >
            {occupiedList.length > 0 ? 'Pending Bill' : 'All Clear'}
          </span>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#ECFBF1] border border-[#D1EEDB] px-4 py-3 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D7F5E1] text-[#15803D] flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#1E4D31] block">Active Unbilled Amount</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-[#122B1C] leading-tight">₹{totalPendingBillAmount}</span>
                <span className="text-[11px] font-semibold text-[#4B7A5D]">in queue</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#ECFBF1] border border-[#D1EEDB] px-4 py-3 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D7F5E1] text-[#15803D] flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-[#1E4D31] block">Today's Settlements</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-[#122B1C] leading-tight">₹{totalCollectedToday}</span>
                <span className="text-[11px] font-bold text-[#15803D]">({recentInvoices.length} Bills)</span>
              </div>
            </div>
          </div>
          <TrendingUp className="w-5 h-5 text-[#16A34A] shrink-0" />
        </div>
      </div>

      {/* ── TWO-COLUMN SPLIT CASHIER DESK LAYOUT ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ════════ LEFT COLUMN (7 COLS): TABLES SELECTION GRID ════════ */}
        <div className="lg:col-span-7 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-4 shadow-[0_4px_18px_rgba(74,35,15,0.04)] space-y-3.5">
          {/* Quick Search + Filter Pills + View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2E5D7]">
            <div className="relative flex-1 min-w-[190px]">
              <Search className="w-3.5 h-3.5 text-[#8C6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by table name, code (e.g. T-1, Table 3)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-3 rounded-xl bg-[#FAF6F0] border border-[#E6D5C4] text-[11.5px] font-medium text-[#2B1409] placeholder-[#9C8171] focus:outline-none focus:bg-white focus:border-[#B85219] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] font-extrabold">
              <button
                type="button"
                onClick={() => setFilterMode('ALL')}
                className={`h-8 px-2.5 rounded-xl transition-all cursor-pointer ${filterMode === 'ALL'
                    ? 'bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white shadow-2xs'
                    : 'bg-[#FAF3EB] hover:bg-[#F3E3D2] text-[#4A200D] border border-[#EAD7C4]'
                  }`}
              >
                All {countSuffix(tables.length)}
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('OCCUPIED')}
                className={`h-8 flex items-center gap-1.5 px-2.5 rounded-xl transition-all cursor-pointer ${filterMode === 'OCCUPIED'
                    ? 'bg-[#EA580C] text-white shadow-2xs'
                    : 'bg-[#FFF5E5] hover:bg-[#FDE8C8] border border-[#F5D6A7] text-[#9A3412]'
                  }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                <span>Needs Bill {countSuffix(occupiedList.length)}</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('AVAILABLE')}
                className={`h-8 flex items-center gap-1.5 px-2.5 rounded-xl transition-all cursor-pointer ${filterMode === 'AVAILABLE'
                    ? 'bg-[#16A34A] text-white shadow-2xs'
                    : 'bg-[#E9F9EE] hover:bg-[#D4F3DF] border border-[#CBEED8] text-[#15803D]'
                  }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                <span>Available {countSuffix(tables.length - occupiedList.length)}</span>
              </button>

              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#F5ECE2] border border-[#E5D3C1] min-h-8">
                <button
                  type="button"
                  onClick={() => setViewMode('GRID')}
                  className={`inline-flex items-center gap-1 px-2.5 h-full rounded-lg text-[11px] font-extrabold cursor-pointer ${viewMode === 'GRID' ? 'bg-[#7C360E] text-white shadow-2xs' : 'text-[#5A3419]'
                    }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Table View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('LIST')}
                  className={`inline-flex items-center gap-1 px-2.5 h-full rounded-lg text-[11px] font-extrabold cursor-pointer ${viewMode === 'LIST' ? 'bg-[#7C360E] text-white shadow-2xs' : 'text-[#5A3419]'
                    }`}
                >
                  <List className="w-3 h-3" />
                  <span>List View</span>
                </button>
              </div>
            </div>
          </div>

          {/* Table Cards Grid or List View */}
          {tables.some((table) => table.billRequestedAt) && (
            <div role="status" className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-800">
              Bill requested:
              {tables.filter((table) => table.billRequestedAt).map((table) => (
                <button key={table.id} type="button" className="rounded-full bg-rose-600 px-3 py-1.5 text-white" onClick={() => setSelectedTable(table)}>{table.name}</button>
              ))}
            </div>
          )}
          {tables.length === 0 ? (
            <div className="bg-[#FAF4EC]/55 border border-dashed border-[#E5D3C1] rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#F7E6D5] text-[#8B3E12] flex items-center justify-center">
                <Coffee className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-[#3B1A0B]">No Dining Tables Found</h4>
                <p className="text-xs text-[#7D6252] max-w-sm">
                  {t('No tables have been created in the database yet. Add your café tables in')} <strong>Table Management</strong> to start billing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/restaurant/tables')}
                className="h-8 px-3.5 rounded-xl bg-gradient-to-r from-[#8B3E12] to-[#6E2E0B] text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Go to Table Management</span>
              </button>
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="bg-[#FAF4EC]/55 border border-[#EFE2D3] rounded-2xl p-8 text-center text-[#7D6252] text-xs font-semibold">
              No tables found matching your search or filter.
            </div>
          ) : viewMode === 'LIST' ? (
            <div className="overflow-x-auto max-h-[440px] overflow-y-auto rounded-xl border border-[#F2E5D7]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-[#F9EDE0] text-[#5C2B10] font-extrabold">
                  <tr>
                    <th className="py-2.5 px-3">Table</th>
                    <th className="py-2.5 px-3">Area</th>
                    <th className="py-2.5 px-3">Seats</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Bill Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3E6D8]">
                  {filteredTables.map((table) => {
                    const isOccupied = table.status === 'OCCUPIED';
                    const hasOrder = isOccupied && table.activeOrder;
                    const isSelected = selectedTable?.id === table.id;
                    const billTotal = hasOrder
                      ? resolveTableOrderBillSummary(table.activeOrder, businessGst).total
                      : 0;
                    return (
                      <tr
                        key={table.id}
                        onClick={() => setSelectedTable(table)}
                        className={`cursor-pointer transition-colors ${isSelected ? 'bg-[#FFF5E8]' : 'hover:bg-[#FDF7F0]'
                          }`}
                      >
                        <td className="py-2.5 px-3 font-extrabold text-[#2B1409]">{table.name}{table.billRequestedAt && <span className="ml-1.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">Bill requested</span>}</td>
                        <td className="py-2.5 px-3 text-[#6F5444]">{table.area || 'Dining Floor'}</td>
                        <td className="py-2.5 px-3 font-bold">{table.seats}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${isOccupied ? 'bg-[#FFF1D6] text-[#B45309]' : 'bg-[#E5F7EC] text-[#15803D]'
                              }`}
                          >
                            {isOccupied ? 'Needs Bill' : 'Available'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-[#2B1409]">
                          {hasOrder ? `₹${billTotal}` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[472px] overflow-y-auto overscroll-contain scroll-smooth pr-1"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'var(--cafe-accent, #111111) var(--cafe-page-bg, #F6F7F8)' }}
            >
              {filteredTables.map((table) => {
                const isOccupied = table.status === 'OCCUPIED';
                const hasOrder = isOccupied && table.activeOrder;
                const isSelected = selectedTable?.id === table.id;
                const displayCode = table.code || table.name.replace(/[^0-9]/g, '') || 'T';
                const billTotal = hasOrder
                  ? resolveTableOrderBillSummary(table.activeOrder, businessGst).total
                  : 0;

                return (
                  <div
                    key={table.id}
                    onClick={() => setSelectedTable(table)}
                    className={`rounded-2xl p-3 border-2 transition-all cursor-pointer flex flex-col justify-between ${isSelected
                        ? 'bg-[#FFF6E8] border-[#E29547] shadow-[0_8px_20px_rgba(194,98,10,0.14)]'
                        : isOccupied
                          ? 'bg-[#FFFDFB] border-[#F6D6A8] hover:border-[#EA580C]'
                          : 'bg-[#FFFDFB] border-[#EFE2D3] hover:border-[#C89F7E]'
                      }`}
                  >
                    <div className="flex items-center justify-end">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#5A3419] bg-[#FAF3EB] px-2 py-0.5 rounded-lg border border-[#EAD7C4]">
                        <Users className="w-3 h-3 text-[#8B3E12]" />
                        <span>{table.seats}</span>
                      </span>
                    </div>

                    <div className="my-1">
                      <BillingTableSvg
                        id={table.id}
                        code={displayCode}
                        seats={table.seats}
                        isOccupied={isOccupied}
                        isReserved={table.status === 'RESERVED'}
                      />
                    </div>

                    <div className="flex justify-center my-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border ${isOccupied
                            ? 'bg-[#FFF1D6] border-[#F6D69C] text-[#B45309]'
                            : 'bg-[#E5F7EC] border-[#BBE8CC] text-[#15803D]'
                          }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isOccupied ? 'bg-[#EA580C]' : 'bg-[#16A34A]'}`} />
                        <span>{isOccupied ? 'Needs Bill' : 'Available'}</span>
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#F2E5D7] flex items-center justify-between text-[11px] font-extrabold">
                      {hasOrder ? (
                        <>
                          <span className="text-[#2B1409] font-mono font-black text-xs">₹{billTotal}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#8B3E12]" />
                        </>
                      ) : canTakeOrder ? (
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); navigate(`/restaurant/tables/${table.id}/order`); }}
                          className="flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                        >
                          <Plus className="w-3.5 h-3.5" />Take order
                        </button>
                      ) : (
                        <span className="text-[#9C8171]">No bill</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ════════ RIGHT COLUMN (5 COLS): CASHIER TERMINAL ════════ */}
        <div className="lg:col-span-5">
          <div className="bg-[#FFFDFB] border border-[#EFE2D3] rounded-2xl overflow-hidden shadow-[0_6px_22px_rgba(74,35,15,0.06)] sticky top-6">
            {/* Dark Espresso Terminal Header */}
            <div className="bg-gradient-to-r from-[#5B270E] to-[#3B1707] px-4 py-3 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4 text-[#FDE68A]" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold leading-tight">Cashier Terminal</h3>
                  <span className="text-[10.5px] text-white/75 font-medium block">Table Billing & Checkout</span>
                </div>
              </div>

              {selectedTable && (
                <span className="px-2.5 py-1 rounded-full bg-[#15803D] text-white text-[10.5px] font-extrabold">
                  {selectedTable.code || selectedTable.name} • {selectedTable.area || 'Floor'}
                </span>
              )}
            </div>

            <div className="p-4 space-y-3.5">

              {/* Table Order Breakdown */}
              {selectedTable?.activeOrder && selectedTable.activeOrder.items?.length > 0 ? (
                <div className="space-y-4">
                  {/* Meta details */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block uppercase font-bold">KOT Ticket</span>
                      <span className="font-mono font-extrabold text-slate-900">
                        {selectedTable.activeOrder.kotId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block uppercase font-bold">Seated Time</span>
                      <span className="font-bold text-slate-800">
                        {selectedTable.activeOrder.time || '12:30 PM'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block uppercase font-bold">Guests</span>
                      <span className="font-bold text-slate-800">
                        {selectedTable.activeOrder.guestCount || selectedTable.seats} Guests
                      </span>
                    </div>
                  </div>

                  {/* Customer Info (from App User account or phone) */}
                  {selectedTable.activeOrder.customerName && selectedTable.activeOrder.customerName !== 'Walk-in Guest' && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl px-3 py-2 flex items-center justify-between text-xs">
                      <span className="text-emerald-900 font-extrabold flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Customer: {selectedTable.activeOrder.customerName}</span>
                      </span>
                      {selectedTable.activeOrder.customerPhone && (
                        <span className="font-mono text-emerald-800 text-[11px] font-semibold">
                          {selectedTable.activeOrder.customerPhone}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Items List */}
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Ordered Dishes ({selectedTable.activeOrder.items.length})
                    </span>

                    {selectedTable.activeOrder.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs font-semibold"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded bg-emerald-100 text-emerald-900 font-black text-[11px] flex items-center justify-center shrink-0">
                            {it.qty}×
                          </span>
                          <span className="font-extrabold text-slate-900 truncate">{it.name}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900 shrink-0">
                          ₹{it.price * it.qty}
                        </span>
                      </div>
                    ))}
                  </div>

                  <BusinessGstSummary settings={businessGst} />

                  {/* Subtotal, Coupon Discount & Dynamic GST */}
                  {(() => {
                    const {
                      subtotal: previewSubtotal,
                      discountAmount: previewDiscount,
                      couponCode: previewCoupon,
                      tax: previewTax,
                      total: previewTotal,
                    } = resolveTableOrderBillSummary(selectedTable.activeOrder, businessGst);

                    return (
                      <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Subtotal:</span>
                          <span className="font-bold text-slate-800 font-mono">
                            ₹{previewSubtotal.toFixed(2)}
                          </span>
                        </div>
                        {previewDiscount > 0 && (
                          <div className="flex justify-between text-emerald-700 font-bold">
                            <span>Discount{previewCoupon ? ` (${previewCoupon})` : ''}:</span>
                            <span className="font-mono">-₹{previewDiscount.toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-slate-500">
                          <span>GST ({gstRate}%{businessGst.priceIncludesTax ? ", included" : ""}):</span>
                          <span className="font-bold text-slate-800 font-mono">
                            ₹{previewTax.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between text-lg font-black text-slate-900 pt-2 border-t border-slate-100">
                          <span>Total Bill Due:</span>
                          <span className="font-mono text-emerald-700 text-xl">
                            ₹{previewTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {canShareTable(selectedTable) && (
                    <button type="button" onClick={() => setShareTarget(selectedTable)} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-800">
                      <Users className="w-4 h-4" />Seat another group
                    </button>
                  )}

                  {/* ── BIG BUTTON: CONFIRM BILL ── */}
                  <button
                    onClick={() => handleConfirmBill(selectedTable)}
                    className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-black text-sm rounded-2xl shadow-sm flex items-center justify-center gap-2 transition-all transform active:scale-98 tracking-wide uppercase"
                  >
                    <Receipt className="w-4 h-4 stroke-[2.5]" />
                    <span>Confirm Bill →</span>
                  </button>
                </div>
              ) : (
                /* Nothing to bill on the selected table: show every table that is waiting. */
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-500">
                    {tablesToBill.length ? `Tables to bill (${tablesToBill.length})` : 'No table is waiting for a bill.'}
                  </p>
                  <ul className="max-h-[420px] space-y-2 overflow-y-auto">
                    {tablesToBill.map((table) => (
                      <li key={table.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2">
                        <button type="button" onClick={() => setSelectedTable(table)} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-sm font-extrabold text-slate-900">
                            {table.name}
                            {table.billRequestedAt && <span className="ml-1.5 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] text-white">Bill requested</span>}
                          </span>
                          <span className="block text-[11px] text-slate-500">{table.area} · {table.activeOrder.items.length} item{table.activeOrder.items.length === 1 ? '' : 's'}</span>
                        </button>
                        <span className="font-mono text-sm font-black text-slate-900">₹{resolveTableOrderBillSummary(table.activeOrder, businessGst).total.toFixed(2)}</span>
                        <button type="button" onClick={() => handleConfirmBill(table)} className="h-10 shrink-0 rounded-xl bg-emerald-700 px-3 text-xs font-extrabold text-white hover:bg-emerald-800">Bill</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── RECENT SETTLED BILLS QUICK STRIP (CASHIER HISTORY) ── */}
      {recentInvoices.length > 0 && (
        <div className="mt-8 bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Recently Settled Invoices Today {countSuffix(recentInvoices.length)}
              </h3>
            </div>
            <span className="text-xs text-slate-400">Past customer receipts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {recentInvoices.slice(0, 8).map((inv, idx) => (
              <div
                key={idx}
                onClick={() => setViewInvoice(inv)}
                className="p-3 bg-slate-50 border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/20 rounded-2xl flex flex-col justify-between cursor-pointer transition-all text-xs"
              >
                <div className="flex items-start justify-between">
                  <span className="font-extrabold text-slate-900 capitalize">{inv.tableName}</span>
                  <span className="font-mono text-[10px] text-slate-400 font-bold">{inv.invoiceNo}</span>
                </div>

                <div className="my-1.5 flex items-baseline justify-between">
                  <span className="font-mono font-black text-slate-900 text-sm">₹{inv.grandTotal}</span>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase">
                    {inv.paymentMode || 'PAID'}
                  </span>
                </div>

                <div className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-200/60 pt-1">
                  <span>{inv.time}</span>
                  <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                    <span>View Bill</span>
                    <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {shareTarget && (
        <SeatGroupDialog table={shareTarget} onClose={() => setShareTarget(null)} onSeated={(share) => {
          setShareTarget(null);
          if (canTakeOrder) navigate(`/restaurant/tables/${share.id}/order`);
          else { showToast(`${share.name} is seated. A waiter can now take the order.`); loadData(); }
        }} />
      )}

      {/* ── REPRINT / VIEW INVOICE MODAL ── */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-sm p-6 shadow-2xl relative text-slate-900">
            <button
              onClick={() => setViewInvoice(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-3 border-b border-dashed border-slate-300 font-mono text-xs">
              <h4 className="font-black text-sm text-slate-900">{viewInvoice.branchName}</h4>
              <p className="text-[10px] text-slate-500">Invoice: {viewInvoice.invoiceNo}</p>
              <p className="text-[10px] text-slate-500">{viewInvoice.date} • {viewInvoice.time}</p>
            </div>

            <div className="py-3 font-mono text-xs space-y-1 border-b border-dashed border-slate-300">
              <div className="flex justify-between font-bold">
                <span>Table:</span>
                <span>{viewInvoice.tableName}</span>
              </div>
              {viewInvoice.items?.map((it, i) => (
                <div key={i} className="flex justify-between text-[11px] text-slate-600">
                  <span>{it.qty}× {it.name}</span>
                  <span>₹{it.price * it.qty}</span>
                </div>
              ))}
            </div>

            <div className="py-2 font-mono text-xs space-y-1">
              <div className="flex justify-between font-black text-sm text-slate-900">
                <span>Total:</span>
                <span>₹{viewInvoice.grandTotal}</span>
              </div>
              <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                <span>Status:</span>
                <span className="uppercase">{viewInvoice.paymentMode} (PAID)</span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs hover:bg-emerald-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-200" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, 200] });
                    const pw = 80;
                    let y = 10;
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(13);
                    doc.text((viewInvoice.branchName || 'CAFE & LOUNGE').toUpperCase(), pw / 2, y, { align: 'center' });
                    y += 5;
                    doc.setFontSize(8);
                    doc.setFont('helvetica', 'normal');
                    doc.text('OFFICIAL GST / TAX INVOICE', pw / 2, y, { align: 'center' });
                    y += 6;
                    doc.setDrawColor(180, 180, 180);
                    doc.line(5, y, pw - 5, y);
                    y += 5;
                    doc.setFont('helvetica', 'bold');
                    doc.text(`Invoice: ${viewInvoice.invoiceNo}`, 5, y);
                    y += 4;
                    doc.text(`Table: ${viewInvoice.tableName || 'Table'}`, 5, y);
                    y += 4;
                    doc.setFont('helvetica', 'normal');
                    doc.text(`Date & Time: ${viewInvoice.date} • ${viewInvoice.time}`, 5, y);
                    y += 5;
                    doc.line(5, y, pw - 5, y);
                    y += 4;
                    doc.setFont('helvetica', 'bold');
                    doc.text('ITEM', 5, y);
                    doc.text('QTY', 42, y, { align: 'right' });
                    doc.text('TOTAL', pw - 5, y, { align: 'right' });
                    y += 4;
                    doc.setFont('helvetica', 'normal');
                    (viewInvoice.items || []).forEach((it) => {
                      const itemLinePrice = (Number(it.price) || 0) * (Number(it.qty) || 1);
                      const itemName = doc.splitTextToSize(String(it.name || 'Item'), 28)[0];
                      doc.text(itemName, 5, y);
                      doc.text(`${it.qty || 1}`, 42, y, { align: 'right' });
                      doc.text(`${itemLinePrice.toFixed(0)}`, pw - 5, y, { align: 'right' });
                      y += 4.5;
                    });
                    doc.line(5, y, pw - 5, y);
                    y += 5;
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(10);
                    doc.text('GRAND TOTAL:', 5, y);
                    doc.text(`Rs. ${Number(viewInvoice.grandTotal || 0).toFixed(2)}`, pw - 5, y, { align: 'right' });
                    y += 7;
                    doc.setFontSize(7.5);
                    doc.setFont('helvetica', 'normal');
                    doc.text('Thank you for dining with us!', pw / 2, y, { align: 'center' });
                    doc.save(`Bill_${viewInvoice.invoiceNo}.pdf`);
                  } catch (e) {
                    console.error('Failed PDF download:', e);
                    window.print();
                  }
                }}
                className="flex-1 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-200" />
                <span>Download Bill</span>
              </button>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
