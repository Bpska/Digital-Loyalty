import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  CreditCard,
  UtensilsCrossed,
  ChefHat,
  Hotel,
  BedDouble,
  Boxes,
  Users,
  Award,
  Ticket,
  FileText,
  Sparkles,
  ArrowRight,
  PlusCircle,
  CalendarCheck,
  UserPlus,
  Loader2,
  Receipt,
  Coffee,
  Layers,
  ShoppingBag,
  ClipboardList,
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';
import { httpClient } from '@/core/api/httpClient';
import { useAuthStore } from '@/store/authStore';
import { useMockSessionStore } from '@/store/mockSessionStore';
import { CAFE_NAV_MENUS } from './CafeOwnerTopBar';

// Café-only quick action shortcuts
const CAFE_QUICK_ACTIONS = [
  { title: 'Quick Café POS', path: '/pos/items', icon: ShoppingBag, shortcut: 'F2' },
  { title: 'Table Billing', path: '/pos/tables', icon: UtensilsCrossed, shortcut: 'F3' },
  { title: 'Add Menu Item', path: '/inventory/items/new', icon: Coffee, shortcut: 'F7' },
  { title: 'Live Orders & KDS', path: '/restaurant/live-orders', icon: ChefHat, shortcut: 'F8' },
  { title: 'Table Management', path: '/restaurant/tables', icon: PlusCircle, shortcut: 'F9' },
];

