import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { commandPaletteSearchData } from '../data/settingsMockData';
import { settingsApi } from '@/modules/settings/api/settingsApi';

export default function CommandPalettePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'invoice' | 'item' | 'guest' | 'booking' | 'quick-action'
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchItems, setSearchItems] = useState(commandPaletteSearchData);

  useEffect(() => {
    async function loadLiveEntities() {
      try {
        const [itemsRes, bkRes, invRes] = await Promise.all([
          settingsApi.searchCatalogueItems(),
          settingsApi.searchHotelBookings(),
          settingsApi.searchInvoices()
        ]);

        const extra = [];
        const items = Array.isArray(itemsRes) ? itemsRes : (itemsRes?.data || []);
        items.forEach(item => {
          extra.push({
            id: item.id,
            type: 'item',
            title: item.name,
            subtitle: `SKU: ${item.sku || item.shortName || item.id.slice(0, 8)} • Price: ₹${item.mrp || 100}`,
            badge: 'Live Catalogue',
            icon: 'inventory_2',
            action: '/inventory/stock'
          });
        });

        const bks = Array.isArray(bkRes) ? bkRes : (bkRes?.data || []);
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

        if (extra.length > 0) {
          setSearchItems([...extra, ...commandPaletteSearchData]);
        }
      } catch (err) {
        console.warn('Live command palette entities fallback:', err);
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
      {/* Underlying Executive Dashboard Surface (Blurred & Dimmed for Spotlight Focus) */}
      <div className="w-full p-6 lg:p-8 space-y-6 filter blur-[3px] opacity-40 select-none pointer-events-none transition-all">
        {/* Top KPI Highlights Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">Gross Sales (Today)</span>
              <span className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[18px]">payments</span>
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold text-on-surface">₹2,84,910</div>
              <div className="flex items-center gap-1 mt-1 text-xs text-primary font-semibold">
                <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                <span>+18.4% vs yesterday</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">Occupancy Rate</span>
              <span className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[18px]">bed</span>
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold text-on-surface">88.5%</div>
              <div className="text-xs text-on-surface-variant mt-1">46 of 52 keys locked</div>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">Open Dining KOTs</span>
              <span className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[18px]">soup_kitchen</span>
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold text-on-surface">19 Tickets</div>
              <div className="text-xs text-on-surface-variant mt-1">Avg prep 14m 20s</div>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm border border-outline-variant/20 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-on-surface-variant font-semibold">Pharma Counter Dispense</span>
              <span className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined text-[18px]">medication</span>
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold text-on-surface">₹42,180</div>
              <div className="text-xs text-on-surface-variant mt-1">128 Prescriptions</div>
            </div>
          </div>
        </div>

        {/* Mock Chart */}
        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/20 h-64 flex items-center justify-center text-on-surface-variant">
          Live telemetry stream running in background...
        </div>
      </div>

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
