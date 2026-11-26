import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/shared/api/client';
import { useAuthStore } from '@/store/authStore';

// Café-focused navigation shortcuts
const QUICK_ACTIONS = [
  {
    id: 'qa-pos',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'Open Quick Café POS',
    subtitle: 'Launch fast café counter & takeaway billing',
    action: '/pos/items',
    icon: 'point_of_sale'
  },
  {
    id: 'qa-kds',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'Live Kitchen Display (KDS)',
    subtitle: 'Monitor kitchen & barista preparation tickets',
    action: '/restaurant/kds',
    icon: 'soup_kitchen'
  },
  {
    id: 'qa-audit',
    type: 'quick-action',
    badge: 'Quick Action',
    title: 'System Audit Log',
    subtitle: 'Inspect staff actions and billing activity ledger',
    action: '/settings/audit',
    icon: 'verified_user'
  }
];

export default function CommandPalettePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isHotelMode = String(user?.businessCategory || user?.business?.category || '')
    .toUpperCase()
    .includes('HOTEL');
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchItems, setSearchItems] = useState(QUICK_ACTIONS);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadLiveEntities() {
      try {
        const requests = [
          apiClient.get('/business/catalogue/items'),
          isHotelMode
            ? apiClient.get('/business/hotel/bookings')
            : apiClient.get('/business/restaurant/tables'),
          apiClient.get('/business/sales')
        ];
        const settled = await Promise.allSettled(requests);
        const [itemsRes, secRes, invRes] = settled.map((r) => (r.status === 'fulfilled' ? r.value : []));
        const extra = [];
        const items = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || []);
        items.forEach(item => {
          extra.push({
            id: item.id,
            type: 'item',
            title: item.name,
            subtitle: `${item.category?.name || item.shortName || 'Menu Item'} • ₹${Number(item.mrp || 0)}`,
            badge: 'Live Catalogue',
            icon: 'inventory_2',
            action: '/inventory/items'
          });
        });

        if (isHotelMode) {
          const bks = Array.isArray(secRes) ? secRes : (secRes?.data || []);
          bks.forEach(b => {
            extra.push({
              id: b.id,
              type: 'booking',
              title: b.guestName || `Booking #${b.id}`,
              subtitle: `Room: ${b.roomNumber || 'Assigned'} • Status: ${b.status || 'Active'}`,
              badge: 'Live Hotel PMS',
              icon: 'hotel',
              action: `/hotel/bookings/${b.id}`
            });
          });
        } else {
          const tables = Array.isArray(secRes) ? secRes : (secRes?.data || []);
          tables.forEach(t => {
            extra.push({
              id: t.id,
              type: 'booking',
              title: `Table ${t.code || t.name || ''}`,
              subtitle: `Capacity: ${t.capacity || 4} • Status: ${t.status || 'AVAILABLE'}`,
              badge: 'Café Floor',
              icon: 'table_restaurant',
              action: '/restaurant/tables'
            });
          });
        }

        const invs = Array.isArray(invRes) ? invRes : (invRes?.data || []);
        invs.forEach(inv => {
          extra.push({
            id: inv.id,
            type: 'invoice',
            title: `Invoice #${inv.docNo || inv.id.slice(0, 8)}`,
            subtitle: `Amount: ₹${inv.grandTotal || 0} • ${inv.paymentMethod || 'PAID'}`,
            badge: 'Live Billing',
            icon: 'receipt_long',
            action: '/billing/invoices'
          });
        });

        setSearchItems([...extra, ...QUICK_ACTIONS]);
      } catch (err) {
        setError(err?.message || 'Could not load live search data');
      }
    }
    loadLiveEntities();
  }, []);

  const filteredItems = searchItems.filter(item => {
    const matchesQuery = item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(query.toLowerCase()) ||
      item.badge.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filterType === 'all' || item.type === filterType;
    return matchesQuery && matchesFilter;
  });

  const handleSelect = (item) => {
    if (item && item.action) {
      navigate(item.action);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % (filteredItems.length || 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + (filteredItems.length || 1)) % (filteredItems.length || 1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          handleSelect(filteredItems[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        navigate(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredItems, selectedIndex, navigate]);

  return (
    <div className="relative min-h-screen w-full bg-background font-body-md text-on-surface overflow-hidden">
      {/* Command Palette Spotlight Modal Backdrop */}
      <div 
        onClick={(e) => {
          if (e.target === e.currentTarget) navigate(-1);
        }}
        className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
      >
        {/* Command Palette Container (Max 680px Width) */}
        <div className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-outline-variant/30 animate-in fade-in zoom-in-95 duration-150">
          {/* Top Search Input Bar */}
          <div className="relative flex items-center px-4 py-3.5 bg-surface-container-lowest border-b border-outline-variant/20">
            <span className="material-symbols-outlined text-[22px] text-primary mr-3 select-none">search</span>
            <input
              autoFocus
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Type a command or search bills, items, guests..."
              className="w-full bg-transparent text-base sm:text-lg text-on-surface placeholder:text-outline focus:outline-none font-medium leading-none"
            />
            <div className="flex items-center gap-1.5 ml-3 select-none">
              <button
                onClick={() => navigate(-1)}
                className="text-[11px] bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded font-mono uppercase font-semibold hover:bg-surface-container-highest"
              >
                ESC
              </button>
            </div>
          </div>

          {/* Quick Context Filter Chips */}
          <div className="flex items-center gap-1.5 px-4 py-2 bg-surface-container-low overflow-x-auto select-none border-b border-outline-variant/15 text-xs">
            <span className="text-[11px] text-on-surface-variant uppercase tracking-wider font-semibold mr-1">
              Filter:
            </span>
            <button
              onClick={() => { setFilterType('all'); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-medium transition-colors flex items-center gap-1 ${
                filterType === 'all'
                  ? 'bg-primary-container text-on-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>All Results</span>
              <span className="text-[10px] opacity-80">{commandPaletteSearchData.length}</span>
            </button>
            <button
              onClick={() => { setFilterType('invoice'); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                filterType === 'invoice'
                  ? 'bg-primary-container text-on-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Bills &amp; Invoices
            </button>
            <button
              onClick={() => { setFilterType('item'); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                filterType === 'item'
                  ? 'bg-primary-container text-on-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Items &amp; Menu
            </button>
            <button
              onClick={() => { setFilterType('guest'); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                filterType === 'guest'
                  ? 'bg-primary-container text-on-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Customers &amp; Guests
            </button>
            <button
              onClick={() => { setFilterType('quick-action'); setSelectedIndex(0); }}
              className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                filterType === 'quick-action'
                  ? 'bg-primary-container text-on-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
              }`}
            >
              Quick Actions
            </button>
          </div>

          {/* Search Results Area */}
          <div className="max-h-[460px] overflow-y-auto p-3 space-y-1">
            {error && (
              <div className="mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>
            )}
            {filteredItems.map((item, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-primary-container text-on-primary shadow-xs'
                      : 'hover:bg-surface-container-low text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {typeof item.icon === 'string' ? (
                      <span className={`material-symbols-outlined text-[20px] shrink-0 ${
                        isSelected ? 'text-on-primary' : 'text-primary'
                      }`}>
                        {item.icon}
                      </span>
                    ) : item.icon ? (
                      React.isValidElement(item.icon) ? (
                        item.icon
                      ) : (
                        React.createElement(item.icon, {
                          className: `w-5 h-5 shrink-0 ${isSelected ? 'text-on-primary' : 'text-primary'}`
                        })
                      )
                    ) : (
                      <span className="material-symbols-outlined text-[20px] shrink-0">star</span>
                    )}
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2 truncate">
                        <span className={`text-xs font-bold truncate ${isSelected ? 'text-on-primary' : 'text-on-surface'}`}>
                          {item.title}
                        </span>
                        <span className={`text-[10px] uppercase font-semibold px-1.5 py-0.2 rounded ${
                          isSelected ? 'bg-white/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'
                        }`}>
                          {item.badge}
                        </span>
                      </div>
                      <span className={`text-[11px] truncate mt-0.5 ${
                        isSelected ? 'text-on-primary/80' : 'text-on-surface-variant'
                      }`}>
                        {item.subtitle}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pl-3">
                    {isSelected ? (
                      <span className="text-[10px] bg-white/20 text-on-primary px-2 py-0.5 rounded flex items-center gap-1 font-mono font-semibold">
                        <span>↵</span>
                        <span>Enter</span>
                      </span>
                    ) : (
                      <span className="material-symbols-outlined text-[16px] text-outline opacity-0 group-hover:opacity-100 transition-opacity">
                        chevron_right
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredItems.length === 0 && (
              <div className="p-8 text-center text-on-surface-variant">
                <span className="material-symbols-outlined text-3xl text-outline mb-1">manage_search</span>
                <p className="text-xs">No results matched your query "{query}"</p>
              </div>
            )}
          </div>

          {/* Footer Navigation Hints */}
          <div className="px-4 py-2 bg-surface-container-low border-t border-outline-variant/15 flex items-center justify-between text-[11px] text-on-surface-variant select-none">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="bg-surface-container-lowest px-1.5 py-0.5 rounded border border-outline-variant/30 font-mono">↑</kbd>
                <kbd className="bg-surface-container-lowest px-1.5 py-0.5 rounded border border-outline-variant/30 font-mono">↓</kbd>
                <span>Navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="bg-surface-container-lowest px-1.5 py-0.5 rounded border border-outline-variant/30 font-mono">↵</kbd>
                <span>Open</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span>Press</span>
              <kbd className="bg-surface-container-lowest px-1.5 py-0.5 rounded border border-outline-variant/30 font-mono">Esc</kbd>
              <span>to close</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