// Vertical-specific fallback navigation for non-café panels so verticals never mix
const VERTICAL_SCREENS = {
  HOTEL: [
    { type: 'screen', title: 'Hotel Control Dashboard', path: '/hotel/dashboard', section: 'Hotel PMS', icon: Hotel },
    { type: 'screen', title: 'Front Desk & Room Chart', path: '/hotel/front-desk', section: 'Hotel PMS', icon: BedDouble },
    { type: 'screen', title: 'Rates & Availability', path: '/hotel/rates-availability', section: 'Hotel PMS', icon: CalendarCheck },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
    { type: 'screen', title: 'Tax & Invoices Ledger', path: '/billing/invoices', section: 'Billing', icon: FileText },
  ],
  KIRANA: [
    { type: 'screen', title: 'Kirana Store Dashboard', path: '/kirana/dashboard', section: 'Kirana', icon: LayoutDashboard },
    { type: 'screen', title: 'Instant Counter Bill', path: '/kirana/billing/instant', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Product Categories', path: '/kirana/categories', section: 'Inventory', icon: Layers },
    { type: 'screen', title: 'All Products & Stock', path: '/kirana/products', section: 'Inventory', icon: Boxes },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
  PHARMACY: [
    { type: 'screen', title: 'Pharmacy Dashboard', path: '/pharmacy/dashboard', section: 'Pharmacy', icon: LayoutDashboard },
    { type: 'screen', title: 'Pharmacy Retail POS', path: '/pos/pharmacy', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Stock & Batch Ledger', path: '/inventory/stock', section: 'Inventory', icon: Boxes },
    { type: 'screen', title: 'Expiry Alerts (FEFO)', path: '/inventory/expiry', section: 'Inventory', icon: ClipboardList },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
  SALON: [
    { type: 'screen', title: 'Salon & Spa Dashboard', path: '/salon/dashboard', section: 'Salon', icon: LayoutDashboard },
    { type: 'screen', title: 'Quick Counter Billing', path: '/pos/counter', section: 'Billing', icon: CreditCard },
    { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'CRM', icon: Users },
  ],
};

const CAFE_FILTER_TABS = [
  { id: 'all', label: 'All Café' },
  { id: 'screen', label: 'Screens' },
  { id: 'item', label: 'Menu Items' },
  { id: 'category', label: 'Categories' },
  { id: 'table', label: 'Tables & Orders' },
  { id: 'customer', label: 'Customers' },
];

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [liveEntities, setLiveEntities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const { businessCategory } = useMockSessionStore();

  // Determine active business vertical
  const activeVertical = useMemo(() => {
    if (pathname.startsWith('/hotel')) return 'HOTEL';
    if (pathname.startsWith('/kirana')) return 'KIRANA';
    if (pathname.startsWith('/pharmacy') || pathname.startsWith('/pos/pharmacy')) return 'PHARMACY';
    if (pathname.startsWith('/salon')) return 'SALON';
    const raw = String(
      user?.businessCategory ||
        user?.business?.category ||
        user?.memberships?.[0]?.business?.category ||
        businessCategory ||
        (typeof window !== 'undefined' ? localStorage.getItem('klyro_business_category') : '') ||
        'CAFE',
    )
      .trim()
      .toUpperCase();
    if (raw.includes('HOTEL') || raw.includes('RESORT') || raw.includes('LODGE')) return 'HOTEL';
    if (raw.includes('KIRANA') || raw.includes('GROCERY') || raw.includes('RETAIL')) return 'KIRANA';
    if (raw.includes('PHARM') || raw.includes('CHEMIST') || raw.includes('CLINIC')) return 'PHARMACY';
    if (raw.includes('SALON') || raw.includes('SPA') || raw.includes('PARLOUR')) return 'SALON';
    return 'CAFE';
  }, [pathname, user, businessCategory]);

  const isCafeMode = activeVertical === 'CAFE' || activeVertical === 'RESTAURANT';

  // Respect Café staff panel restrictions if active
  const cafeScreens = useMemo(() => {
    let staffAllowed = null;
    try {
      const raw = localStorage.getItem('heylane_active_staff_panel');
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.allowedSections) && parsed.allowedSections.length > 0) {
        staffAllowed = parsed.allowedSections;
      }
    } catch {}

    const screens = [];
    for (const group of CAFE_NAV_MENUS) {
      if (staffAllowed && group.id === 'staff-roles') continue;
      const groupOk = !staffAllowed || staffAllowed.includes(group.id);
      for (const item of group.items) {
        if (!groupOk && !staffAllowed.includes(item.id)) continue;
        screens.push({
          type: 'screen',
          title: item.label,
          subtitle: `${group.label} · ${item.description}`,
          path: item.path,
          section: group.label,
          icon: item.icon || group.icon || Coffee,
        });
      }
    }
    return screens;
  }, [isOpen]);

  const baseScreens = useMemo(() => {
    if (isCafeMode) return cafeScreens;
    return VERTICAL_SCREENS[activeVertical] || cafeScreens;
  }, [isCafeMode, activeVertical, cafeScreens]);

  // Reset and auto-focus when opened, and load real live Café database records
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveFilter('all');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 40);

    if (!isCafeMode) {
      setLiveEntities([]);
      return;
    }

    let alive = true;
    const loadCafeEntities = async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      if (!token || token.startsWith('mock-')) return;
      setLoading(true);
      try {
        const [itemsRes, catsRes, tablesRes, dashRes, custRes] = await Promise.allSettled([
          httpClient.get('/business/catalogue/items'),
          httpClient.get('/business/catalogue/categories'),
          httpClient.get('/business/restaurant/tables'),
          httpClient.get('/business/restaurant/dashboard'),
          httpClient.get('/business/loyalty/accounts'),
        ]);

        if (!alive) return;
        const entities = [];

        // 1. Live Café Menu Items
        if (itemsRes.status === 'fulfilled') {
          const raw = itemsRes.value?.data ?? itemsRes.value;
          const items = Array.isArray(raw) ? raw : raw?.items || [];
          items.forEach((it) => {
            const price =
              it.variants?.[0]?.attributes?.menu?.sellingPrice ||
              it.variants?.[0]?.prices?.[0]?.price ||
              it.mrp ||
              0;
            const catName = it.category?.name || 'Menu Item';
            entities.push({
              type: 'item',
              title: it.name,
              subtitle: `Menu Item · ${catName} · ₹${Number(price).toLocaleString('en-IN')}`,
              path: it.categoryId ? `/inventory/items?categoryId=${it.categoryId}` : '/inventory/items',
              section: 'Menu Items',
              icon: Coffee,
            });
          });
        }

        // 2. Live Café Categories
        if (catsRes.status === 'fulfilled') {
          const raw = catsRes.value?.data ?? catsRes.value;
          const cats = Array.isArray(raw) ? raw : raw?.categories || [];
          cats.forEach((c) => {
            entities.push({
              type: 'category',
              title: c.name,
              subtitle: `Café Menu Category · ${c.isActive === false ? 'Hidden' : 'Active'}`,
              path: `/inventory/items?categoryId=${c.id}`,
              section: 'Categories',
              icon: Layers,
            });
          });
        }

        // 3. Live Café Tables
        if (tablesRes.status === 'fulfilled') {
          const raw = tablesRes.value?.data ?? tablesRes.value;
          const tables = Array.isArray(raw) ? raw : raw?.tables || [];
          tables.forEach((t) => {
            const code = t.code || t.tableNumber || t.name || 'Table';
            entities.push({
              type: 'table',
              title: `Table ${code}`,
              subtitle: `Floor Table · ${t.capacity || 4} Seats · ${t.status || 'AVAILABLE'}`,
              path: '/restaurant/tables',
              section: 'Tables',
              icon: UtensilsCrossed,
            });
          });
        }

        // 4. Live Café Recent Orders
        if (dashRes.status === 'fulfilled') {
          const dash = dashRes.value?.data ?? dashRes.value;
          const orders = Array.isArray(dash?.recentOrders) ? dash.recentOrders : [];
          orders.forEach((o) => {
            entities.push({
              type: 'table',
              title: `${o.orderNo} (${o.type})`,
              subtitle: `Order · ₹${Number(o.amount || 0).toLocaleString('en-IN')} · ${o.status}`,
              path: o.status === 'Completed' ? '/pos/history' : '/restaurant/live-orders',
              section: 'Orders',
              icon: Receipt,
            });
          });
        }

        // 5. Live Café Customers
        if (custRes.status === 'fulfilled') {
          const raw = custRes.value?.data ?? custRes.value;
          const list = Array.isArray(raw) ? raw : raw?.accounts || raw?.members || [];
          list.forEach((acc) => {
            const name = acc.customer?.name || acc.user?.name || acc.name;
            const phone = acc.customer?.phone || acc.user?.phone || acc.phone || '';
            if (name) {
              entities.push({
                type: 'customer',
                title: name,
                subtitle: `Café Customer${phone ? ` · ${phone}` : ''} · ${acc.pointsBalance ?? 0} pts`,
                path: '/customers',
                section: 'Customers',
                icon: Users,
              });
            }
          });
        }

        setLiveEntities(entities);
      } catch {
        // Keep base screens if offline
      } finally {
        if (alive) setLoading(false);
      }
    };

    loadCafeEntities();
    return () => {
      alive = false;
    };
  }, [isOpen, isCafeMode]);

  // Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const combined = [...baseScreens, ...liveEntities];
    const clean = query.trim().toLowerCase();

    const filtered = combined.filter((item) => {
      if (activeFilter !== 'all' && item.type !== activeFilter) return false;
      if (!clean) return activeFilter === 'all' ? item.type === 'screen' : true;
      return (
        item.title?.toLowerCase().includes(clean) ||
        item.subtitle?.toLowerCase().includes(clean) ||
        item.section?.toLowerCase().includes(clean)
      );
    });

    return filtered.slice(0, 30);
  }, [baseScreens, liveEntities, query, activeFilter]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeFilter]);

  const handleSelect = (item) => {
    if (!item?.path) return;
    onClose();
    navigate(item.path);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(1, results.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        handleSelect(results[selectedIndex]);
      }
    }
  };

  const getItemIcon = (item) => {
    if (item.icon) return item.icon;
    if (item.type === 'customer') return Users;
    if (item.type === 'item') return Coffee;
    if (item.type === 'category') return Layers;
    if (item.type === 'table') return UtensilsCrossed;
    return Sparkles;
  };

  if (!isOpen) return null;

  const placeholderText = isCafeMode
    ? "Search café screens, menu items, categories, tables, orders or customers (e.g. 'cappuccino', 'tables', 'kds', 'pos')..."
    : `Search ${activeVertical.toLowerCase()} screens, records or customers...`;

  const quickActions = isCafeMode
    ? CAFE_QUICK_ACTIONS
    : baseScreens.slice(0, 4).map((s) => ({ title: s.title, path: s.path, icon: s.icon }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-[#1E0C04]/60 backdrop-blur-xs animate-in fade-in duration-150 font-sans"
      onClick={() => onClose()}
    >
      <div
        className={`w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh] border ${
          isCafeMode
            ? 'bg-[#FFFDFB] border-[#E8D5C3] text-[#2B1409]'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div
          className={`flex items-center px-4 py-3.5 border-b ${
            isCafeMode ? 'border-[#EFE1D3] bg-[#FFF9F3]' : 'border-slate-100 bg-white'
          }`}
        >
          {loading ? (
            <Loader2
              className={`w-5 h-5 animate-spin shrink-0 mr-3 ${
                isCafeMode ? 'text-[#D95D1E]' : 'text-teal-600'
              }`}
            />
          ) : (
            <Search
              className={`w-5 h-5 shrink-0 mr-3 ${
                isCafeMode ? 'text-[#9A755D]' : 'text-slate-400'
              }`}
            />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholderText}
            className={`flex-1 bg-transparent text-sm focus:outline-none font-medium ${
              isCafeMode
                ? 'text-[#2B1409] placeholder-[#9C7E69]'
                : 'text-slate-800 placeholder-slate-400'
            }`}
          />
          <KeyHint combo="ESC" />
        </div>

        {/* Café Category Filter Tabs */}
        {isCafeMode && (
          <div className="px-4 py-2 bg-[#FDF5EC] border-b border-[#EFE1D3] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {CAFE_FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#3B1909] text-[#FFF8F0] shadow-xs'
                      : 'bg-white/90 text-[#6F4E37] border border-[#E7D4C0] hover:bg-[#FFF0E0]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Action Shortcuts (shown when query is empty & All filter) */}
        {!query && activeFilter === 'all' && quickActions.length > 0 && (
          <div
            className={`p-3 border-b flex items-center gap-2 overflow-x-auto text-xs scrollbar-none ${
              isCafeMode ? 'bg-[#FAF1E6]/70 border-[#EFE1D3]' : 'bg-slate-50/70 border-slate-100'
            }`}
          >
            <span
              className={`text-[11px] font-bold uppercase tracking-wider pl-1 shrink-0 ${
                isCafeMode ? 'text-[#8C6850]' : 'text-slate-400'
              }`}
            >
              {isCafeMode ? 'Café Shortcuts:' : 'Fast Shortcuts:'}
            </span>
            {quickActions.map((action) => (
              <button
                key={action.title}
                type="button"
                onClick={() => handleSelect(action)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border shrink-0 font-semibold transition-colors ${
                  isCafeMode
                    ? 'bg-white border-[#E6D2BE] hover:border-[#D95D1E] hover:text-[#C25216] text-[#3B1A0B]'
                    : 'bg-white border-slate-200 hover:border-teal-500 hover:text-teal-700 text-slate-600'
                }`}
              >
                <action.icon
                  className={`w-3.5 h-3.5 ${isCafeMode ? 'text-[#D95D1E]' : 'text-teal-600'}`}
                />
                <span>{action.title}</span>
                {action.shortcut && <KeyHint combo={action.shortcut} />}
              </button>
            ))}
          </div>
        )}

        {/* Search Results list */}
        <div className="overflow-y-auto flex-1 p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8C6D5B]">
              No matching café records or screens found{query ? <> for &ldquo;<span className="font-bold text-[#2B1409]">{query}</span>&rdquo;</> : ''}.
            </div>
          ) : (
            results.map((item, index) => {
              const isSelected = index === selectedIndex;
              const Icon = getItemIcon(item);

              return (
                <div
                  key={`${item.type}-${item.path}-${item.title}-${index}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                    isCafeMode
                      ? isSelected
                        ? 'bg-[#FFF0E2] text-[#2B1409] font-semibold border border-[#F2CEAE]'
                        : 'hover:bg-[#FAF2E8] text-[#3B1A0B] border border-transparent'
                      : isSelected
                      ? 'bg-teal-50 text-teal-900 font-medium'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isCafeMode
                          ? isSelected
                            ? 'bg-gradient-to-br from-[#E9641B] to-[#C84B09] text-white shadow-xs'
                            : 'bg-[#F6EAE0] text-[#7A4B2B]'
                          : isSelected
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div
                        className={`font-bold truncate ${
                          isCafeMode ? 'text-[#2B1409]' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isCafeMode ? 'text-[#84624C]' : 'text-slate-400'
                        }`}
                      >
                        {item.subtitle || `${item.section} · ${item.path}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {item.shortcut && <KeyHint combo={item.shortcut} />}
                    {isSelected && (
                      <ArrowRight
                        className={`w-3.5 h-3.5 ${
                          isCafeMode ? 'text-[#D95D1E]' : 'text-teal-600'
                        }`}
                      />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div
          className={`px-4 py-2.5 border-t flex items-center justify-between text-[11px] ${
            isCafeMode
              ? 'bg-[#FAF2E8] border-[#EFE1D3] text-[#7F5D46]'
              : 'bg-slate-50 border-slate-100 text-slate-400'
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <KeyHint combo="↑↓" /> to navigate
            </span>
            <span className="flex items-center gap-1">
              <KeyHint combo="↵" /> to open
            </span>
          </div>
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {isCafeMode ? 'Live Café Search · Database Connected' : `Live ${activeVertical} Search`}
          </span>
        </div>
      </div>
    </div>
  );
}
