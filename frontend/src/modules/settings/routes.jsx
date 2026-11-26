import React from 'react';
import { Route } from 'react-router-dom';

const BusinessModulesPage = React.lazy(() => import('./pages/BusinessModulesPage.jsx'));
const CreateStaffPanelPage = React.lazy(() => import('./pages/CreateStaffPanelPage.jsx'));
const StaffRolesPage = React.lazy(() => import('./pages/StaffRolesPage.jsx'));
const AuditLogPage = React.lazy(() => import('./pages/AuditLogPage.jsx'));
const NotificationsPanelPage = React.lazy(() => import('./pages/NotificationsPanelPage.jsx'));
const CommandPalettePage = React.lazy(() => import('./pages/CommandPalettePage.jsx'));
const PrintersTerminalsPage = React.lazy(() => import('./pages/PrintersTerminalsPage.jsx'));
const BusinessProfilePage = React.lazy(() => import('./pages/BusinessProfilePage.jsx'));
const AccountProfilePage = React.lazy(() => import('./pages/AccountProfilePage.jsx'));
const HeyLanePageEditor = React.lazy(() => import('./pages/HeyLanePageEditor.jsx'));
const CustomThemePage = React.lazy(() => import('./pages/CustomThemePage.jsx'));
const CustomFontPage = React.lazy(() => import('./pages/CustomFontPage.jsx'));

export function getSettingsRoutes() {
  return (
    <>
      <Route path="/settings/custom-theme" element={<CustomThemePage />} />
      <Route path="/settings/custom-font" element={<CustomFontPage />} />
      <Route path="/settings/staff-panels" element={<CreateStaffPanelPage />} />
      <Route path="/settings/create-staff-panel" element={<CreateStaffPanelPage />} />
      <Route path="/settings/modules" element={<BusinessModulesPage />} />
      <Route path="/settings/staff" element={<StaffRolesPage />} />
      <Route path="/settings/printers" element={<PrintersTerminalsPage />} />
      <Route path="/settings/audit" element={<AuditLogPage />} />
      <Route path="/settings/profile" element={<BusinessProfilePage />} />
      <Route path="/settings/business" element={<BusinessProfilePage />} />
      <Route path="/business/profile" element={<BusinessProfilePage />} />
      <Route path="/account" element={<AccountProfilePage />} />
      <Route path="/account/profile" element={<AccountProfilePage />} />
      <Route path="/account/notifications" element={<NotificationsPanelPage />} />
      <Route path="/shared/command-palette" element={<CommandPalettePage />} />
      {/* HeyLane customer-facing page editor */}
      <Route path="/settings/heylane-page" element={<HeyLanePageEditor />} />
      <Route path="/my-heylane-page" element={<HeyLanePageEditor />} />
    </>
  );
}
