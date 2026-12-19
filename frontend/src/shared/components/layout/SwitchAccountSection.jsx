import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeftRight, Building2, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/shared/store/authStore';
import { getCategoryLandingRoute } from '@/config/sidebarConfig';
import {
  isHotelStayCategory,
  isRestroCafeCategory,
  isRestroHotelCategory,
  normalizeBusinessCategory,
} from '@/shared/utils/businessPanel';

export function getSwitchTargetPanelLabel(category = '') {
  const norm = normalizeBusinessCategory(category);
  if (isHotelStayCategory(norm)) return 'Hotel Panel';
  if (isRestroCafeCategory(norm)) return 'Restro Café Panel';
  if (isRestroHotelCategory(norm)) return 'Restro Hotel Panel';
  if (norm === 'CAFE') return 'Café Panel';
  if (norm === 'RESTAURANT') return 'Restaurant Panel';
  if (norm === 'SALON' || norm.includes('SALON') || norm.includes('SPA')) return 'Salon Panel';
  if (norm === 'PHARMACY' || norm.includes('PHARM')) return 'Pharmacy Panel';
  if (norm === 'KIRANA' || norm === 'RETAIL' || norm.includes('KIRANA')) return 'Kirana Panel';
  return norm || 'Business Panel';
}

export default function SwitchAccountSection({
  variant = 'topbar',
  businesses: propBusinesses,
  activeBusinessId: propActiveId,
  borderColor,
  onBeforeSwitch,
  onSwitched,
  onError,
}) {
  const navigate = useNavigate();
  const { user, switchBusiness } = useAuthStore();
  const [switchingId, setSwitchingId] = useState(null);

  if (user?.staffPanel) return null;

  const rawList =
    Array.isArray(propBusinesses) && propBusinesses.length > 0
      ? propBusinesses
      : Array.isArray(user?.businesses)
        ? user.businesses
        : [];

  const activeId = propActiveId || user?.businessId || user?.business?.id || null;
  const seen = new Set();
  const uniqueBusinesses = rawList.filter((b) => {
    if (!b?.id || seen.has(b.id)) return false;
    seen.add(b.id);
    return true;
  });

  if (uniqueBusinesses.length <= 1) return null;

  const targets = uniqueBusinesses.filter((b) => b.id !== activeId);
  if (targets.length === 0) return null;

  const handleSwitch = async (biz) => {
    if (!biz?.id || switchingId) return;
    setSwitchingId(biz.id);
    try {
      const result = await switchBusiness(biz.id);
      if (!result?.ok) {
        onError?.(result?.error || 'Could not switch business account.');
        return;
      }
      onBeforeSwitch?.();
      onSwitched?.(result);
      navigate(result.route || getCategoryLandingRoute(result.category || biz.category), {
        replace: true,
      });
    } finally {
      setSwitchingId(null);
    }
  };

  if (variant === 'card') {
    return (
      <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Switch Account</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Switch between your linked business panels under this login.
              </p>
            </div>
          </div>
        </div>
        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {targets.map((biz) => {
            const busy = switchingId === biz.id;
            const panelLabel = getSwitchTargetPanelLabel(biz.category);
            return (
              <button
                key={biz.id}
                type="button"
                disabled={Boolean(switchingId)}
                onClick={() => handleSwitch(biz)}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 hover:border-slate-300 px-4 py-3 text-left transition-colors disabled:opacity-60 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      Switch to {panelLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {biz.name}
                      {biz.businessCode ? ` · ID ${biz.businessCode}` : ''}
                    </p>
                  </div>
                </div>
                {busy ? (
                  <Loader2 className="w-4 h-4 text-slate-600 animate-spin shrink-0" />
                ) : (
                  <ArrowLeftRight className="w-4 h-4 text-slate-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (variant === 'sidebar') {
    return (
      <>
        <div className="border-t border-emerald-800/80 my-1" />
        {targets.map((biz) => {
          const busy = switchingId === biz.id;
          const panelLabel = getSwitchTargetPanelLabel(biz.category);
          return (
            <button
              key={biz.id}
              type="button"
              disabled={Boolean(switchingId)}
              onClick={() => handleSwitch(biz)}
              className="w-full flex items-center gap-2 px-3 py-2 text-emerald-100 hover:bg-emerald-800/60 hover:text-white transition-colors text-left font-semibold disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-emerald-300" />
              ) : (
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
              )}
              <span className="min-w-0 flex-1 truncate">
                Switch Account · {panelLabel}
              </span>
            </button>
          );
        })}
      </>
    );
  }

  if (variant === 'topnav') {
    return (
      <>
        <div className="border-t border-slate-100 my-1" />
        {targets.map((biz) => {
          const busy = switchingId === biz.id;
          const panelLabel = getSwitchTargetPanelLabel(biz.category);
          return (
            <button
              key={biz.id}
              type="button"
              disabled={Boolean(switchingId)}
              onClick={() => handleSwitch(biz)}
              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-slate-600" />
              ) : (
                <ArrowLeftRight className="w-4 h-4 shrink-0 text-slate-600" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate">Switch Account</span>
                <span className="block text-[10px] font-medium text-slate-500 truncate">
                  {panelLabel}
                  {biz.businessCode ? ` · ${biz.businessCode}` : ''}
                </span>
              </span>
            </button>
          );
        })}
      </>
    );
  }

  // Default: 'topbar' (CafeOwnerTopBar profile dropdown)
  return (
    <>
      <div
        style={{ borderColor: borderColor || '#E4E4E7' }}
        className="my-1.5 border-t"
      />
      {targets.map((biz) => {
        const busy = switchingId === biz.id;
        const panelLabel = getSwitchTargetPanelLabel(biz.category);
        return (
          <button
            key={biz.id}
            type="button"
            disabled={Boolean(switchingId)}
            onClick={() => handleSwitch(biz)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-black/[0.04] text-slate-800 text-xs font-bold text-left cursor-pointer transition-colors disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0 text-slate-600" />
            ) : (
              <ArrowLeftRight className="w-4 h-4 shrink-0 text-slate-700" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate">Switch Account</span>
              <span className="block text-[10px] font-medium text-slate-500 truncate">
                {panelLabel}
                {biz.businessCode ? ` · ${biz.businessCode}` : ''}
              </span>
            </span>
          </button>
        );
      })}
    </>
  );
}
