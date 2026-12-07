import { StaffNavLink as NavLink } from '@/shared/components/navigation/StaffLink';
import React from 'react';
import { useLocation } from 'react-router-dom';
import LoyaltySettingsPage from '@/modules/loyalty/pages/LoyaltySettingsPage';
import LoyaltyDirectoryPage from '@/modules/customers/pages/LoyaltyDirectoryPage';

export default function SalonLoyaltyPage() {
  const { pathname } = useLocation();
  const basePath = '/salon/loyalty';
  return <div className="space-y-6">
    <nav aria-label="Salon loyalty" className="flex flex-wrap gap-2">
      {[['rules', 'Program rules'], ['rewards', 'Rewards'], ['members', 'Members'], ['coupons', 'Coupons'], ['qr', 'Check-in QR']].map(([path, label]) =>
        <NavLink key={path} to={`${basePath}/${path}`} className={({ isActive }) => `rounded-xl px-4 py-2 text-sm font-bold ${isActive ? 'bg-teal-600 text-white' : 'bg-white text-slate-700'}`}>{label}</NavLink>
      )}
    </nav>
    {pathname.endsWith('/members') ? <LoyaltyDirectoryPage basePath={basePath} /> : <LoyaltySettingsPage basePath={basePath} memberPath={`${basePath}/members`} />}
  </div>;
}
