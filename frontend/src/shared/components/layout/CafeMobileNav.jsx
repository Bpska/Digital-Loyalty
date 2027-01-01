import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChefHat, ClipboardList, ConciergeBell, House, LayoutGrid, MessageCircle, Palette, ReceiptIndianRupee,
  Search, Store, Type, UtensilsCrossed, BookOpen, X, LifeBuoy,
} from 'lucide-react';
import { staffCanNavigate } from '@/shared/auth/staffAccess';

// Most used first. A staff login gets the first four it is allowed to open.
const TABS = [
  { label: 'Home', path: '/cafe/dashboard', icon: House, also: ['/restaurant/dashboard', '/dashboard'] },
  { label: 'Billing', path: '/pos/tables', icon: ReceiptIndianRupee, also: ['/pos/items', '/pos/bill', '/pos/history'] },
  { label: 'Tables', path: '/cafe/tables', icon: UtensilsCrossed, also: ['/restaurant/tables'] },
  { label: 'Orders', path: '/cafe/live-orders', icon: ClipboardList, also: ['/restaurant/live-orders'] },
  { label: 'Waiter', path: '/cafe/waiter', icon: ConciergeBell, also: ['/restaurant/waiter'] },
  { label: 'Kitchen', path: '/cafe/kds', icon: ChefHat, also: ['/restaurant/kds'] },
  { label: 'Menu', path: '/inventory/items', icon: BookOpen, also: ['/inventory/categories'] },
];

const Count = ({ value }) => (value > 0 ? <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#FF3B30] px-1 text-[10px] font-bold text-[#ffffff]">{value > 99 ? '99+' : value}</span> : null);

// A solid colour per section makes each icon easy to spot.
const TINTS = {
  'cafe-overview': '#15803D', billing: '#C2410C', 'table-management': '#B91C1C', inventory: '#1D4ED8',
  'cafe-finance': '#047857', loyalty: '#A16207', 'discovery-explore': '#BE185D', 'cafe-staff-payroll': '#6D28D9',
};

function Tile({ to, icon: Icon, label, badge, tint = '#334155' }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-center active:bg-[#F1EFE9]">
      <span className="relative grid h-14 w-14 place-items-center rounded-2xl text-[#ffffff] shadow-sm" style={{ backgroundColor: tint }}>{Icon && <Icon className="h-7 w-7" strokeWidth={2.4} />}<Count value={badge} /></span>
      <span className="text-[11.5px] font-semibold leading-tight text-[#1C1917]">{label}</span>
    </Link>
  );
}

/** Phone and tablet navigation: a bottom tab bar, with every other feature one tap behind "More". */
export default function CafeMobileNav({ groups, staffPanel, vibeCount }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  useEffect(() => { setOpen(false); setQuery(''); }, [pathname]);

  const tabs = TABS.filter((tab) => staffCanNavigate(staffPanel, tab.path)).slice(0, 4);
  const isActive = (tab) => [tab.path, ...tab.also].some((path) => pathname === path || pathname.startsWith(`${path}/`));

  const extras = [
    { id: 'lane-chat', label: 'Lane Chat', path: '/lane-chat', icon: MessageCircle },
    { id: 'help', label: 'Help & Support', path: '/help', icon: LifeBuoy },
    ...(staffPanel ? [] : [
      { id: 'profile', label: 'Business Profile', path: '/settings/business', icon: Store },
      { id: 'theme', label: 'Theme', path: '/settings/custom-theme', icon: Palette },
      { id: 'font', label: 'Font', path: '/settings/custom-font', icon: Type },
    ]),
  ].filter((item) => staffCanNavigate(staffPanel, item.path));
  const needle = query.trim().toLowerCase();
  const sections = [...groups.map((group) => ({ id: group.id, title: group.label, items: group.items })), { id: 'more-settings', title: 'Chat and settings', items: extras }]
    .map((section) => ({ ...section, items: section.items.filter((item) => `${item.label} ${section.title}`.toLowerCase().includes(needle)) }))
    .filter((section) => section.items.length);

  return (
    <div className="xl:hidden">
      {open && (
        <div className="fixed inset-x-0 bottom-16 top-0 z-40 flex flex-col bg-[#ffffff] text-[#1C1917]" role="dialog" aria-label="All features">
          <div className="flex shrink-0 items-center gap-2 border-b border-[#EDEBE5] px-3 py-2.5">
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-[#F1EFE9] px-4">
              <Search className="h-4 w-4 shrink-0 text-[#78716C]" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Find a feature" placeholder="Find a feature" className="min-w-0 flex-1 !border-0 !bg-transparent text-base !shadow-none !outline-none" />
            </label>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-11 w-11 !min-h-11 shrink-0 place-items-center rounded-full bg-[#F1EFE9]"><X className="h-5 w-5" /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
            {sections.map((section) => (
              <section key={section.id} aria-label={section.title} className="pt-4">
                <h2 className="mb-1 px-1 text-[13px] font-bold !text-[#57534E]">{section.title}</h2>
                <div className="grid grid-cols-4 gap-1">
                  {section.items.map((item) => <Tile key={item.id} to={item.path} icon={item.icon} label={item.label} badge={item.id === 'lane-vibe-global' ? vibeCount : 0} tint={TINTS[section.id]} />)}
                </div>
              </section>
            ))}
            {!sections.length && <p className="py-12 text-center text-sm text-[#6B665F]">Nothing matches “{query}”.</p>}
          </div>
        </div>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid h-16 border-t border-[#E7E4DC] bg-[#ffffff] pb-[env(safe-area-inset-bottom)]" style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}>
        {[...tabs, { label: 'More', icon: LayoutGrid, more: true }].map((tab) => {
          const Icon = tab.icon;
          const active = tab.more ? open : !open && isActive(tab);
          const body = (
            <>
              <span className={`relative grid h-8 w-14 place-items-center rounded-full ${active ? 'bg-[var(--cafe-nav-bg,#143326)] text-[var(--cafe-nav-text,#ffffff)]' : 'text-[#1C1917]'}`}>
                <Icon className="h-6 w-6" strokeWidth={active ? 2.6 : 2.3} />
                {tab.more && <Count value={vibeCount} />}
              </span>
              <span className={`text-[11px] leading-none ${active ? 'font-bold text-[#1C1917]' : 'font-semibold text-[#292524]'}`}>{tab.label}</span>
            </>
          );
          return tab.more
            ? <button key="more" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex flex-col items-center justify-center gap-1">{body}</button>
            : <Link key={tab.path} to={tab.path} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined} className="flex flex-col items-center justify-center gap-1">{body}</Link>;
        })}
      </nav>
    </div>
  );
}
