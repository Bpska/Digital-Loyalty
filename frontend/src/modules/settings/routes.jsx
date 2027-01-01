import React from 'react';
import { Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/shared/store/authStore';
import { workforceConfig } from '@/modules/workforce/workforceConfig';

const BusinessModulesPage = React.lazy(() => import('./pages/BusinessModulesPage.jsx'));
const CreateStaffPanelPage = React.lazy(() => import('./pages/CreateStaffPanelPage.jsx'));
const StaffRolesPage = React.lazy(() => import('./pages/StaffRolesPage.jsx'));
const AuditLogPage = React.lazy(() => import('./pages/AuditLogPage.jsx'));
const NotificationsPanelPage = React.lazy(() => import('./pages/NotificationsPanelPage.jsx'));
const CommandPalettePage = React.lazy(() => import('./pages/CommandPalettePage.jsx'));
const PrintersTerminalsPage = React.lazy(() => import('./pages/PrintersTerminalsPage.jsx'));
const AccountProfilePage = React.lazy(() => import('./pages/AccountProfilePage.jsx'));
const HeyLanePageEditor = React.lazy(() => import('./pages/HeyLanePageEditor.jsx'));
const HelpSupportPage = React.lazy(() => import('../help/HelpSupportPage.jsx'));
const CustomThemePage = React.lazy(() => import('./pages/CustomThemePage.jsx'));
const CustomFontPage = React.lazy(() => import('./pages/CustomFontPage.jsx'));

function StaffDirectoryRoute() {
  const user = useAuthStore(state => state.user);
  const category = user?.business?.category || user?.businessCategory || '';
  if (/CAFE|COFFEE|BAKERY|RESTAURANT|HOTEL|RESORT|LODGE|STAY|SALON|SPA|BEAUTY|PARLOUR/i.test(category)) {
    return <Navigate to={workforceConfig(category).basePath} replace />;
  }
  return <StaffRolesPage />;
}

export function getSettingsRoutes() {
  return (
    <>
      <Route path="/settings/custom-theme" element={<CustomThemePage />} />
      <Route path="/settings/custom-font" element={<CustomFontPage />} />
      <Route path="/settings/staff-panels" element={<CreateStaffPanelPage />} />
      <Route path="/settings/create-staff-panel" element={<CreateStaffPanelPage />} />
      <Route path="/settings/modules" element={<BusinessModulesPage />} />
      <Route path="/settings/staff" element={<StaffDirectoryRoute />} />
      <Route path="/settings/printers" element={<PrintersTerminalsPage />} />
      <Route path="/settings/audit" element={<AuditLogPage />} />
      <Route path="/settings/profile" element={<HeyLanePageEditor />} />
      <Route path="/settings/business" element={<HeyLanePageEditor />} />
      <Route path="/business/profile" element={<HeyLanePageEditor />} />
      <Route path="/account" element={<AccountProfilePage />} />
      <Route path="/account/profile" element={<AccountProfilePage />} />
      <Route path="/help" element={<HelpSupportPage />} />
      <Route path="/account/notifications" element={<NotificationsPanelPage />} />
      <Route path="/shared/command-palette" element={<CommandPalettePage />} />
      {/* HeyLane customer-facing page editor */}
      <Route path="/settings/heylane-page" element={<HeyLanePageEditor />} />
      <Route path="/my-heylane-page" element={<HeyLanePageEditor />} />
    </>
  );
}
