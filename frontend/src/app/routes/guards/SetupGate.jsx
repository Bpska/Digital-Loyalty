import React from 'react';
import { Outlet } from 'react-router-dom';

/**
 * SetupGate: Bypassed so that business owners and staff immediately access
 * their dashboards without being blocked by the GST/branch setup wizard.
 */
export function SetupGate() {
  return <Outlet />;
}

export default SetupGate;
