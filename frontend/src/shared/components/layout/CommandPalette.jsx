import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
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
  QrCode,
  FileText,
  Settings,
  Sparkles,
  ArrowRight,
  PlusCircle,
  CalendarCheck,
  UserPlus,
  Loader2,
  Tag,
  Receipt
} from 'lucide-react';
import { KeyHint } from '@/components/ui/KeyHint';

const QUICK_ACTIONS = [
  { title: 'New Bill (Fast Terminal)', path: '/pos/terminal', icon: PlusCircle, shortcut: 'F2' },
  { title: 'Check-in Hotel Guest', path: '/hotel/front-desk', icon: CalendarCheck, shortcut: 'F4' },
  { title: 'Add Inventory Item', path: '/inventory/items/new', icon: Boxes, shortcut: 'F7' },
  { title: 'Customer Search', path: '/customers', icon: UserPlus, shortcut: '/' }
];

const FALLBACK_ITEMS = [
  { type: 'screen', title: 'Executive Dashboard', path: '/dashboard', section: 'Core', icon: LayoutDashboard },
  { type: 'screen', title: "Today's Shift Performance", path: '/dashboard/today', section: 'Core', icon: LayoutDashboard },
  { type: 'screen', title: 'Fast Billing & POS Terminal', path: '/pos/terminal', section: 'Billing', icon: CreditCard, shortcut: 'F2' },
  { type: 'screen', title: 'Counter Quick Billing', path: '/pos/counter', section: 'Billing', icon: CreditCard },
  { type: 'screen', title: 'Pharmacy Retail POS', path: '/pos/pharmacy', section: 'Billing', icon: CreditCard },
  { type: 'screen', title: 'Tables & Floor Plan', path: '/restaurant/tables', section: 'Restaurant', icon: UtensilsCrossed },
  { type: 'screen', title: 'Live Orders Kanban', path: '/restaurant/live-orders', section: 'Restaurant', icon: UtensilsCrossed },
  { type: 'screen', title: 'Kitchen Display (KDS)', path: '/restaurant/kds', section: 'Restaurant', icon: ChefHat },
  { type: 'screen', title: 'Hotel Front Desk & Rooms', path: '/hotel/front-desk', section: 'Hotel PMS', icon: Hotel },
  { type: 'screen', title: 'Rates & Availability Matrix', path: '/hotel/rates-availability', section: 'Hotel PMS', icon: Hotel },
  { type: 'screen', title: 'Items Inventory Directory', path: '/inventory/items', section: 'Inventory', icon: Boxes },
  { type: 'screen', title: 'Customers Directory', path: '/customers', section: 'Loyalty', icon: Users },
  { type: 'screen', title: 'Loyalty Program Rules', path: '/loyalty/settings', section: 'Loyalty', icon: Award },
  { type: 'screen', title: 'Tax & Invoices Master Ledger', path: '/billing/invoices', section: 'Billing', icon: FileText }
];

export default function CommandPalette({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(FALLBACK_ITEMS);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Reset and auto-focus when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults(FALLBACK_ITEMS);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Global keyboard shortcut listener for Ctrl+K
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          onClose(true);
        }
      }
      if (isOpen && e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isOpen, onClose]);

  // Query MSW search API with debounce
  useEffect(() => {
    if (!isOpen) return;

    if (!query.trim()) {
      setResults(FALLBACK_ITEMS);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
        } else {
          // Fallback to local filter
          const clean = query.trim().toLowerCase();
          setResults(
            FALLBACK_ITEMS.filter(
              (item) =>
                item.title.toLowerCase().includes(clean) ||
                item.section.toLowerCase().includes(clean)
            )
          );
        }
      } catch (e) {
        // Fallback to local filter
        const clean = query.trim().toLowerCase();
        setResults(
          FALLBACK_ITEMS.filter(
            (item) =>
              item.title.toLowerCase().includes(clean) ||
              item.section.toLowerCase().includes(clean)
          )
        );
      } finally {
        setLoading(false);
        setSelectedIndex(0);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const handleSelect = (item) => {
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
    if (item.type === 'customer') return Users;
    if (item.type === 'item') return Boxes;
    if (item.type === 'booking') return BedDouble;
    if (item.type === 'invoice') return Receipt;
    if (item.icon) return item.icon;
    return Sparkles;
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150 font-sans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden text-slate-800 flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100 bg-white">
          {loading ? (
            <Loader2 className="w-5 h-5 text-teal-600 animate-spin shrink-0 mr-3" />
          ) : (
            <Search className="w-5 h-5 text-slate-400 shrink-0 mr-3" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a screen, command, customer or item (e.g. 'billing', 'kds', 'rahul', 'paracetamol')..."
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
          />
          <KeyHint combo="ESC" />
        </div>

        {/* Quick Action Shortcuts (shown when query is empty) */}
        {!query && (
          <div className="p-3 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 overflow-x-auto text-xs scrollbar-none">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider pl-1 shrink-0">
              Fast Shortcuts:
            </span>
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.title}
                onClick={() => handleSelect(action)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-700 text-slate-600 shrink-0 font-medium transition-colors"
              >
                <action.icon className="w-3.5 h-3.5 text-teal-600" />
                <span>{action.title}</span>
                <KeyHint combo={action.shortcut} />
              </button>
            ))}
          </div>
        )}

        {/* Search Results list */}
        <div className="overflow-y-auto flex-1 p-2 space-y-1 divide-y divide-transparent">
          {results.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No matching records or tools found for &ldquo;
              <span className="text-slate-600 font-semibold">{query}</span>&rdquo;.
            </div>
          ) : (
            results.map((item, index) => {
              const isSelected = index === selectedIndex;
              const Icon = getItemIcon(item);

              return (
                <div
                  key={item.path + item.title + index}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                    isSelected
                      ? 'bg-teal-50 text-teal-900 font-medium'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isSelected
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="font-semibold truncate text-slate-900">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.subtitle || `${item.section} · ${item.path}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {item.shortcut && <KeyHint combo={item.shortcut} />}
                    {isSelected && <ArrowRight className="w-3.5 h-3.5 text-teal-600" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <KeyHint combo="↑↓" /> to navigate
            </span>
            <span className="flex items-center gap-1">
              <KeyHint combo="↵" /> to select
            </span>
          </div>
          <span className="text-slate-500 font-medium">MSW Mock Search Active</span>
        </div>
      </div>
    </div>
  );
}
