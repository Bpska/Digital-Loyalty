import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { setupApi } from '@/modules/setup/api/setupApi';

/**
 * Sends a business owner to /setup until the branch address and GST profile exist.
 * A failed status request never blocks the app (for example staff without access).
 */
export function SetupGate() {
  const { pathname } = useLocation();
  const [state, setState] = useState('checking');

  useEffect(() => {
    let active = true;
    setupApi.getStatus()
      .then((status) => { if (active) setState(status?.completed ? 'done' : 'needed'); })
      .catch(() => { if (active) setState('done'); });
    return () => { active = false; };
  }, []);

  if (state === 'checking') return null;
  if (state === 'needed' && pathname !== '/setup') return <Navigate to="/setup" replace />;
  return <Outlet />;
}

export default SetupGate;
