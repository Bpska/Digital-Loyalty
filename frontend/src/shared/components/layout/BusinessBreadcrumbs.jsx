import { useAuthStore } from '@/shared/store/authStore';
import { staffCanNavigate, staffLanding } from '@/shared/auth/staffAccess';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { CAFE_NAV_MENUS, HOTEL_NAV_MENUS, SALON_NAV_MENUS } from './CafeOwnerTopBar';
import { getOwnerBreadcrumbs, getOwnerPanelKind } from './ownerBreadcrumbRoutes';

export default function BusinessBreadcrumbs({ className = '', category = 'SALON' }) {
  const { pathname } = useLocation();
  const panel = useAuthStore(state => state.user?.staffPanel);
  const kind = getOwnerPanelKind(category);
  const menus = kind === 'HOTEL' ? HOTEL_NAV_MENUS : kind === 'SALON' ? SALON_NAV_MENUS : CAFE_NAV_MENUS;
  const trail = getOwnerBreadcrumbs(pathname, category, menus);
  if (!trail.length) return null;
  if (panel) {
    trail[0] = { label: panel.panelName, path: staffLanding(panel) };
    for (const item of trail) if (!staffCanNavigate(panel, item.path)) {
      item.path = panel.navigation?.find(group => group.label === item.label)?.items?.[0]?.path || staffLanding(panel);
    }
  }
  return <nav aria-label="Breadcrumb" className={`mb-1 shrink-0 max-sm:hidden ${className}`}>
    <ol className="flex flex-wrap items-center gap-x-1 gap-y-1.5 text-[10px] leading-4 sm:text-[11px]">
      {trail.map((item, index) => {
        const current = index === trail.length - 1;
        return <li key={`${item.path}-${index}`} className="flex min-w-0 items-center gap-1">
          {index > 0 && <ChevronRight aria-hidden="true" className="h-3 w-3 shrink-0 text-slate-400" />}
          {current ? <span aria-current="page" className="inline-flex min-h-0 items-center break-words rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">{item.label}</span>
            : <Link to={item.path} className="inline-flex min-h-0 items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1 font-medium text-slate-500 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2">
              {index === 0 && <Home aria-hidden="true" className="h-3 w-3 shrink-0 text-emerald-700" />}{item.label}
            </Link>}
        </li>;
      })}
    </ol>
  </nav>;
}
