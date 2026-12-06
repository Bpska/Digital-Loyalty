import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { adminService } from '../services/adminService';
import { api, apiError } from '../lib/api';
import { useAuth } from './authStore';

const ControlContext = createContext(null);

export function ControlProvider({ children }) {
  const { isAuthenticated, isSuperAdmin, hasPermission } = useAuth();
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const busy = useRef(false);

  const canReadControl = isSuperAdmin || hasPermission('access:manage');

  const refresh = useCallback(async () => {
    if (!isAuthenticated || busy.current) return;
    busy.current = true;
    try {
      if (canReadControl) {
        const next = await adminService.getControlOverview();
        setOverview(next);
      } else {
        const health = await api.get('/health/ready', { skipAuth: true });
        setOverview({
          health: health?.dependencies ? health : { status: 'ok', dependencies: {} },
          mcp: { enabledAgents: 0 },
        });
      }
      setError('');
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [isAuthenticated, canReadControl]);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);
    return () => clearInterval(timer);
  }, [isAuthenticated, refresh]);

  return (
    <ControlContext.Provider value={{ overview, error, loading, refresh }}>
      {children}
    </ControlContext.Provider>
  );
}

export function useControl() {
  return useContext(ControlContext);
}
