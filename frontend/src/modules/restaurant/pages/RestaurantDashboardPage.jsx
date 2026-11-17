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
    occupancyPct: tablesList.length ? Number(((occupiedTables / tablesList.length) * 100).toFixed(1)) : 0,
    activeCovers: sessions.reduce((sum, s) => sum + (s.guestCount || 0), 0),
    totalCapacity: tables.reduce((sum, t) => sum + (t.capacity || 0), 0),
    activeKots: tickets.length,
    stationCount: stations.length,
    menuCount: menuItems.length,
    vegCount: menuItems.filter((i) => i.isVeg).length
  };
  const categoryCount = new Set(menuItems.map((i) => i.category)).size;
  const menuHighlights = menuItems.slice(0, 8);
  const NOT_TRACKED = 'Not available yet';

  // ── 6 Main Sections of the Restaurant Business Panel (Cafe + Hotel Combination) ──
  const RESTAURANT_SECTIONS = [
    {
      number: '1',
      id: 'dining-tables',
      title: '1. Tables & Dining Floor Plan',
      subtitle: 'Table Layout, Occupancy & Seating (Hotel Room-Style Management)',
      icon: UtensilsCrossed,
      color: 'rose',
      badge: `${stats.occupiedTables}/${stats.totalTables} Tables Seated`,
      description:
        'Manage live dining floor layouts, seat walk-ins and reserved parties, assign servers, track table turnaround times, and handle floor transfers.',
      primaryAction: {
        label: 'Open Floor Plan',
        path: '/restaurant/tables',
        icon: UtensilsCrossed,
        primary: true
      },
      subsections: [
        { label: 'Live Tables & Floor Plan', path: '/restaurant/tables', icon: UtensilsCrossed },
        { label: 'Live Orders Kanban', path: '/restaurant/live-orders', icon: Sliders },
        { label: 'Kitchen KDS Display', path: '/restaurant/kds', icon: ChefHat }
      ],
      kpis: [
        { label: 'Total Tables', value: stats.totalTables },
        { label: 'Occupied', value: stats.occupiedTables, highlight: 'rose' },
        { label: 'Vacant', value: stats.availableTables, highlight: 'emerald' },
        { label: 'Active Covers', value: `${stats.activeCovers} Diners`, highlight: 'blue' }
      ]
    },
    {
      number: '2',
      id: 'pos-billing',
      title: '2. POS & Billing System',
      subtitle: 'Fast Touch POS, Table Tabs & Split GST Billing (Cafe Speed + Folio Ledger)',
      icon: CreditCard,
      color: 'emerald',
      badge: 'Fast POS',
      description:
        'Rapid counter takeaway orders, table-side KOT billing, split cheques by covers or items, discount applications, and instant GST invoice printing.',
      primaryAction: {
        label: 'Launch Fast POS (F2)',
        path: '/pos/terminal',
        icon: CreditCard,
        primary: true
      },
      subsections: [
        { label: 'Fast POS Terminal (F2)', path: '/pos/terminal', icon: CreditCard },
        { label: 'Counter & Takeaway Billing', path: '/pos/counter', icon: Receipt },
        { label: 'Tax & Invoices Ledger', path: '/billing/invoices', icon: FileText }
      ],
      kpis: [
        { label: "Today's Sales", value: NOT_TRACKED },
        { label: 'Closed Bills', value: NOT_TRACKED },
        { label: 'Avg Spend / Table', value: NOT_TRACKED },
        { label: 'Dine-In Share', value: NOT_TRACKED }
      ]
    },
    {
      number: '3',
      id: 'menu-inventory',
      title: '3. Food Menu & Recipes',
      subtitle: 'Dish Catalogue, Pricing, Veg/Non-Veg & Kitchen Ingredients',
      icon: Boxes,
      color: 'amber',
      badge: `${stats.menuCount} Menu Items`,
      description:
        'Create menu categories (Starters, Mains, Mocktails), configure pricing, GST tax rates, recipe ingredients, allergen tags, and manage raw inventory stock.',
      primaryAction: {
        label: '+ Add New Dish',
        path: '/inventory/items/new',
        icon: PlusCircle,
        primary: true
      },
      subsections: [
        { label: 'Menu Items Directory', path: '/inventory/items', icon: Boxes },
        { label: 'Add New Dish / Recipe', path: '/inventory/items/new', icon: PlusCircle },
        { label: 'Food Categories', path: '/inventory/categories', icon: Layers },
        { label: 'Raw Stock Overview', path: '/inventory/stock', icon: Boxes }
      ],
      kpis: [
        { label: 'Categories', value: categoryCount },
        { label: 'Menu Dishes', value: stats.menuCount },
        { label: 'Veg Dishes', value: stats.vegCount, highlight: 'emerald' },
        { label: 'Non-Veg', value: stats.menuCount - stats.vegCount, highlight: 'rose' }
      ]
    },
    {
      number: '4',
      id: 'kitchen-kds',
      title: '4. Kitchen Operations (KDS)',
      subtitle: 'Live KOT Routing, Chef Display & Ticket Timers',
      icon: ChefHat,
      color: 'orange',
      badge: `${stats.activeKots} KOTs In Prep`,
      description:
        'Real-time Kitchen Display System (KDS) for chef stations, automatic routing between Main Kitchen, Tandoor, and Bar/Pantry, and KOT turnaround timers.',
      primaryAction: {
        label: 'Open Kitchen KDS',
        path: '/restaurant/kds',
        icon: ChefHat,
        primary: true
      },
      subsections: [
        { label: 'Kitchen Display System (KDS)', path: '/restaurant/kds', icon: ChefHat },
        { label: 'Live Orders Kanban Board', path: '/restaurant/live-orders', icon: Sliders },
        { label: 'Thermal KOT Printers', path: '/settings/printers', icon: Printer }
      ],
      kpis: [
        { label: 'Active KOTs', value: stats.activeKots, highlight: 'amber' },
        { label: 'Avg Prep Time', value: NOT_TRACKED },
        { label: 'Chef Stations', value: stats.stationCount },
        { label: 'Delayed KOTs', value: tickets.filter((t) => t.elapsed >= 15).length, highlight: 'emerald' }
      ]
    },
    {
      number: '5',
      id: 'diner-loyalty',
      title: '5. Diner VIP Loyalty & CRM',
      subtitle: 'Guest History, VIP Tiers, Offers & WhatsApp Campaigns (Hotel Hospitality + Cafe Rewards)',
      icon: Award,
      color: 'purple',
      badge: 'Diner CRM',
      description:
        'Track frequent diners, diner birthday reminders, Gold/Platinum tier perks, instant cashback on bills, promo coupon codes, and WhatsApp dinner broadcast specials.',
      primaryAction: {
        label: 'Diner Directory',
        path: '/customers',
        icon: Users,
        primary: true
      },
      subsections: [
        { label: 'Diner Directory & Profiles', path: '/customers', icon: Users },
        { label: 'VIP Membership Tiers', path: '/customers/loyalty', icon: Award },
        { label: 'Dining Coupons & Offers', path: '/loyalty/coupons', icon: Ticket },
        { label: 'WhatsApp / SMS Broadcasts', path: '/marketing/campaigns', icon: Send }
      ],
      kpis: [
        { label: 'VIP Diners Today', value: NOT_TRACKED },
        { label: 'Repeat Rate', value: NOT_TRACKED },
        { label: 'Active Promo Codes', value: NOT_TRACKED },
        { label: 'Loyalty Points Issued', value: NOT_TRACKED }
      ]
    },
    {
      number: '6',
      id: 'configuration',
      title: '6. Configuration & Operations',
      subtitle: 'Captain Roles, Thermal KOT Printers, Shift Audits & F&B Modules',
      icon: Settings,
      color: 'slate',
      badge: 'Settings',
      description:
        'Set up Captain, Waiter, and Cashier permission matrices, map thermal printers for Kitchen and Bar KOTs, configure business tax numbers, and audit day-end shifts.',
      primaryAction: {
        label: 'Captain & Staff Roles',
        path: '/settings/staff',
        icon: Shield,
        primary: true
      },
      subsections: [
        { label: 'Business & F&B Modules', path: '/settings/modules', icon: Layers },
        { label: 'Captain & Staff Roles', path: '/settings/staff', icon: Shield },
        { label: 'KOT & Receipt Printers', path: '/settings/printers', icon: Printer },
        { label: 'Day-End Shift Audit', path: '/settings/audit', icon: FileText }
      ],
      kpis: [
        { label: 'Active Staff', value: NOT_TRACKED },
        { label: 'Thermal Printers', value: NOT_TRACKED },
        { label: 'Shift Status', value: NOT_TRACKED },
        { label: 'Tax Profile', value: NOT_TRACKED }
      ]
    }
  ];

  return (
    <div className="space-y-6 pb-12">
      {loadError && (
        <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-700">
          {loadError}
        </p>
      )}
      {/* ── Top Executive Banner ── */}
      <div className="bg-gradient-to-r from-[#0B3328] via-[#004D39] to-[#007F5F] rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-emerald-900/40">
        <div className="absolute right-0 top-0 bottom-0 w-96 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/20">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                RESTAURANT OWNER PANEL
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              {businessName || 'Restaurant'}
              <span className="text-sm font-normal px-2.5 py-0.5 rounded-md bg-white/10 text-emerald-100 border border-white/10">
                {branchName}
              </span>
            </h1>
            <p className="text-emerald-100/90 text-sm mt-1 max-w-2xl">
              Unified command center combining Café speed-POS & KDS order taking with Hotel-style table floor management, VIP diner CRM, and folio billing.
            </p>
          </div>

          {/* Quick Actions Launcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/restaurant/tables"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium text-sm shadow-md shadow-emerald-900/30 transition-all hover:scale-105 active:scale-95"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>+ Take Order / Tables</span>
            </Link>

            <Link
              to="/pos/terminal"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Fast POS (F2)</span>
            </Link>

            <Link
              to="/restaurant/kds"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <ChefHat className="w-4 h-4 text-amber-400" />
              <span>Kitchen KDS</span>
            </Link>

            <Link
              to="/inventory/items/new"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm border border-white/20 transition-all"
            >
              <PlusCircle className="w-4 h-4 text-rose-300" />
              <span>+ Add Dish</span>
            </Link>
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

      {/* ── 6 Main Sections of Restaurant Business Panel (Cafe + Hotel) ── */}
      <div>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-rose-600" />
            6 Core Restaurant Operations Hubs
          </h2>
          <p className="text-sm text-slate-500">
            Dedicated sections covering Dining Floor, High-Speed POS, Food Menu, Kitchen KDS, VIP CRM, and System Settings.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {RESTAURANT_SECTIONS.map((sec) => {
            const Icon = sec.icon;

            const colorClasses = {
              rose: {
                badge: 'bg-danger/10 text-danger border-danger/20',
                iconBg: 'bg-danger/10 text-danger',
                border: 'hover:border-danger/40',
                btn: 'bg-danger hover:bg-danger/90 text-white'
              },
              emerald: {
                badge: 'bg-primary-container text-on-primary-container border-primary/20',
                iconBg: 'bg-primary-container text-primary',
                border: 'hover:border-primary/40',
                btn: 'bg-primary hover:bg-primary-hover text-white'
              },
              amber: {
                badge: 'bg-amber-50 text-amber-800 border-amber-200',
                iconBg: 'bg-amber-100 text-amber-800',
                border: 'hover:border-amber-300',
                btn: 'bg-primary hover:bg-primary-hover text-white'
              },
              orange: {
                badge: 'bg-amber-50 text-amber-800 border-amber-200',
                iconBg: 'bg-amber-100 text-amber-800',
                border: 'hover:border-amber-300',
                btn: 'bg-primary hover:bg-primary-hover text-white'
              },
              purple: {
                badge: 'bg-primary-container text-on-primary-container border-primary/20',
                iconBg: 'bg-primary-container text-primary',
                border: 'hover:border-primary/40',
                btn: 'bg-primary hover:bg-primary-hover text-white'
              },
              slate: {
                badge: 'bg-canvas text-text-secondary border-border',
                iconBg: 'bg-canvas text-text-secondary',
                border: 'hover:border-border',
                btn: 'bg-primary hover:bg-primary-hover text-white'
              }
            }[sec.color] || {
              badge: 'bg-primary-container text-on-primary-container border-primary/20',
              iconBg: 'bg-primary-container text-primary',
              border: 'hover:border-primary/40',
              btn: 'bg-primary hover:bg-primary-hover text-white'
            };

            return (
              <div
                key={sec.id}
                className={`bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group ${colorClasses?.border || ''}`}
              >
                <div className="p-5">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold ${colorClasses?.iconBg || 'bg-rose-100 text-rose-700'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                            {sec.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500 font-medium line-clamp-1">{sec.subtitle}</p>
                      </div>
                    </div>

                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${colorClasses.badge}`}>
                      {sec.badge}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {sec.description}
                  </p>

                  {/* Section KPIs */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-50/80 rounded-xl p-2.5 mb-4 border border-slate-100">
                    {sec.kpis.map((k, idx) => (
                      <div key={idx} className="px-1.5 py-0.5">
                        <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{k.label}</div>
                        <div
                          className={`text-sm font-bold ${
                            k.highlight === 'emerald'
                              ? 'text-emerald-600'
                              : k.highlight === 'rose'
                              ? 'text-rose-600'
                              : k.highlight === 'blue'
                              ? 'text-blue-600'
                              : k.highlight === 'amber'
                              ? 'text-amber-600'
                              : k.highlight === 'purple'
                              ? 'text-purple-600'
                              : 'text-slate-800'
                          }`}
                        >
                          {k.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Subsections List */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                      Direct Modules:
                    </div>
                    {sec.subsections.map((sub, sIdx) => {
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sIdx}
                          to={sub.path}
                          className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100/80 hover:text-rose-600 transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <SubIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500" />
                            {sub.label}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Card Action Footer */}
                <div className="p-3.5 bg-slate-50 border-t border-slate-100">
                  <Link
                    to={sec.primaryAction.path}
                    className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs ${colorClasses.btn}`}
                  >
                    <span>{sec.primaryAction.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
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
                <Link
                  to="/pos/terminal"
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 inline-flex items-center gap-1"
                >
                  Bill Dish <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

