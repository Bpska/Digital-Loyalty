import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  ChefHat,
  LayoutDashboard,
  CreditCard,
  Receipt,
  FileText,
  Boxes,
  Layers,
  PlusCircle,
  Users,
  Award,
  Ticket,
  Send,
  Settings,
  Shield,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  Printer,
  Sliders
} from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { tenantStorageKey } from '@/shared/api/tenantStorage';
import { useFloor } from '../hooks/useFloor';
import { useMenuItems } from '../hooks/useMenuItems';
import { useKitchenBoard } from '../hooks/useKitchenBoard';

export default function RestaurantDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { getActiveBranch } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const businessName = user?.business?.name || '';
  const branchName = activeBranch?.name || 'No branch selected';

  const { tables, sessions, error: floorError } = useFloor(activeBranch?.id);
  const { items: menuItems, error: menuError } = useMenuItems(activeBranch?.id);
  const { tickets, stations, error: kitchenError } = useKitchenBoard(activeBranch?.id);
  const loadError = floorError || menuError || kitchenError;

  const sessionByTable = new Map(sessions.map((s) => [s.tableId, s]));
  const tablesList = tables.map((t) => {
    const session = sessionByTable.get(t.id) || null;
    return {
      id: t.id,
      code: t.name || t.code,
      area: t.area || 'Main',
      capacity: t.capacity,
      status: session ? 'OCCUPIED' : 'AVAILABLE',
      covers: session?.guestCount || 0,
      seatedMins: session ? Math.max(0, Math.floor((Date.now() - new Date(session.openedAt).getTime()) / 60000)) : 0
    };
  });

  const occupiedTables = tablesList.filter((t) => t.status === 'OCCUPIED').length;
  const stats = {
    totalTables: tablesList.length,
    occupiedTables,
    availableTables: tablesList.length - occupiedTables,
    occupancyPct: tablesList.length ? Math.round((occupiedTables / tablesList.length) * 100) : 0,
    activeCovers: tablesList.reduce((sum, t) => sum + (t.covers || 0), 0),
    totalCapacity: tablesList.reduce((sum, t) => sum + (t.capacity || 0), 0),
    activeKots: tickets.filter((t) => t.status !== 'SERVED' && t.status !== 'CANCELLED').length,
    stationCount: stations.length,
    menuCount: menuItems.length,
    vegCount: menuItems.filter((i) => i.isVeg).length
  };
  const categoryCount = new Set(menuItems.map((i) => i.category)).size;
  const menuHighlights = menuItems.slice(0, 8);

  // ── 6 Core Operations Hubs (Compact & Action-Oriented) ──
  const RESTAURANT_SECTIONS = [
    {
      id: 'dining-tables',
      title: 'Tables & Dining Floor',
      subtitle: 'Floor layout, covers & occupancy',
      icon: UtensilsCrossed,
      color: 'rose',
      badge: `${stats.occupiedTables}/${stats.totalTables} Active`,
      metric: `${stats.occupiedTables} Occupied Tables • ${stats.activeCovers} Diners Seated`,
      primaryAction: { label: 'Open Floor Plan', path: '/restaurant/tables' },
      secondaryAction: { label: 'Live Orders', path: '/restaurant/live-orders' }
    },
    {
      id: 'pos-billing',
      title: 'POS & Fast Billing',
      subtitle: 'Touch POS, split tabs & GST bills',
      icon: CreditCard,
      color: 'emerald',
      badge: 'Speed POS',
      metric: 'Fast F2 Terminal • Counter Takeaway',
      primaryAction: { label: 'Launch Fast POS', path: '/pos/terminal' },
      secondaryAction: { label: 'Open POS Bill', path: '/pos/bill' }
    },
    {
      id: 'menu-inventory',
      title: 'Food Menu & Recipes',
      subtitle: 'Dish pricing, recipes & categories',
      icon: Boxes,
      color: 'amber',
      badge: `${stats.menuCount} Dishes`,
      metric: `${stats.menuCount} Dishes (${stats.vegCount} Veg) • ${categoryCount} Categories`,
      primaryAction: { label: '+ Add Dish', path: '/inventory/items/new' },
      secondaryAction: { label: 'Menu Items', path: '/inventory/items' }
    },
    {
      id: 'kitchen-kds',
      title: 'Kitchen KDS & KOTs',
      subtitle: 'Chef stations & ticket timers',
      icon: ChefHat,
      color: 'orange',
      badge: `${stats.activeKots} Active KOTs`,
      metric: `${stats.activeKots} KOTs In Prep • ${stats.stationCount} Stations`,
      primaryAction: { label: 'Kitchen KDS', path: '/restaurant/kds' },
      secondaryAction: { label: 'Orders Kanban', path: '/restaurant/live-orders' }
    },
    {
      id: 'diner-loyalty',
      title: 'Diner VIP CRM & Loyalty',
      subtitle: 'Repeat diners, points & offers',
      icon: Award,
      color: 'purple',
      badge: 'VIP CRM',
      metric: 'Diner Directory • Loyalty Cashback',
      primaryAction: { label: 'Diner Directory', path: '/customers' },
      secondaryAction: { label: 'VIP Tiers', path: '/customers/loyalty' }
    },
    {
      id: 'configuration',
      title: 'Settings & Operations',
      subtitle: 'Staff roles, KOT printers & tax',
      icon: Settings,
      color: 'slate',
      badge: 'System Hub',
      metric: 'Captains & Staff • Thermal Printers',
      primaryAction: { label: 'Staff Roles', path: '/settings/staff' },
      secondaryAction: { label: 'Printers', path: '/settings/printers' }
    }
  ];

  const handleBillDish = (dish) => {
    const price = Number(dish.price) || 0;
    const gstRate = 5;
    const tax = Math.round(price * 0.05);
    const total = price + tax;
    const orderRef = `ORD-${Date.now().toString().slice(-4)}`;

    const itemObj = {
      id: dish.id,
      name: dish.name,
      price: price,
      qty: 1,
      category: dish.category || 'General',
      veg: dish.isVeg !== false
    };

    const pendingBillPayload = {
      tableId: 'COUNTER',
      tableName: 'Takeaway / Counter Bill',
      area: 'Counter Takeaway',
      guestCount: 1,
      orderRef,
      kotId: `KOT-${Math.floor(1000 + Math.random() * 9000)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: [itemObj],
      subtotal: price,
      gstRate: gstRate,
      tax: tax,
      total: total,
      notes: `Quick Billed: ${dish.name}`,
      customerPhone: ''
    };

    try {
      localStorage.setItem(tenantStorageKey('heylane_pending_bill'), JSON.stringify(pendingBillPayload));
    } catch {}

    navigate('/pos/bill?tableId=COUNTER');
  };

  return (
    <div className="space-y-6 pb-12">
      {loadError && (
        <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}

      {/* ── Top Executive Banner ── */}
      <div className="relative overflow-hidden rounded-2xl md:rounded-3xl bg-gradient-to-r from-[#013524] via-[#02442E] to-[#013825] text-white shadow-xl border border-emerald-800/40 p-6 md:p-8 min-h-[240px] md:min-h-[260px] flex flex-col justify-between">
        {/* Ambient background curves & glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
          <svg className="absolute bottom-0 left-0 w-full h-full opacity-35" preserveAspectRatio="none" viewBox="0 0 1200 300" fill="none">
            <path d="M0,210 C260,150 480,250 720,195 C960,140 1080,210 1200,175 L1200,300 L0,300 Z" fill="#002115" />
            <path d="M0,245 C320,195 600,275 840,225 C1040,175 1130,235 1200,215 L1200,300 L0,300 Z" fill="#00180F" />
          </svg>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[280px] bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        {/* 3D Cafe Storefront Cutout Illustration */}
        <div className="absolute right-0 sm:right-2 md:right-4 lg:right-6 bottom-0 pointer-events-none select-none z-10 hidden md:flex items-end justify-end h-full max-w-[62%] lg:max-w-[66%]">
          <img
            src="/cafe_storefront_illustration.png"
            alt="Cafe Storefront"
            className="h-44 md:h-48 lg:h-56 xl:h-60 w-auto object-contain object-bottom drop-shadow-2xl"
          />
        </div>

        {/* Foreground Content */}
        <div className="relative z-20 flex flex-col items-start max-w-xs sm:max-w-sm md:max-w-[340px] lg:max-w-[380px] space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-950/80 text-emerald-300 border border-emerald-400/35 backdrop-blur-md shadow-xs">
              <UtensilsCrossed className="w-3.5 h-3.5 text-amber-400" />
              <span>CAFE CONTROL PANEL</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight flex items-center flex-wrap gap-2.5">
            <span className="bg-gradient-to-r from-amber-200 via-amber-100 to-amber-400 bg-clip-text text-transparent drop-shadow-sm font-black">
              {businessName || 'subras Cafe'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-200 border border-emerald-400/35 backdrop-blur-md shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {branchName || 'Main Branch'}
            </span>
          </h1>

          <p className="text-emerald-100/90 text-xs sm:text-sm font-normal leading-relaxed pt-0.5">
            Unified command center combining Café speed-POS &amp; KDS order taking with Hotel-style table floor management, VIP diner CRM, and folio billing.
          </p>

          <div className="flex items-center gap-1.5 pt-1">
            <div className="w-10 h-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 shadow-xs shadow-amber-400/40" />
            <div className="w-2.5 h-1 rounded-full bg-amber-400/60" />
            <div className="w-1.5 h-1 rounded-full bg-amber-400/30" />
          </div>
        </div>
      </div>

      {/* ── Operational KPIs Matrix ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Table Occupancy</span>
            <UtensilsCrossed className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.occupancyPct}%</div>
          <div className="text-xs text-rose-600 font-medium mt-0.5">
            {stats.occupiedTables} of {stats.totalTables} Tables Active
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Active Diners</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.activeCovers} Seated</div>
          <div className="text-xs text-slate-500 mt-0.5">Capacity: {stats.totalCapacity} covers</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Kitchen KOTs</span>
            <ChefHat className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.activeKots} Active</div>
          <div className="text-xs text-slate-500 mt-0.5">{stats.stationCount} kitchen stations</div>
        </div>
      </div>

      {/* ── Interactive Live Dining Floor Preview ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-rose-600" />
                Live Dining Floor Plan & Tables
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live status of the dining tables. Click any table to take orders and dispatch KOTs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Occupied
            </span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600 ml-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
            </span>
            <Link
              to="/restaurant/tables"
              className="ml-3 text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
            >
              Full Floor Matrix <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Tables Grid */}
        {tablesList.length === 0 && (
          <p className="mt-4 text-sm text-slate-500">
            {activeBranch?.id ? 'No dining tables exist for this branch yet.' : 'No branch selected.'}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 mt-4">
          {tablesList.map((tbl) => {
            const isOccupied = tbl.status === 'OCCUPIED';
            const isAvailable = tbl.status === 'AVAILABLE';

            return (
              <div
                key={tbl.id}
                className={`rounded-xl border p-3.5 flex flex-col justify-between transition-all hover:shadow-md cursor-pointer ${
                  isOccupied
                    ? 'border-rose-300 bg-rose-50/40'
                    : 'border-emerald-200 bg-emerald-50/30'
                }`}
                onClick={() => navigate('/restaurant/tables')}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900 flex items-center gap-1">
                      {tbl.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isOccupied
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {tbl.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 font-medium mt-1 truncate">
                    {tbl.area}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Capacity: <span className="font-semibold">{tbl.capacity} Seats</span>
                  </div>

                  {isOccupied && (
                    <div className="mt-2.5 pt-2 border-t border-rose-200/60 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>Seated:</span>
                        <span>{tbl.seatedMins} mins ({tbl.covers} covers)</span>
                      </div>
                    </div>
                  )}

                  {isAvailable && (
                    <div className="mt-2.5 pt-2 border-t border-emerald-200/60 text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Diners
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2">
                  <button
                    type="button"
                    className={`w-full py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1 ${
                      isOccupied
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {isOccupied ? 'View / Add KOT' : '+ Take Order'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 6 Core Operations Hubs (Compact & Action-Oriented) ── */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              Core Operations Hubs
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Quick access to Dining Floor, Fast POS, Food Menu, Kitchen KDS, VIP CRM, and Settings.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 self-start sm:self-auto">
            6 Core Hubs Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {RESTAURANT_SECTIONS.map((sec) => {
            const Icon = sec.icon;

            return (
              <div
                key={sec.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all p-4 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Row: Icon + Badge */}
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-emerald-200/70 bg-emerald-50/80 text-emerald-700 shadow-2xs transition-transform group-hover:scale-105">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 text-emerald-800">
                      {sec.badge}
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <h3 className="font-bold text-slate-900 text-sm group-hover:text-emerald-800 transition-colors">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5 line-clamp-1">
                    {sec.subtitle}
                  </p>

                  {/* Live Compact Metric Pill */}
                  <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-500" />
                    <span className="truncate">{sec.metric}</span>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    to={sec.primaryAction.path}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs transition-all active:scale-95 bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    <span>{sec.primaryAction.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {sec.secondaryAction && (
                    <Link
                      to={sec.secondaryAction.path}
                      className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 transition-colors flex items-center gap-0.5 px-2 py-1 rounded-md hover:bg-emerald-50"
                    >
                      <span>{sec.secondaryAction.label}</span>
                      <ChevronRight className="w-3 h-3 text-emerald-600" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Signature Menu & Quick Item Dispatch (Cafe Fast Menu Integration) ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-600" />
                Active Menu Catalogue & Pricing
              </h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Menu Items
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Instant dish pricing, veg/non-veg classification, and quick menu editor.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/inventory/items/new"
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              + Add New Dish
            </Link>
            <Link
              to="/inventory/items"
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium text-xs flex items-center gap-1 transition-colors"
            >
              Full Menu Directory <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {menuHighlights.length === 0 && (
          <p className="mt-4 text-sm text-slate-500">
            No menu items yet. Use "Add New Dish" to create your first menu item.
          </p>
        )}
        {/* Dish Items Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {menuHighlights.map((dish) => (
            <div
              key={dish.id}
              className="p-3 rounded-xl border border-slate-200/80 hover:border-slate-300 bg-slate-50/50 flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full border ${
                        dish.isVeg ? 'bg-emerald-500 border-emerald-600' : 'bg-rose-600 border-rose-700'
                      }`}
                    />
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                      {dish.isVeg ? 'VEG' : 'NON-VEG'}
                    </span>
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-900 mt-1.5 line-clamp-1">{dish.name}</h4>
                <div className="text-xs text-slate-500 mt-0.5">{dish.category}</div>
              </div>

              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200/60">
                <span className="text-sm font-bold text-emerald-700">{dish.price === null ? 'No price' : `₹${dish.price}`}</span>
                <button
                  type="button"
                  onClick={() => handleBillDish(dish)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  Bill Dish <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
