import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { ChefHat, ClipboardList, History, LayoutGrid, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { staffCanNavigate } from '@/shared/auth/staffAccess';
import { preloadBillingPages } from '../billingPages';

const LINKS = [
  { label: 'Tables', to: '/pos/tables', icon: UtensilsCrossed },
  { label: 'Takeaway', to: '/pos/items', icon: ShoppingBag },
  { label: 'History', to: '/pos/history', icon: History },
];

// The same switch on the table and kitchen screens.
export const FLOOR_LINKS = [
  { label: 'Tables', to: '/restaurant/tables', icon: LayoutGrid },
  { label: 'Orders', to: '/restaurant/live-orders', icon: ClipboardList },
  { label: 'Kitchen', to: '/restaurant/kds', icon: ChefHat },
];

/** One tap between table billing, takeaway billing and past bills. */
export default function PosSwitch({ current, links = LINKS }) {
  const panel = useAuthStore((state) => state.user?.staffPanel);
  const bar = useRef(null);
  useEffect(() => { preloadBillingPages(); }, []);
  // On a narrow phone the selected section can start off-screen.
  useEffect(() => {
    const active = bar.current?.querySelector('[aria-current="page"]');
    if (active) bar.current.scrollLeft = active.offsetLeft - (bar.current.clientWidth - active.offsetWidth) / 2;
  }, [current]);
  return (
    <nav ref={bar} aria-label="Quick switch" className="relative flex max-w-full overflow-x-auto shrink-0 gap-0.5 rounded-full bg-slate-200/70 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {links.filter((link) => staffCanNavigate(panel, link.to)).map(({ label, to, icon: Icon, badge }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `inline-flex h-10 !min-h-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs transition-colors lg:h-8 ${isActive || current === to ? 'font-bold text-slate-900 shadow-sm' : 'font-semibold text-slate-500 hover:text-slate-800'}`} style={({ isActive }) => (isActive || current === to ? { backgroundColor: '#fff' } : undefined)}>
          <Icon aria-hidden="true" className="h-3.5 w-3.5" />{label}
          {badge > 0 && <span className="rounded-full bg-rose-600 px-1.5 text-[11px] font-bold leading-4 text-white">{badge}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
