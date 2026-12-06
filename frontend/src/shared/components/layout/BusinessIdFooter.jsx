import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/shared/store/authStore';
import { settingsApi } from '@/modules/settings/api/settingsApi';

const unwrap = (res) =>
  res && typeof res === 'object' && 'data' in res && !Array.isArray(res) ? res.data : res;

export default function BusinessIdFooter({ compact = false }) {
  const user = useAuthStore((s) => s.user);
  const authBiz = user?.business || user?.memberships?.[0]?.business || null;

  const [tenantInfo, setTenantInfo] = useState(() =>
    authBiz?.businessCode
      ? { id: user?.businessId, businessCode: authBiz.businessCode, name: authBiz.name }
      : null
  );

  useEffect(() => {
    let active = true;
    setTenantInfo(null);
    const isPreview =
      typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview || !user?.businessId) return undefined;

    const loadCurrentBusiness = async () => {
      try {
        const res = await settingsApi.getCurrentTenancy();
        const data = unwrap(res);
        if (active && data?.businessCode && data?.name) {
          setTenantInfo({
            id: user.businessId,
            businessCode: data.businessCode,
            name: data.name,
          });
        }
      } catch {
        // Fallback to authenticated user store business snapshot
      }
    };

    loadCurrentBusiness();

    const onTenancyUpdated = (ev) => {
      const detail = ev?.detail;
      if (detail?.businessCode && detail?.name) {
        setTenantInfo({ id: user.businessId, businessCode: detail.businessCode, name: detail.name });
      } else {
        loadCurrentBusiness();
      }
    };

    window.addEventListener('heylane_tenancy_updated', onTenancyUpdated);
    window.addEventListener('heylane_business_updated', onTenancyUpdated);
    return () => {
      active = false;
      window.removeEventListener('heylane_tenancy_updated', onTenancyUpdated);
      window.removeEventListener('heylane_business_updated', onTenancyUpdated);
    };
  }, [user?.businessId]);

  const currentTenant = tenantInfo?.id === user?.businessId ? tenantInfo : null;
  const businessCode = currentTenant?.businessCode || authBiz?.businessCode || null;
  const businessName = currentTenant?.name || authBiz?.name || null;

  if (!businessCode || !businessName) return null;

  return (
    <footer
      data-testid="business-id-footer"
      className={`shrink-0 border-t border-slate-200/80 bg-white/95 backdrop-blur-xs text-slate-700 ${
        compact ? 'px-3 py-1.5 text-[11px]' : 'px-3 sm:px-6 py-2.5 text-xs'
      }`}
    >
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
          <span className="font-mono font-semibold text-slate-900 whitespace-nowrap">
            Business ID: {businessCode}
          </span>
          <span className="text-slate-300 select-none" aria-hidden="true">
            |
          </span>
          <span className="font-semibold text-slate-700 truncate max-w-[65vw] sm:max-w-md">
            {businessName}
          </span>
        </div>
        <span className="hidden sm:inline text-[11px] text-slate-400">
          HeyLane Business Workspace
        </span>
      </div>
    </footer>
  );
}
